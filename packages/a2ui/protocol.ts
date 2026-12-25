export const catalogId = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json";
type Binding = { "@path": string };
type TextValue = string | Binding;
export type ModelValue = string | boolean;
type Value = ModelValue | Binding;
export type Node =
  | { id: string; component: "Column"; children: string[] }
  | { id: string; component: "Text"; text: TextValue }
  | { id: string; component: "TextField"; label: string; value: Binding }
  | { id: string; component: "CheckBox"; label: TextValue; value: Binding }
  | { id: string; component: "Button"; child: string; event: { name: string; context: Record<string, Value> } };
export type Surface = { id: string; nodes: Map<string, Node>; model: Map<string, ModelValue> };
export const fieldLimit = 100;

function check(value: unknown, reason: string): asserts value {
  if (!value) throw new Error(`A2UI: ${reason}`);
}
function object(v: unknown): Record<string, unknown> {
  check(typeof v === "object" && v !== null && !Array.isArray(v), "expected object");
  return v as Record<string, unknown>;
}
function keys(o: Record<string, unknown>, ...allowed: string[]) {
  check(Object.keys(o).every(k => allowed.includes(k)), "unsupported property");
}
function id(v: unknown) {
  check(typeof v === "string" && /^[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(v), "invalid identifier");
  return v;
}
function text(v: unknown) {
  check(typeof v === "string" && v.length <= 1024, "expected short string");
  return v;
}
function path(v: unknown) {
  check(typeof v === "string" && /^\/[a-zA-Z][a-zA-Z0-9_-]{0,63}$/.test(v), "unsupported model path");
  return v;
}
function binding(v: unknown): Binding {
  const o = object(v);
  keys(o, "@path");
  return { "@path": path(o["@path"]) };
}
function textValue(v: unknown): TextValue { return typeof v === "string" ? text(v) : binding(v); }
function value(v: unknown): Value { return typeof v === "boolean" ? v : textValue(v); }
function actionName(v: unknown) {
  check(typeof v === "string" && /^[a-zA-Z][a-zA-Z0-9_.-]{0,63}$/.test(v), "invalid action name");
  return v;
}
function node(v: unknown): Node {
  const o = object(v), key = id(o.id);
  switch (o.component) {
    case "Column":
      keys(o, "id", "component", "children");
      check(Array.isArray(o.children) && o.children.length <= 32, "invalid children");
      return { id: key, component: o.component, children: o.children.map(id) };
    case "Text":
      keys(o, "id", "component", "text");
      return { id: key, component: o.component, text: textValue(o.text) };
    case "TextField":
      keys(o, "id", "component", "label", "value");
      return { id: key, component: o.component, label: text(o.label), value: binding(o.value) };
    case "CheckBox":
      keys(o, "id", "component", "label", "value");
      return { id: key, component: o.component, label: textValue(o.label), value: binding(o.value) };
    case "Button": {
      keys(o, "id", "component", "child", "action");
      const action = object(o.action); keys(action, "event");
      const e = object(action.event); keys(e, "name", "context");
      const entries = Object.entries(e.context === undefined ? {} : object(e.context));
      check(entries.length <= 16, "too many context entries");
      return { id: key, component: o.component, child: id(o.child), event: { name: actionName(e.name), context: Object.fromEntries(entries.map(([k, v]) => [id(k), value(v)])) } };
    }
    default: throw new Error("A2UI: unsupported component");
  }
}
function validateTree(nodes: Map<string, Node>) {
  check(nodes.size <= 64 && nodes.get("root")?.component === "Column", "expected root Column");
  const seen = new Set<string>();
  function visit(key: string, depth: number) {
    const n = nodes.get(key);
    check(n && depth <= 8 && !seen.has(key), "invalid component tree");
    seen.add(key);
    if (n.component === "Column") n.children.forEach(child => visit(child, depth + 1));
    if (n.component === "Button") {
      check(nodes.get(n.child)?.component === "Text", "expected button Text");
      visit(n.child, depth + 1);
    }
  }
  visit("root", 0);
  check(nodes.size === seen.size, "unattached component");
}
function bindingTypes(nodes: Map<string, Node>) {
  const types = new Map<string, "string" | "boolean">();
  function expectType(v: TextValue, type: "string" | "boolean") {
    if (typeof v === "string") return;
    const key = v["@path"], prior = types.get(key);
    check(prior === undefined || prior === type, "incompatible model binding");
    types.set(key, type);
  }
  for (const n of nodes.values()) {
    if (n.component === "Text") expectType(n.text, "string");
    if (n.component === "TextField") expectType(n.value, "string");
    if (n.component === "CheckBox") {
      expectType(n.label, "string");
      expectType(n.value, "boolean");
    }
  }
  return types;
}
function validateBindings(nodes: Map<string, Node>, model: Surface["model"]) {
  for (const [key, type] of bindingTypes(nodes)) {
    const stored = model.get(key);
    check(stored === undefined || typeof stored === type, "incompatible model binding");
  }
}
function updateModel(surface: Surface, key: string, value: ModelValue | null): Surface {
  const model = new Map(surface.model);
  if (value === null) model.delete(key); else model.set(key, value);
  check(model.size <= 64, "too many model fields");
  validateBindings(surface.nodes, model);
  return { ...surface, model };
}
export function receive(surface: Surface | null, wire: string): Surface | null {
  check(wire.length <= 32768, "oversized message");
  const envelope = object(JSON.parse(wire));
  const ops = Object.keys(envelope).filter(k => k !== "version");
  check(envelope.version === "1.0" && ops.length === 1, "invalid envelope");
  const op = ops[0], body = object(envelope[op]), surfaceId = id(body.surfaceId);
  if (op === "createSurface") {
    keys(body, "surfaceId", "catalogId");
    check(!surface && body.catalogId === catalogId, "unexpected surface or catalog");
    return { id: surfaceId, nodes: new Map(), model: new Map() };
  }
  check(surface && surface.id === surfaceId, "unknown surface");
  switch (op) {
    case "deleteSurface": keys(body, "surfaceId"); return null;
    case "updateComponents": {
      keys(body, "surfaceId", "components");
      check(Array.isArray(body.components) && body.components.length > 0 && body.components.length <= 64, "invalid component count");
      const nodes = new Map(surface.nodes), ids = new Set<string>();
      for (const v of body.components) {
        const n = node(v); check(!ids.has(n.id), "duplicate component"); ids.add(n.id); nodes.set(n.id, n);
      }
      validateTree(nodes);
      validateBindings(nodes, surface.model);
      return { ...surface, nodes };
    }
    case "updateDataModel": {
      keys(body, "surfaceId", "path", "value");
      const input = body.value;
      return updateModel(surface, path(body.path), input === null || typeof input === "boolean" ? input : text(input));
    }
    default: throw new Error("A2UI: unsupported message");
  }
}
export function resolve(model: Surface["model"], v: Value, fallback: ModelValue = ""): ModelValue {
  return typeof v === "object" ? model.get(v["@path"]) ?? fallback : v;
}
export function modelWire(surfaceId: string, path: string, value: ModelValue | null) {
  return messageWire(surfaceId, "updateDataModel", { path, value });
}
export function messageWire(surfaceId: string, operation: string, fields: Record<string, unknown>) {
  return JSON.stringify({ version: "1.0", [operation]: { ...fields, surfaceId } });
}
export function editField(surface: Surface, source: string, input: ModelValue): Surface {
  const n = surface.nodes.get(source);
  check(n?.component === "TextField" || n?.component === "CheckBox", "expected editable field");
  if (n.component === "CheckBox") {
    check(typeof input === "boolean", "expected checkbox value");
    return updateModel(surface, n.value["@path"], input);
  }
  check(typeof input === "string", "expected field text");
  return updateModel(surface, n.value["@path"], Array.from(input).slice(0, fieldLimit).join(""));
}
export function actionWire(surface: Surface, source: string) {
  const n = surface.nodes.get(source); check(n?.component === "Button", "expected action source");
  const types = bindingTypes(surface.nodes);
  const context = Object.fromEntries(Object.entries(n.event.context).map(([k, v]) => {
    const fallback = typeof v === "object" && types.get(v["@path"]) === "boolean" ? false : "";
    return [k, resolve(surface.model, v, fallback)];
  }));
  return JSON.stringify({ version: "1.0", action: { name: n.event.name, sourceComponentId: n.id, surfaceId: surface.id, timestamp: new Date().toISOString(), context } });
}

export type Scenario = {
  messages: readonly string[];
  dispatch(action: string): string;
};

export function startScenario(scenario: Scenario): Surface {
  const surface = scenario.messages.reduce<Surface | null>(receive, null);
  if (!surface) throw new Error("The scenario did not open an A2UI surface");
  return surface;
}

export function activate(surface: Surface, button: string, scenario: Scenario): Surface {
  const next = receive(surface, scenario.dispatch(actionWire(surface, button)));
  if (!next) throw new Error("The scenario closed its active A2UI surface");
  return next;
}
