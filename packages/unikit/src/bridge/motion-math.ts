export const interpolateClamped = (
  value: number,
  inputRange: number[],
  outputRange: number[],
): number => {
  const first = inputRange[0] ?? 0;
  const last = inputRange[inputRange.length - 1] ?? 0;
  if (value <= first) return outputRange[0] ?? 0;
  if (value >= last) return outputRange[outputRange.length - 1] ?? 0;
  for (let index = 1; index < inputRange.length; index += 1) {
    const upper = inputRange[index]!;
    if (value <= upper) {
      const lower = inputRange[index - 1]!;
      const ratio = upper === lower ? 0 : (value - lower) / (upper - lower);
      const base = outputRange[index - 1] ?? 0;
      const span = (outputRange[index] ?? 0) - base;
      return base + ratio * span;
    }
  }
  return outputRange[outputRange.length - 1] ?? 0;
};
