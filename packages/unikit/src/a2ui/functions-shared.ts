import {
  ExpressionParser,
  computed,
  getValue,
  isSignal,
  type DataContext,
} from "@a2ui/web_core";

type Validation = { valid: boolean; message?: string };

export function resolveLocale(locale: unknown): string {
  if (typeof locale !== "string" || !locale) return "en-US";
  try {
    return Intl.NumberFormat.supportedLocalesOf(locale).length > 0 ? locale : "en-US";
  } catch {
    return "en-US";
  }
}

export function localeOf(context: DataContext): string {
  const candidate = (context as { locale?: unknown }).locale;
  return resolveLocale(typeof candidate === "string" ? candidate : undefined);
}

export function stringOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function validityOf(value: unknown): boolean | undefined {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const valid = (value as { valid?: unknown }).valid;
    if (typeof valid === "boolean") return valid;
  }
  return undefined;
}

export function truthy(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  const valid = validityOf(value);
  if (valid !== undefined) return valid;
  if (typeof value === "string") return value.toLowerCase() === "true";
  if (typeof value === "number") return value !== 0 && !Number.isNaN(value);
  return false;
}

export function validateRequired(val: unknown): Validation {
  let valid = true;
  if (val === null || val === undefined) valid = false;
  else if (typeof val === "string" && val === "") valid = false;
  else if (Array.isArray(val) && val.length === 0) valid = false;
  return valid ? { valid: true } : { valid: false, message: "This field is required." };
}

export function validateRegex(val: unknown, pattern: unknown): Validation {
  let compiled: RegExp;
  try {
    compiled = new RegExp(stringOf(pattern), "u");
  } catch {
    return { valid: false, message: "Value does not match required pattern." };
  }
  const isValid = compiled.test(String(val ?? ""));
  return isValid
    ? { valid: true }
    : { valid: false, message: "Value does not match required pattern." };
}

export function validateLength(val: unknown, min: unknown, max: unknown): Validation {
  let len = 0;
  if (typeof val === "string" || Array.isArray(val)) len = val.length;
  const minNumber = typeof min === "number" && !Number.isNaN(min) ? min : undefined;
  const maxNumber = typeof max === "number" && !Number.isNaN(max) ? max : undefined;
  if (minNumber !== undefined && len < minNumber) {
    return { valid: false, message: `Minimum length is ${minNumber}.` };
  }
  if (maxNumber !== undefined && len > maxNumber) {
    return { valid: false, message: `Maximum length is ${maxNumber}.` };
  }
  return { valid: true };
}

export function validateNumeric(val: unknown, min: unknown, max: unknown): Validation {
  const num = Number(val);
  if (Number.isNaN(num)) {
    return { valid: false, message: "Value must be a valid number." };
  }
  const minNumber = typeof min === "number" && !Number.isNaN(min) ? min : undefined;
  const maxNumber = typeof max === "number" && !Number.isNaN(max) ? max : undefined;
  if (minNumber !== undefined && num < minNumber) {
    return { valid: false, message: `Minimum value is ${minNumber}.` };
  }
  if (maxNumber !== undefined && num > maxNumber) {
    return { valid: false, message: `Maximum value is ${maxNumber}.` };
  }
  return { valid: true };
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

export function validateEmail(val: unknown): Validation {
  const isValid = typeof val === "string" && EMAIL_REGEX.test(val);
  return isValid
    ? { valid: true }
    : { valid: false, message: "Please enter a valid email address (e.g. user@example.com)." };
}

type TemplateAstPart = Record<string, unknown> & { path?: unknown; call?: unknown; "@call"?: unknown };

function adaptTemplatePart(part: unknown, catalogId: string | undefined): unknown {
  if (Array.isArray(part)) {
    return part.map((item) => adaptTemplatePart(item, catalogId));
  }
  if (part === null || typeof part !== "object") {
    return part;
  }
  const source = part as TemplateAstPart;
  if (
    typeof source.path === "string" &&
    source.componentId === undefined &&
    source["@path"] === undefined
  ) {
    return { "@path": source.path };
  }
  const callName = typeof source.call === "string" ? source.call : undefined;
  if (callName !== undefined && source["@call"] === undefined) {
    const args: Record<string, unknown> = {};
    const sourceArgs = source.args;
    if (sourceArgs && typeof sourceArgs === "object" && !Array.isArray(sourceArgs)) {
      for (const [key, value] of Object.entries(sourceArgs)) {
        args[key] = adaptTemplatePart(value, catalogId);
      }
    }
    return catalogId !== undefined ? { "@call": callName, args, catalogId } : { "@call": callName, args };
  }
  const adapted: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    adapted[key] = adaptTemplatePart(value, catalogId);
  }
  return adapted;
}

export function executeFormatString(template: string, context: DataContext, catalogId: string | undefined): unknown {
  const parser = new ExpressionParser();
  const parts = parser.parse(template);
  if (parts.length === 0) return "";
  const dynamicParts = parts.map((part) => {
    if (typeof part !== "object" || part === null || Array.isArray(part)) {
      return part;
    }
    return context.resolveSignal(adaptTemplatePart(part, catalogId));
  });
  return computed(() =>
    dynamicParts
      .map((part) => stringOf(isSignal(part) ? getValue(part) : part))
      .join(""),
  );
}

export function formatNumberValue(
  value: unknown,
  decimals: unknown,
  grouping: unknown,
  locale: string,
): string {
  const num = Number(value);
  if (Number.isNaN(num)) return "";
  const fractionDigits =
    typeof decimals === "number" && !Number.isNaN(decimals) ? decimals : undefined;
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
    useGrouping: typeof grouping === "boolean" ? grouping : undefined,
  }).format(num);
}

export function formatCurrencyValue(
  value: unknown,
  currencyInput: unknown,
  decimals: unknown,
  grouping: unknown,
  locale: string,
): string {
  const num = Number(value);
  if (Number.isNaN(num)) return "";
  const currency = stringOf(currencyInput).toUpperCase();
  const fractionDigits =
    typeof decimals === "number" && !Number.isNaN(decimals) ? decimals : 2;
  const useGrouping = typeof grouping === "boolean" ? grouping : undefined;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
      useGrouping,
    }).format(num);
  } catch {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "USD",
      currencyDisplay: "code",
      minimumFractionDigits: fractionDigits,
      maximumFractionDigits: fractionDigits,
      useGrouping,
    })
      .formatToParts(num)
      .map((part) => (part.type === "currency" ? currency : part.value))
      .join("");
  }
}

const DATE_TOKENS = /yyyy|yy|MMMM|MMM|MM|M|EEEE|E|dd|d|HH|H|hh|h|mm|ss|a/g;

const ISO_OFFSET = /(?:Z|[+-]\d{2}:?\d{2})$/;

const WRITTEN_FIELDS = /^([+-]?\d{4,6})-(\d{2})-(\d{2})(?:[T ](\d{2})(?::(\d{2})(?::(\d{2}))?)?)?/;

function parseTimestamp(value: string): { shifted: Date; instant: Date } | null {
  const instant = new Date(ISO_OFFSET.test(value) ? value : `${value}Z`);
  if (Number.isNaN(instant.getTime())) return null;
  let offsetMinutes = 0;
  const match = /([+-])(\d{2}):?(\d{2})$/.exec(value);
  if (match) {
    const sign = match[1] === "-" ? -1 : 1;
    offsetMinutes = sign * (Number(match[2]) * 60 + Number(match[3]));
  }
  const shifted = new Date(instant.getTime() + offsetMinutes * 60_000);
  const written = WRITTEN_FIELDS.exec(value);
  if (!written) return null;
  const field = (group: number | undefined) =>
    written[group as number] === undefined ? undefined : Number(written[group as number]);
  const roundTrips =
    field(1) === shifted.getUTCFullYear() &&
    field(2) === shifted.getUTCMonth() + 1 &&
    field(3) === shifted.getUTCDate() &&
    (field(4) ?? shifted.getUTCHours()) === shifted.getUTCHours() &&
    (field(5) ?? shifted.getUTCMinutes()) === shifted.getUTCMinutes() &&
    (field(6) ?? shifted.getUTCSeconds()) === shifted.getUTCSeconds();
  return roundTrips ? { shifted, instant } : null;
}

function dateNamesOf(locale: string): {
  monthsLong: string[];
  monthsShort: string[];
  weekdaysLong: string[];
  weekdaysShort: string[];
} {
  const dateTimeFormat = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });
  const monthsLong = Array.from({ length: 12 }, (_, month) =>
    dateTimeFormat.format(new Date(Date.UTC(2026, month, 15))),
  );
  const weekdayFormat = new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" });
  const weekdaysLong = Array.from({ length: 7 }, (_, day) =>
    weekdayFormat.format(new Date(Date.UTC(2026, 2, 15 + day))),
  );
  return {
    monthsLong,
    monthsShort: monthsLong.map((month) => month.slice(0, 3)),
    weekdaysLong,
    weekdaysShort: weekdaysLong.map((day) => day.slice(0, 3)),
  };
}

export function formatDateValue(value: unknown, formatPattern: unknown, locale: string): string {
  const raw = stringOf(value);
  if (!raw) return "";
  const parsed = parseTimestamp(raw);
  if (!parsed) return "";
  const { shifted, instant } = parsed;
  const pattern = stringOf(formatPattern) || "yyyy-MM-dd";
  if (pattern === "ISO") return instant.toISOString();
  const names = dateNamesOf(locale);
  const weekdayIndex = (shifted.getUTCDay() + 6) % 7;
  const hours = shifted.getUTCHours();
  const hours12 = hours % 12 || 12;
  const pad = (n: number) => String(n).padStart(2, "0");
  return pattern.replace(DATE_TOKENS, (token) => {
    switch (token) {
      case "yyyy":
        return String(shifted.getUTCFullYear());
      case "yy":
        return String(shifted.getUTCFullYear()).slice(-2);
      case "MMMM":
        return names.monthsLong[shifted.getUTCMonth()];
      case "MMM":
        return names.monthsShort[shifted.getUTCMonth()];
      case "MM":
        return pad(shifted.getUTCMonth() + 1);
      case "M":
        return String(shifted.getUTCMonth() + 1);
      case "EEEE":
        return names.weekdaysLong[weekdayIndex];
      case "E":
        return names.weekdaysShort[weekdayIndex];
      case "dd":
        return pad(shifted.getUTCDate());
      case "d":
        return String(shifted.getUTCDate());
      case "HH":
        return pad(hours);
      case "H":
        return String(hours);
      case "hh":
        return pad(hours12);
      case "h":
        return String(hours12);
      case "mm":
        return pad(shifted.getUTCMinutes());
      case "ss":
        return pad(shifted.getUTCSeconds());
      case "a":
        return hours < 12 ? "AM" : "PM";
      default:
        return token;
    }
  });
}

export function pluralizeValue(value: unknown, forms: Record<string, unknown>, locale: string): string {
  const count = Number(value);
  let category: string;
  if (count === 0 && forms["zero"] !== undefined) category = "zero";
  else if (count === 1 && forms["one"] !== undefined) category = "one";
  else if (count === 2 && forms["two"] !== undefined) category = "two";
  else category = new Intl.PluralRules(locale).select(count);
  return stringOf(forms[category] ?? forms["other"] ?? "");
}
