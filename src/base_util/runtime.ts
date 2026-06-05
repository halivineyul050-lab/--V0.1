/**
 * Runtime Utilities - 运行时工具
 */

/**
 * 延迟指定毫秒
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * 限制数值在指定范围内
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * 安全解析 JSON
 */
export function safeJsonParse<T>(str: string, fallback?: T): T | undefined {
  try {
    return JSON.parse(str) as T;
  } catch {
    return fallback;
  }
}

/**
 * 格式化 JSON 输出
 */
export function stringifyPretty(obj: unknown): string {
  return JSON.stringify(obj, null, 2);
}

/**
 * 开发环境日志
 */
export function devLog(...args: unknown[]): void {
  if (import.meta.env?.DEV) {
    console.log("[DEV]", ...args);
  }
}

/**
 * 事件处理器类型
 */
export type EventHandler<T = unknown> = (data: T) => void;

/**
 * 创建简单的事件总线
 */
export function createEventBus<T extends Record<string, unknown>>() {
  const handlers = new Map<keyof T, Set<EventHandler<any>>>();

  return {
    on<K extends keyof T>(event: K, handler: EventHandler<T[K]>): () => void {
      if (!handlers.has(event)) {
        handlers.set(event, new Set());
      }
      handlers.get(event)!.add(handler);
      return () => handlers.get(event)?.delete(handler);
    },

    emit<K extends keyof T>(event: K, data: T[K]): void {
      handlers.get(event)?.forEach((h) => h(data));
    },

    off<K extends keyof T>(event: K, handler?: EventHandler<T[K]>): void {
      if (handler) {
        handlers.get(event)?.delete(handler);
      } else {
        handlers.delete(event);
      }
    },
  };
}
