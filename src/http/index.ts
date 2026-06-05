/**
 * HTTP Client - 基于 fetch 的 HTTP 请求封装
 * 支持自动 token 管理、请求拦截、超时控制等功能
 */

const TOKEN_KEY = "auth_token";
const DEFAULT_TIMEOUT = 600000;

// 登录相关路径
const AUTH_PATHS = ["login", "register", "auth/login", "auth/register"];

// Token 字段名
const TOKEN_FIELDS = ["token", "accessToken", "access_token"];

export interface ApiSuccessResponse<TData> {
  success?: true;
  code?: 0 | 200 | string | number;
  data: TData;
  message?: string;
  msg?: string;
}

export interface ApiErrorResponse {
  success?: false;
  code?: string | number;
  error?: string;
  message?: string;
  msg?: string;
}

export type ApiResponse<TData> = ApiSuccessResponse<TData> | ApiErrorResponse | Record<string, unknown>;

export interface RequestOptions<TBody = unknown> {
  method?: "GET" | "POST" | "PUT" | "DELETE" | "PATCH";
  headers?: Record<string, string>;
  json?: TBody;
  form?: Record<string, string> | FormData;
  query?: Record<string, string | number | boolean>;
  timeoutMs?: number | null;
  signal?: AbortSignal;
}

export interface UploadProgress {
  loaded: number;
  total: number;
  percent: number;
  fileName?: string;
  fileIndex?: number;
  totalFiles?: number;
  completedFiles?: number;
}

export interface UploadFileOptions {
  timeoutMs?: number | null;
  signal?: AbortSignal;
  onProgress?: (progress: UploadProgress) => void;
}

export interface UploadFilesOptions extends UploadFileOptions {
  fieldName?: string;
}

export interface BatchUploadOptions extends UploadFileOptions {
  batchSize?: number;
  fieldName?: string;
  requestMode?: "auto" | "single" | "multi";
}

/**
 * 获取存储的 token
 */
function getToken(): string | null {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

/**
 * 保存 token
 */
function saveToken(token: string): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
}

/**
 * 从响应数据中提取 token
 */
function extractToken(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;
  
  const obj = data as Record<string, unknown>;
  
  // 直接字段
  for (const field of TOKEN_FIELDS) {
    if (typeof obj[field] === "string") {
      return obj[field] as string;
    }
  }
  
  // 嵌套在 data 中
  if (obj.data && typeof obj.data === "object") {
    const nested = obj.data as Record<string, unknown>;
    for (const field of TOKEN_FIELDS) {
      if (typeof nested[field] === "string") {
        return nested[field] as string;
      }
    }
  }
  
  return null;
}

/**
 * 从响应中提取业务数据
 */
function extractData<T>(response: unknown): T {
  if (!response || typeof response !== "object") {
    return response as T;
  }
  
  const obj = response as Record<string, unknown>;
  
  // 检查业务失败
  const errMsg = (obj.message as string) || (obj.msg as string) || (obj.error as string) || "请求失败";
  if (obj.code !== undefined && obj.code !== 0) {
    throw new Error(errMsg);
  }
  if (obj.success === false) {
    throw new Error(errMsg);
  }
  if (obj.ok === false) {
    throw new Error(errMsg);
  }
  
  // 提取数据
  if ("data" in obj) return obj.data as T;
  if ("result" in obj) return obj.result as T;
  
  return response as T;
}

/**
 * 构建请求 URL
 */
function buildUrl(url: string, query?: Record<string, string | number | boolean>): string {
  if (!query) return url;
  
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    params.append(key, String(value));
  }
  
  const separator = url.includes("?") ? "&" : "?";
  return url + separator + params.toString();
}

function normalizeEndpointPath(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return url.replace(/^\/+/, "");
}

function resolveRequestCredentials(url: string): RequestCredentials {
  if (typeof window === "undefined") {
    return /^https?:\/\//i.test(url) ? "omit" : "include";
  }
  try {
    const target = new URL(url, window.location.href);
    return target.origin === window.location.origin ? "include" : "omit";
  } catch {
    return "include";
  }
}

/**
 * 判断是否为登录相关接口
 */
function isAuthPath(url: string): boolean {
  const normalized = normalizeEndpointPath(url);
  return AUTH_PATHS.some((path) => normalized.includes(path));
}

function buildAuthHeaders(headers: Record<string, string> = {}): Record<string, string> {
  const requestHeaders: Record<string, string> = { ...headers };
  const token = getToken();
  if (token && !requestHeaders.Authorization) {
    requestHeaders.Authorization = `Bearer ${token}`;
  }
  const previewBase = getRuntimeBasePath();
  if (previewBase && !requestHeaders["X-Preview-Base"]) {
    requestHeaders["X-Preview-Base"] = previewBase;
  }
  return requestHeaders;
}

function resolveBatchUploadMode(url: string, opts?: BatchUploadOptions): "single" | "multi" {
  if (opts?.requestMode === "single" || opts?.requestMode === "multi") {
    return opts.requestMode;
  }
  if (opts?.fieldName?.trim()) {
    return "multi";
  }
  const normalizedPath = (normalizeEndpointPath(url).split(/[?#]/)[0] || "").replace(/\/+$/, "");
  return normalizedPath.endsWith("/batch") ? "multi" : "single";
}

function getRuntimeBasePath(): string {
  if (typeof window === "undefined") return "";
  const pathname = window.location.pathname || "/";
  const previewMatch = pathname.match(/^\/preview\/[^/]+/);
  if (previewMatch?.[0]) return previewMatch[0].replace(/\/+$/, "");
  const base = (typeof document !== "undefined" && document.querySelector("base")?.getAttribute("href")) || "";
  if (!base || /^https?:\/\//i.test(base)) return "";
  return base === "/" ? "" : base.replace(/\/+$/, "");
}

async function performRequest<TBody = unknown>(
  url: string,
  opts?: RequestOptions<TBody>
): Promise<unknown> {
  const {
    method = "GET",
    headers = {},
    json,
    form,
    query,
    timeoutMs = DEFAULT_TIMEOUT,
    signal,
  } = opts || {};

  // 构建 URL
  const fullUrl = buildUrl(normalizeEndpointPath(url), query);

  // 构建请求头
  const requestHeaders = buildAuthHeaders(headers);

  // 构建请求体
  let body: string | FormData | undefined;

  if (json) {
    requestHeaders["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (form) {
    if (form instanceof FormData) {
      body = form;
      // FormData 不需要设置 Content-Type，浏览器会自动处理
    } else {
      requestHeaders["Content-Type"] = "application/x-www-form-urlencoded";
      body = new URLSearchParams(form).toString();
    }
  }

  // 超时控制
  const controller = new AbortController();
  const shouldUseTimeout = typeof timeoutMs === "number" && Number.isFinite(timeoutMs) && timeoutMs > 0;
  const timeoutId = shouldUseTimeout ? setTimeout(() => controller.abort(), timeoutMs) : null;

  try {
    const response = await fetch(fullUrl, {
      method,
      headers: requestHeaders,
      body,
      credentials: resolveRequestCredentials(fullUrl),
      signal: signal || controller.signal,
    });

    if (timeoutId) clearTimeout(timeoutId);

    // 解析响应
    const contentType = response.headers.get("content-type");
    let data: unknown;

    if (contentType?.includes("application/json")) {
      data = await response.json();
    } else {
      data = await response.text();
    }

    // 401 未认证 / token 过期 → 清除登录态，跳转登录页
    if (response.status === 401 && !isAuthPath(url)) {
      clearToken();
      if (typeof localStorage !== "undefined") localStorage.removeItem("user");
      if (typeof window !== "undefined") {
        window.location.hash = "#/login";
        window.location.reload();
      }
      throw new Error("登录已过期，请重新登录");
    }

    // 403 权限不足 → 通知 AuthContext 刷新用户权限
    if (response.status === 403 && !isAuthPath(url)) {
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth:forbidden"));
      }
    }

    // HTTP 错误
    if (!response.ok) {
      const body = data as Record<string, unknown> | undefined;
      const message =
        body?.message || body?.msg || body?.error ||
        `HTTP ${response.status} ${response.statusText}`.trim();
      throw new Error(String(message));
    }

    // 登录接口自动保存 token
    if (isAuthPath(url)) {
      const token = extractToken(data);
      if (token) {
        saveToken(token);
      }
    }

    // 提取业务数据
    return data;
  } catch (error) {
    if (timeoutId) clearTimeout(timeoutId);

    if (error instanceof Error && error.name === "AbortError") {
      throw new Error(shouldUseTimeout ? "请求超时" : "请求已取消");
    }

    throw error;
  }
}

/**
 * 发送请求并保留后端原始响应结构（如 { success, data, message }）。
 */
export async function requestRaw<TResponse = unknown, TBody = unknown>(
  url: string,
  opts?: RequestOptions<TBody>
): Promise<TResponse> {
  return (await performRequest(url, opts)) as TResponse;
}

/**
 * 发送请求并自动解包 data / result。
 * 这是推荐默认使用的 API。
 */
export async function requestData<TData = unknown, TBody = unknown>(
  url: string,
  opts?: RequestOptions<TBody>
): Promise<TData> {
  const response = await requestRaw<ApiResponse<TData>, TBody>(url, opts);
  return extractData<TData>(response);
}

/**
 * @deprecated 使用 requestData()；保留兼容旧代码。
 */
export async function request<TData = unknown, TBody = unknown>(
  url: string,
  opts?: RequestOptions<TBody>
): Promise<TData> {
  return requestData<TData, TBody>(url, opts);
}

/**
 * 上传文件（multipart/form-data）
 * - file: 用户选择的 File 对象（来自 input[type=file]）
 * - extraFields: 额外表单字段，如 { category: "excel" }
 * - 返回值已解包，与 request() 一致
 */
export async function uploadFile<TData = unknown>(
  url: string,
  file: File,
  extraFields?: Record<string, string>,
  opts?: UploadFileOptions
): Promise<TData> {
  const fullUrl = normalizeEndpointPath(url);
  const requestHeaders = buildAuthHeaders();

  return new Promise<TData>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", fullUrl, true);
    xhr.withCredentials = resolveRequestCredentials(fullUrl) === "include";
    xhr.timeout =
      typeof opts?.timeoutMs === "number" && Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0
        ? opts.timeoutMs
        : opts?.timeoutMs === null
          ? 0
          : DEFAULT_TIMEOUT;

    for (const [key, value] of Object.entries(requestHeaders)) {
      xhr.setRequestHeader(key, value);
    }

    const abortHandler = () => {
      xhr.abort();
    };
    opts?.signal?.addEventListener("abort", abortHandler, { once: true });

    xhr.upload.onprogress = (event) => {
      if (!opts?.onProgress || !event.lengthComputable) return;
      const percent = event.total > 0 ? Math.min(100, Math.round((event.loaded / event.total) * 100)) : 0;
      opts.onProgress({
        loaded: event.loaded,
        total: event.total,
        percent,
        fileName: file.name,
        fileIndex: 0,
        totalFiles: 1,
        completedFiles: percent >= 100 ? 1 : 0,
      });
    };

    xhr.onerror = () => {
      opts?.signal?.removeEventListener("abort", abortHandler);
      reject(new Error("网络请求失败"));
    };

    xhr.ontimeout = () => {
      opts?.signal?.removeEventListener("abort", abortHandler);
      reject(new Error("请求超时"));
    };

    xhr.onabort = () => {
      opts?.signal?.removeEventListener("abort", abortHandler);
      reject(new Error("请求已取消"));
    };

    xhr.onload = () => {
      opts?.signal?.removeEventListener("abort", abortHandler);
      const contentType = xhr.getResponseHeader("content-type") || "";
      let data: unknown = xhr.responseText;

      if (contentType.includes("application/json")) {
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          reject(new Error("响应解析失败"));
          return;
        }
      }

      if (xhr.status === 401 && !isAuthPath(url)) {
        clearToken();
        if (typeof localStorage !== "undefined") localStorage.removeItem("user");
        if (typeof window !== "undefined") {
          window.location.hash = "#/login";
          window.location.reload();
        }
        reject(new Error("登录已过期，请重新登录"));
        return;
      }

      if (xhr.status === 403 && !isAuthPath(url) && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth:forbidden"));
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const body = data as Record<string, unknown> | undefined;
        const message =
          body?.message || body?.msg || body?.error ||
          `HTTP ${xhr.status} ${xhr.statusText}`.trim();
        reject(new Error(String(message)));
        return;
      }

      if (isAuthPath(url)) {
        const token = extractToken(data);
        if (token) {
          saveToken(token);
        }
      }

      if (opts?.onProgress) {
        opts.onProgress({
          loaded: file.size,
          total: file.size,
          percent: 100,
          fileName: file.name,
          fileIndex: 0,
          totalFiles: 1,
          completedFiles: 1,
        });
      }

      resolve(extractData<TData>(data));
    };

    const fd = new FormData();
    fd.append("file", file);
    if (extraFields) {
      for (const [k, v] of Object.entries(extraFields)) {
        fd.append(k, v);
      }
    }
    xhr.send(fd);
  });
}

export async function uploadFiles<TData = unknown>(
  url: string,
  files: File[],
  extraFields?: Record<string, string>,
  opts?: UploadFilesOptions,
): Promise<TData> {
  if (files.length === 0) {
    throw new Error("未选择上传文件");
  }

  const fullUrl = normalizeEndpointPath(url);
  const requestHeaders = buildAuthHeaders();
  const fieldName = opts?.fieldName?.trim() || "files";
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);

  return new Promise<TData>((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", fullUrl, true);
    xhr.withCredentials = resolveRequestCredentials(fullUrl) === "include";
    xhr.timeout =
      typeof opts?.timeoutMs === "number" && Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0
        ? opts.timeoutMs
        : opts?.timeoutMs === null
          ? 0
          : DEFAULT_TIMEOUT;

    for (const [key, value] of Object.entries(requestHeaders)) {
      xhr.setRequestHeader(key, value);
    }

    const abortHandler = () => {
      xhr.abort();
    };
    opts?.signal?.addEventListener("abort", abortHandler, { once: true });

    xhr.upload.onprogress = (event) => {
      if (!opts?.onProgress || !event.lengthComputable) return;
      const percent = event.total > 0 ? Math.min(100, Math.round((event.loaded / event.total) * 100)) : 0;
      opts.onProgress({
        loaded: event.loaded,
        total: event.total || totalBytes,
        percent,
        totalFiles: files.length,
        completedFiles: percent >= 100 ? files.length : 0,
      });
    };

    xhr.onerror = () => {
      opts?.signal?.removeEventListener("abort", abortHandler);
      reject(new Error("网络请求失败"));
    };

    xhr.ontimeout = () => {
      opts?.signal?.removeEventListener("abort", abortHandler);
      reject(new Error("请求超时"));
    };

    xhr.onabort = () => {
      opts?.signal?.removeEventListener("abort", abortHandler);
      reject(new Error("请求已取消"));
    };

    xhr.onload = () => {
      opts?.signal?.removeEventListener("abort", abortHandler);
      const contentType = xhr.getResponseHeader("content-type") || "";
      let data: unknown = xhr.responseText;

      if (contentType.includes("application/json")) {
        try {
          data = JSON.parse(xhr.responseText);
        } catch {
          reject(new Error("响应解析失败"));
          return;
        }
      }

      if (xhr.status === 401 && !isAuthPath(url)) {
        clearToken();
        if (typeof localStorage !== "undefined") localStorage.removeItem("user");
        if (typeof window !== "undefined") {
          window.location.hash = "#/login";
          window.location.reload();
        }
        reject(new Error("登录已过期，请重新登录"));
        return;
      }

      if (xhr.status === 403 && !isAuthPath(url) && typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("auth:forbidden"));
      }

      if (xhr.status < 200 || xhr.status >= 300) {
        const body = data as Record<string, unknown> | undefined;
        const message =
          body?.message || body?.msg || body?.error ||
          `HTTP ${xhr.status} ${xhr.statusText}`.trim();
        reject(new Error(String(message)));
        return;
      }

      if (opts?.onProgress) {
        opts.onProgress({
          loaded: totalBytes,
          total: totalBytes,
          percent: 100,
          totalFiles: files.length,
          completedFiles: files.length,
        });
      }

      resolve(extractData<TData>(data));
    };

    const fd = new FormData();
    for (const file of files) {
      fd.append(fieldName, file);
    }
    if (extraFields) {
      for (const [k, v] of Object.entries(extraFields)) {
        fd.append(k, v);
      }
    }
    xhr.send(fd);
  });
}

export async function uploadFilesInBatches<TData = unknown>(
  url: string,
  files: File[],
  extraFields?: Record<string, string>,
  opts?: BatchUploadOptions,
): Promise<TData[]> {
  const batchSize = Math.max(1, opts?.batchSize ?? 3);
  const uploadMode = resolveBatchUploadMode(url, opts);
  const fieldName = opts?.fieldName?.trim() || "files";
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
  const loadedByIndex = new Map<number, number>();
  const results: TData[] = [];
  let completedFiles = 0;

  const emitProgress = (file: File, fileIndex: number) => {
    if (!opts?.onProgress) return;
    const loaded = Array.from(loadedByIndex.values()).reduce((sum, value) => sum + value, 0);
    const percent = totalBytes > 0 ? Math.min(100, Math.round((loaded / totalBytes) * 100)) : 0;
    opts.onProgress({
      loaded,
      total: totalBytes,
      percent,
      fileName: file.name,
      fileIndex,
      totalFiles: files.length,
      completedFiles,
    });
  };

  for (let start = 0; start < files.length; start += batchSize) {
    const batch = files.slice(start, start + batchSize);
    if (uploadMode === "multi") {
      const batchTotalBytes = batch.reduce((sum, file) => sum + file.size, 0);
      for (let offset = 0; offset < batch.length; offset += 1) {
        const fileIndex = start + offset;
        loadedByIndex.set(fileIndex, 0);
        emitProgress(batch[offset], fileIndex);
      }

      const updateBatchLoaded = (loaded: number, total: number) => {
        const normalizedLoaded =
          total > 0
            ? Math.min(batchTotalBytes, Math.round((loaded / total) * batchTotalBytes))
            : Math.min(batchTotalBytes, loaded);
        let remaining = normalizedLoaded;
        for (let offset = 0; offset < batch.length; offset += 1) {
          const file = batch[offset];
          const fileIndex = start + offset;
          const fileLoaded = Math.max(0, Math.min(file.size, remaining));
          loadedByIndex.set(fileIndex, fileLoaded);
          remaining -= fileLoaded;
        }
        const lastIndex = start + batch.length - 1;
        emitProgress(batch[batch.length - 1], lastIndex);
      };

      const batchResults = await uploadFiles<TData[]>(url, batch, extraFields, {
        fieldName,
        timeoutMs: opts?.timeoutMs,
        signal: opts?.signal,
        onProgress: (progress) => {
          updateBatchLoaded(progress.loaded, progress.total);
        },
      });

      if (!Array.isArray(batchResults)) {
        throw new Error("批量上传接口必须返回数组结果");
      }

      for (let offset = 0; offset < batch.length; offset += 1) {
        const file = batch[offset];
        const fileIndex = start + offset;
        loadedByIndex.set(fileIndex, file.size);
      }
      completedFiles += batch.length;
      const lastIndex = start + batch.length - 1;
      emitProgress(batch[batch.length - 1], lastIndex);
      results.push(...batchResults);
      continue;
    }

    const batchResults = await Promise.all(
      batch.map(async (file, offset) => {
        const fileIndex = start + offset;
        loadedByIndex.set(fileIndex, 0);
        emitProgress(file, fileIndex);
        const result = await uploadFile<TData>(url, file, extraFields, {
          timeoutMs: opts?.timeoutMs,
          signal: opts?.signal,
          onProgress: (progress) => {
            loadedByIndex.set(fileIndex, progress.loaded);
            emitProgress(file, fileIndex);
          },
        });
        loadedByIndex.set(fileIndex, file.size);
        completedFiles += 1;
        emitProgress(file, fileIndex);
        return result;
      }),
    );
    results.push(...batchResults);
  }

  return results;
}

/**
 * 构造自家后端的文件代理 URL（用于 `<img src>` / `<video src>` / `<a href>` 等展示场景）。
 *
 * 返回站点绝对路径（以 `/` 开头），可以直接放在属性里使用，也可以安全地和
 * `window.location.origin` 拼接成绝对 URL。
 *
 * 注意：**这个 URL 只适合给当前前端站点使用**，不要交给第三方内网服务（AI 生图 /
 * 视频合成 / 回调等）。给第三方用时请改用 `getPublicFileUrl(fileId, { ttlSeconds })`，
 * 它会拿到公网直链或长期签名 URL。
 */
export function getFileUrl(fileId: string): string {
  const basePath = getRuntimeBasePath();
  return `${basePath}/api/files/${fileId}`;
}

export interface PublicFileUrlOptions {
  /** OSS 签名 URL 过期时间（秒），默认后端按 24h 处理，最长 7d；local 模式忽略 */
  ttlSeconds?: number;
  signal?: AbortSignal;
}

export interface PublicFileUrlResult {
  /** 可交给第三方使用的 URL */
  url: string;
  storageProvider: "local" | "oss";
  /** OSS 签名 URL 的 ISO 过期时间，public bucket 直链时不返回 */
  expiresAt?: string;
}

/**
 * 拿到可以交给第三方（AI 生图 / 视频合成 / 回调等）使用的文件 URL。
 *
 * - OSS 模式：返回公网直链或长期签名 URL（默认 24h）
 * - local 模式：返回 `buildPublicFileUrl(req, id)` 拼出的绝对代理 URL
 *   （如果宿主本身不公网可达，第三方仍然拉不到；这层判断请由业务方或被调用的
 *    路由层（如 `/api/video-composite/generate`）兜底）
 */
export async function getPublicFileUrl(
  fileId: string,
  opts: PublicFileUrlOptions = {},
): Promise<PublicFileUrlResult> {
  const previewBase = getRuntimeBasePath();
  return requestData<PublicFileUrlResult>(`/api/files/${fileId}/public-url`, {
    method: "GET",
    headers: previewBase ? { "X-Preview-Base": previewBase } : undefined,
    query: opts.ttlSeconds ? { ttl: opts.ttlSeconds } : undefined,
    signal: opts.signal,
  });
}

/**
 * 清除 token（登出时使用）
 */
export function clearToken(): void {
  if (typeof localStorage === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
}

/**
 * 手动设置 token
 */
export function setToken(token: string): void {
  saveToken(token);
}
