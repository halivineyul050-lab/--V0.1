/**
 * Time Utilities - 时区稳定的时间文本工具
 */

export type TimeTextPrecision = "auto" | "date" | "minute" | "second";

export interface TimeTextParts {
  year: number;
  month: number;
  day: number;
  hour?: number;
  minute?: number;
  second?: number;
}

export interface FormatTimeTextOptions {
  /**
   * auto: 根据输入是否包含时间/秒自动决定输出精度。
   */
  precision?: TimeTextPrecision;
  /**
   * 输入为空或无法格式化时的兜底文本。无法解析的非空字符串会原样返回。
   */
  fallback?: string;
  dateSeparator?: string;
  timeSeparator?: string;
}

const NUMERIC_TIMESTAMP_RE = /^\d{10,13}$/;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function isValidParts(parts: TimeTextParts): boolean {
  if (parts.month < 1 || parts.month > 12) return false;
  if (parts.day < 1 || parts.day > daysInMonth(parts.year, parts.month)) return false;
  if (parts.hour !== undefined && (parts.hour < 0 || parts.hour > 23)) return false;
  if (parts.minute !== undefined && (parts.minute < 0 || parts.minute > 59)) return false;
  if (parts.second !== undefined && (parts.second < 0 || parts.second > 59)) return false;
  return true;
}

function fromDateUtc(date: Date): TimeTextParts | null {
  if (Number.isNaN(date.getTime())) return null;
  return {
    year: date.getUTCFullYear(),
    month: date.getUTCMonth() + 1,
    day: date.getUTCDate(),
    hour: date.getUTCHours(),
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
  };
}

function normalizeTimeText(text: string): string {
  return text
    .trim()
    .replace(/\s*(?:Z|[+-]\d{2}:?\d{2})$/i, "")
    .replace("T", " ")
    .replace(/(\d{1,2}:\d{1,2}:\d{1,2})\.\d+$/, "$1")
    .replace(/[年月]/g, "-")
    .replace(/[/.]/g, "-")
    .replace(/日/g, " ")
    .replace(/[时分]/g, ":")
    .replace(/秒/g, "")
    .replace(/:$/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * 解析常见日期时间文本，只读取文本里的年月日时分秒，不做时区换算。
 */
export function parseTimeTextParts(input: string): TimeTextParts | null {
  const normalized = normalizeTimeText(input);
  const match = normalized.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:\s+(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?)?$/
  );
  if (!match) return null;

  const parts: TimeTextParts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
  if (match[4] !== undefined) parts.hour = Number(match[4]);
  if (match[5] !== undefined) parts.minute = Number(match[5]);
  if (match[6] !== undefined) parts.second = Number(match[6]);

  return isValidParts(parts) ? parts : null;
}

function getTimeTextParts(input: string | number | Date): TimeTextParts | null {
  if (input instanceof Date) return fromDateUtc(input);

  if (typeof input === "number") {
    if (!Number.isFinite(input)) return null;
    return fromDateUtc(new Date(input < 1_000_000_000_000 ? input * 1000 : input));
  }

  const text = input.trim();
  if (!text) return null;
  if (NUMERIC_TIMESTAMP_RE.test(text)) return getTimeTextParts(Number(text));
  return parseTimeTextParts(text);
}

function renderTimeText(parts: TimeTextParts, options: FormatTimeTextOptions = {}): string {
  const dateSeparator = options.dateSeparator ?? "-";
  const timeSeparator = options.timeSeparator ?? ":";
  const precision =
    options.precision === "auto" || options.precision === undefined
      ? parts.hour === undefined
        ? "date"
        : parts.second === undefined
          ? "minute"
          : "second"
      : options.precision;

  const dateText = [
    String(parts.year).padStart(4, "0"),
    pad2(parts.month),
    pad2(parts.day),
  ].join(dateSeparator);

  if (precision === "date") return dateText;

  const timeItems = [pad2(parts.hour ?? 0), pad2(parts.minute ?? 0)];
  if (precision === "second") timeItems.push(pad2(parts.second ?? 0));
  return `${dateText} ${timeItems.join(timeSeparator)}`;
}

/**
 * 格式化时间文本，避免 `new Date("2026-04-28")` 这类写法受运行环境时区影响。
 */
export function formatTimeText(
  input: string | number | Date | null | undefined,
  options: FormatTimeTextOptions = {}
): string {
  const fallback = options.fallback ?? "";
  if (input === null || input === undefined) return fallback;

  const parts = getTimeTextParts(input);
  if (parts) return renderTimeText(parts, options);

  return typeof input === "string" ? input.trim() || fallback : fallback;
}

/**
 * 输出稳定的日期文本：YYYY-MM-DD。
 */
export function toDateText(
  input: string | number | Date | null | undefined,
  options: Omit<FormatTimeTextOptions, "precision"> = {}
): string {
  return formatTimeText(input, { ...options, precision: "date" });
}

/**
 * 输出稳定的日期时间文本：YYYY-MM-DD HH:mm，或通过 precision 指定秒级精度。
 */
export function toDateTimeText(
  input: string | number | Date | null | undefined,
  options: Omit<FormatTimeTextOptions, "precision"> & { precision?: "minute" | "second" } = {}
): string {
  return formatTimeText(input, { ...options, precision: options.precision ?? "minute" });
}
