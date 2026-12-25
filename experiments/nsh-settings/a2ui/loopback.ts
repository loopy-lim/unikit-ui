import { catalogId } from "@unikit-bridge/a2ui";

const surfaceId = "profileCard";
function wire(op: string, fields: Record<string, unknown>) {
  return JSON.stringify({ version: "1.0", [op]: { surfaceId, ...fields } });
}
export const initialMessages = [
  wire("createSurface", { catalogId }),
  wire("updateComponents", { components: [
    { id: "root", component: "Column", children: ["title", "field", "submit", "result"] },
    { id: "title", component: "Text", text: "Create a greeting from your name." },
    { id: "field", component: "TextField", label: "Greeting name", value: { "@path": "/name" } },
    { id: "label", component: "Text", text: "Send greeting" },
    { id: "submit", component: "Button", child: "label", action: { event: { name: "greet", context: { recipient: { "@path": "/name" } } } } },
    { id: "result", component: "Text", text: { "@path": "/reply" } },
  ] }),
  wire("updateDataModel", { path: "/reply", value: "Waiting for a greeting." }),
];
export function loopback(message: string) {
  const { version, action } = JSON.parse(message);
  if (version !== "1.0" || action?.surfaceId !== surfaceId || action?.name !== "greet" || action.sourceComponentId !== "submit" || typeof action.context?.recipient !== "string") throw new Error("Unexpected greeting action");
  const name = action.context.recipient.trim().slice(0, 100);
  return wire("updateDataModel", { path: "/reply", value: name ? `Hello, ${name}!` : "Enter your name before sending." });
}
