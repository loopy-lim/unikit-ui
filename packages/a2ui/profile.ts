import { catalogId, fieldLimit, messageWire, modelWire, type Scenario } from "./protocol";

const surface = "profileSettings";
const binding = (path: string) => ({ "@path": path });
const apply = "profile.apply";

export const profileSettings: Scenario = {
  messages: [
    messageWire(surface, "createSurface", { catalogId }),
    messageWire(surface, "updateComponents", { components: [
      { id: "root", component: "Column", children: ["intro", "name", "alerts", "apply", "status"] },
      { id: "intro", component: "Text", text: "Choose a display name and whether to include alerts in the preview." },
      { id: "name", component: "TextField", label: "Display name", value: binding("/name") },
      { id: "alerts", component: "CheckBox", label: "Include alerts", value: binding("/alerts") },
      { id: "apply", component: "Button", child: "applyLabel", action: { event: { name: apply, context: {
        name: binding("/name"), alerts: binding("/alerts"),
      } } } },
      { id: "applyLabel", component: "Text", text: "Apply profile" },
      { id: "status", component: "Text", text: binding("/status") },
    ] }),
    modelWire(surface, "/status", "No profile applied yet."),
  ],
  dispatch(wire) {
    const { version, action } = JSON.parse(wire);
    if (version !== "1.0" || action?.surfaceId !== surface || action?.sourceComponentId !== "apply"
      || action?.name !== apply || typeof action.context?.name !== "string" || typeof action.context?.alerts !== "boolean") {
      throw new Error("Unexpected profile action");
    }
    const name = action.context.name.trim();
    const status = !name ? "Enter a display name before applying."
      : Array.from(name).length > fieldLimit ? `Use at most ${fieldLimit} characters.`
      : `Applied profile: ${name} · Alerts ${action.context.alerts ? "on" : "off"}.`;
    return modelWire(surface, "/status", status);
  },
};
