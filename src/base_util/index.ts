/**
 * base_util - 基础工具集
 */

// Runtime utilities
export {
  sleep,
  clamp,
  safeJsonParse,
  stringifyPretty,
  devLog,
  createEventBus,
  type EventHandler,
} from "./runtime";

// Storage utilities
export {
  readJson,
  writeJson,
  remove,
  clearAll,
  getAllKeys,
} from "./storage";

// Time utilities
export {
  formatTimeText,
  parseTimeTextParts,
  toDateText,
  toDateTimeText,
  type FormatTimeTextOptions,
  type TimeTextParts,
  type TimeTextPrecision,
} from "./time";

// UI utilities
export { toast } from "./ui";

// Version
export const BASE_UTIL_VERSION = "1.0.0";
