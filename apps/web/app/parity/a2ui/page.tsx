"use client";

import { useState, type ReactNode } from "react";
import { activate, editField, profileSettings, resolve, startScenario } from "@unikit-bridge/a2ui";
import { Button, Checkbox, Input } from "@unikit-bridge/ui";

export default function A2uiParityPage() {
  const [surface, setSurface] = useState(() => startScenario(profileSettings));

  function render(id: string): ReactNode {
    const node = surface.nodes.get(id);
    if (!node) return null;
    const fieldId = `${surface.id}-${id}`;
    switch (node.component) {
      case "Column": return <div key={id} className="flex flex-col gap-3">{node.children.map(render)}</div>;
      case "Text": return (
        <p key={id} aria-live={typeof node.text === "string" ? undefined : "polite"} className="text-sm text-card-foreground">
          {String(resolve(surface.model, node.text))}
        </p>
      );
      case "TextField": return (
        <div key={id} className="flex flex-col gap-1">
          <label htmlFor={fieldId} className="text-sm font-medium text-card-foreground">{node.label}</label>
          <Input
            nativeID={fieldId}
            className="h-11 border-muted-foreground"
            value={String(resolve(surface.model, node.value))}
            onChangeText={(value) => setSurface((current) => editField(current, id, value))}
          />
        </div>
      );
      case "CheckBox": return (
        <div key={id} className="flex min-h-11 items-center gap-2">
          <Checkbox
            nativeID={fieldId}
            checked={resolve(surface.model, node.value) === true}
            onCheckedChange={(checked) => setSurface((current) => editField(current, id, checked))}
          />
          <label htmlFor={fieldId} className="text-sm text-card-foreground">{String(resolve(surface.model, node.label))}</label>
        </div>
      );
      case "Button": {
        const child = surface.nodes.get(node.child);
        if (child?.component !== "Text") return null;
        return (
          <Button key={id} className="min-h-11" onPress={() => setSurface(activate(surface, id, profileSettings))}>
            {String(resolve(surface.model, child.text))}
          </Button>
        );
      }
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-4 p-6">
      <header className="flex flex-col gap-1">
        <h1 className="text-3xl font-semibold text-foreground">A2UI</h1>
        <p className="text-sm text-muted-foreground">A local agent sends this form using A2UI 1.0 messages.</p>
      </header>
      <section aria-labelledby="a2ui-profile-heading" className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4">
        <h2 id="a2ui-profile-heading" className="text-lg font-semibold text-card-foreground">Profile settings</h2>
        {render("root")}
      </section>
    </main>
  );
}
