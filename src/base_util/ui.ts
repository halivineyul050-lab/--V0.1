/**
 * UI Utilities - Toast 通知
 */

type ToastType = "default" | "success" | "error" | "warning" | "info";

type ToastOptions = {
  durationMs?: number;
  type?: ToastType;
};

const STYLE_ID = "__base_util_toast_style__";
const ROOT_ID = "__base_util_toast_root__";

const DOT_COLORS: Record<ToastType, string> = {
  default: "linear-gradient(135deg, #7c3aed, #22c55e)",
  success: "#22c55e",
  error: "#ef4444",
  warning: "#f59e0b",
  info: "#3b82f6",
};

function ensureToastStyle(): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(STYLE_ID)) return;
  
  const style = document.createElement("style");
  style.id = STYLE_ID;
  style.textContent = `
    #${ROOT_ID} {
      position: fixed;
      right: 16px;
      top: 16px;
      z-index: 9999;
      display: flex;
      flex-direction: column;
      gap: 10px;
      pointer-events: none;
    }
    .base-util-toast {
      pointer-events: none;
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 12px;
      background: rgba(20, 20, 24, 0.92);
      color: rgba(255, 255, 255, 0.92);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.35);
      backdrop-filter: blur(10px);
      font-size: 14px;
      transform: translateY(-6px);
      opacity: 0;
      transition: transform 160ms ease, opacity 160ms ease;
    }
    .base-util-toast.show { transform: translateY(0); opacity: 1; }
    .base-util-toast.hide { transform: translateY(-6px); opacity: 0; }
    .base-util-toast .dot {
      flex-shrink: 0;
      margin-top: 4px;
      width: 8px;
      height: 8px;
      border-radius: 999px;
    }
    .base-util-toast .msg { white-space: pre-wrap; word-break: break-word; }
  `;
  document.head.appendChild(style);
}

function ensureToastRoot(): HTMLElement | null {
  if (typeof document === "undefined") return null;
  
  let root = document.getElementById(ROOT_ID);
  if (root) return root;
  
  root = document.createElement("div");
  root.id = ROOT_ID;
  document.body.appendChild(root);
  return root;
}

function showToast(message: string, opts?: ToastOptions): void {
  if (typeof document === "undefined") return;
  
  const text = String(message ?? "").trim();
  if (!text) return;
  
  ensureToastStyle();
  const root = ensureToastRoot();
  if (!root) return;
  
  const type = opts?.type ?? "default";
  const dotColor = DOT_COLORS[type];

  const el = document.createElement("div");
  el.className = "base-util-toast";
  el.innerHTML = `<span class="dot"></span><div class="msg"></div>`;
  
  const dotEl = el.querySelector(".dot") as HTMLElement;
  if (dotEl) dotEl.style.background = dotColor;
  
  const msgEl = el.querySelector(".msg") as HTMLElement;
  if (msgEl) msgEl.textContent = text;
  
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  
  const duration = Math.max(800, Math.min(15000, opts?.durationMs ?? 2600));
  
  setTimeout(() => {
    el.classList.remove("show");
    el.classList.add("hide");
    setTimeout(() => {
      el.remove();
      if (root.childElementCount === 0) root.remove();
    }, 180);
  }, duration);
}

// ============================================
// 公共 API
// ============================================

interface ToastFn {
  (message: string, opts?: ToastOptions): void;
  success: (message: string, opts?: Omit<ToastOptions, "type">) => void;
  error: (message: string, opts?: Omit<ToastOptions, "type">) => void;
  warning: (message: string, opts?: Omit<ToastOptions, "type">) => void;
  info: (message: string, opts?: Omit<ToastOptions, "type">) => void;
}

/**
 * 显示 Toast 通知
 *
 * toast("消息")           — 默认样式
 * toast.success("成功")   — 绿色
 * toast.error("失败")     — 红色
 * toast.warning("警告")   — 黄色
 * toast.info("提示")      — 蓝色
 */
export const toast: ToastFn = Object.assign(
  (message: string, opts?: ToastOptions) => showToast(message, opts),
  {
    success: (message: string, opts?: Omit<ToastOptions, "type">) =>
      showToast(message, { ...opts, type: "success" }),
    error: (message: string, opts?: Omit<ToastOptions, "type">) =>
      showToast(message, { ...opts, type: "error" }),
    warning: (message: string, opts?: Omit<ToastOptions, "type">) =>
      showToast(message, { ...opts, type: "warning" }),
    info: (message: string, opts?: Omit<ToastOptions, "type">) =>
      showToast(message, { ...opts, type: "info" }),
  }
);
