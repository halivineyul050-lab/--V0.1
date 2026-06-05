/**
 * Storage Utilities - 本地存储工具
 */

import { safeJsonParse } from "./runtime";

/**
 * 从 localStorage 读取 JSON 数据
 */
export function readJson<T>(key: string, fallback?: T): T | undefined {
  if (typeof localStorage === "undefined") return fallback;
  
  const raw = localStorage.getItem(key);
  if (!raw) return fallback;
  
  return safeJsonParse<T>(raw, fallback);
}

const PRESERVE_KEY_PATTERNS = [/token/i, /auth/i, /credential/i, /session/i];

function isPreservedKey(key: string): boolean {
  return PRESERVE_KEY_PATTERNS.some((p) => p.test(key));
}

function clearNonEssential(): void {
  const keys = getAllKeys();
  for (const k of keys) {
    if (!isPreservedKey(k)) {
      localStorage.removeItem(k);
    }
  }
}

/**
 * 将数据写入 localStorage
 */
export function writeJson(key: string, value: unknown): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    if (e instanceof DOMException && e.name === "QuotaExceededError") {
      clearNonEssential();
      localStorage.setItem(key, JSON.stringify(value));
    } else {
      throw e;
    }
  }
}

/**
 * 从 localStorage 删除数据
 */
export function remove(key: string): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(key);
}

/**
 * 清空所有 localStorage 数据
 */
export function clearAll(): void {
  if (typeof localStorage === "undefined") return;
  localStorage.clear();
}

/**
 * 获取所有存储的键名
 */
export function getAllKeys(): string[] {
  if (typeof localStorage === "undefined") return [];
  
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) keys.push(key);
  }
  return keys;
}
