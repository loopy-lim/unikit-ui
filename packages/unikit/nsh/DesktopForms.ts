import { signal } from "nsh";

type FieldErrors<T> = Partial<Record<keyof T, string>>;

export function createDesktopForm<T extends Record<string, string>>(
  initial: T,
  validate: (values: T) => FieldErrors<T>,
) {
  const values = signal({ ...initial });
  const attempted = signal(false);
  const submitted = signal<T | null>(null);
  const errors = () => attempted() ? validate(values()) : {} as FieldErrors<T>;
  return {
    values,
    errors,
    submitted,
    change(key: keyof T, value: string) {
      values.set({ ...values(), [key]: value });
      submitted.set(null);
    },
    submit() {
      attempted.set(true);
      submitted.set(Object.keys(validate(values())).length ? null : { ...values() });
    },
    reset() {
      values.set({ ...initial });
      attempted.set(false);
      submitted.set(null);
    },
  };
}
