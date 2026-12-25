type Transform = { translateX: number } | { translateY: number } | { scaleX: number } | { scaleY: number } | { rotate: string };
type Frames = Record<string, { opacity?: number; transform?: Transform[] }>;
type Timing = "ease" | "ease-in" | "ease-out" | "ease-in-out" | "linear";
type MotionRule = {
  animationName?: string;
  animationDuration?: number;
  animationDelay?: number;
  animationTimingFunction?: Timing;
  animationIterationCount?: number | "infinite";
  animationDirection?: "normal" | "reverse" | "alternate" | "alternate-reverse";
  animationFillMode?: "none" | "forwards" | "backwards" | "both";
  animationPlayState?: "paused" | "running";
  transitionProperty?: ("opacity" | "transform" | "backgroundColor" | "borderColor")[];
  transitionDuration?: number[];
  transitionDelay?: number[];
  transitionTimingFunction?: Timing[];
};

export type MotionStylesheet = {
  keyframes: Record<string, Frames>;
  classes: { name: string; style: MotionRule }[];
};

export function createMotionLookup<K extends object>(sheet: MotionStylesheet, keyframes: (frames: Frames) => K) {
  const frames = new Map(Object.entries(sheet.keyframes).map(([name, definition]) => [name, keyframes(definition)]));
  type Style = Omit<MotionRule, "animationName"> & { animationName?: K };
  const rules = new Map<string, { index: number; style: Style }[]>();
  sheet.classes.forEach(({ name, style }, index) => {
    const { animationName, ...settings } = style;
    const value = animationName === undefined ? settings : { ...settings, animationName: frames.get(animationName) };
    const entry = { index, style: value };
    const previous = rules.get(name);
    if (previous) previous.push(entry);
    else rules.set(name, [entry]);
  });
  return (className?: string): Style | undefined => {
    if (!className?.includes("motion-")) return undefined;
    const matches = className.split(/\s+/).flatMap(token => rules.get(token) ?? []);
    if (matches.length < 2) return matches[0]?.style;
    return Object.assign({}, ...matches.sort((a, b) => a.index - b.index).map(rule => rule.style));
  };
}
