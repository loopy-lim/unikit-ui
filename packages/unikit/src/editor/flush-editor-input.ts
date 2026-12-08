type EditorInput = {
  readonly composing: boolean;
  readonly domObserver: {
    forceFlush(): void;
    flush(): void;
  };
};

export function flushEditorInput(view: { readonly composing: boolean }): boolean {
  if (view.composing) return false;
  const { domObserver } = view as EditorInput;
  if (!domObserver) return false;
  domObserver.forceFlush();
  domObserver.flush();
  return !view.composing;
}
