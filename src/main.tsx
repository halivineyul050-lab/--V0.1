import React, { StrictMode, Component } from 'react';
import type { ReactNode, ErrorInfo } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';


// __FUNAI_PREVIEW_LOGGER__
const reportToParent = (type: string, payload: unknown) => {
  try {
    window.parent?.postMessage({ source: "iframe-preview-error", type, payload }, "*");
  } catch {}
  try {
    const body = JSON.stringify({ type, ts: Date.now(), payload });
    navigator.sendBeacon?.("/api/__frontend_errors", new Blob([body], { type: "application/json" }))
      || fetch("/api/__frontend_errors", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  } catch {}
};

window.addEventListener("error", (event) => {
  if (event.message?.includes("ResizeObserver")) return;
  reportToParent("error", {
    message: event.message,
    filename: event.filename,
    lineno: event.lineno,
    colno: event.colno,
    stack: event.error?.stack
  });
}, true);

window.addEventListener("unhandledrejection", (event) => {
  const r = event.reason;
  const isErr = r instanceof Error;
  reportToParent("unhandledrejection", {
    message: isErr ? r.message : String(r),
    stack: isErr ? r.stack : undefined
  });
});

const _origConsoleError = console.error;
console.error = (...args: unknown[]) => {
  _origConsoleError.apply(console, args as any);
  reportToParent("console_error", {
    args: args.map(a => a instanceof Error ? { message: a.message, stack: a.stack } : a)
  });
};

const originalFetch = window.fetch.bind(window);
(window as Window & typeof globalThis).fetch = (async (...args: Parameters<typeof fetch>) => {
  try {
    const res = await originalFetch(...args);
    if (res.status >= 500) {
      let body: string | undefined;
      try { body = (await res.clone().text())?.slice(0, 500); } catch {}
      reportToParent("fetch_5xx", { url: res.url, status: res.status, statusText: res.statusText, body });
    } else {
      try {
        const ct = res.headers.get("content-type") || "";
        if (ct.includes("application/json")) {
          const json = await res.clone().json();
          if (json && json.success === false && json.error) {
            reportToParent("api_error", { url: res.url, status: res.status, error: String(json.error).slice(0, 500) });
          }
        }
      } catch {}
    }
    return res;
  } catch (err) {
    reportToParent("fetch_error", { url: String(args[0]), error: String(err) });
    throw err;
  }
}) as typeof fetch;

const originalXHROpen = XMLHttpRequest.prototype.open;
const originalXHRSend = XMLHttpRequest.prototype.send;
XMLHttpRequest.prototype.open = function (method: string, url: string | URL, ...rest: any[]) {
  (this as any).__reportUrl = typeof url === "string" ? url : url.toString();
  (this as any).__reportMethod = method;
  const args: any[] = [method, url as any, ...rest];
  return originalXHROpen.apply(this, args);
};
XMLHttpRequest.prototype.send = function (...args: any[]) {
  this.addEventListener("load", () => {
    if (this.status >= 500) {
      reportToParent("xhr_5xx", {
        url: (this as any).__reportUrl,
        method: (this as any).__reportMethod,
        status: this.status,
        statusText: this.statusText,
        body: this.responseText?.slice(0, 500)
      });
    } else {
      try {
        const ct = this.getResponseHeader("content-type") || "";
        if (ct.includes("application/json")) {
          const json = JSON.parse(this.responseText);
          if (json && json.success === false && json.error) {
            reportToParent("api_error", {
              url: (this as any).__reportUrl,
              method: (this as any).__reportMethod,
              status: this.status,
              error: String(json.error).slice(0, 500)
            });
          }
        }
      } catch {}
    }
  });
  this.addEventListener("error", () => {
    reportToParent("xhr_error", { url: (this as any).__reportUrl, method: (this as any).__reportMethod });
  });
  return originalXHRSend.call(this, ...args);
};

class DevErrBoundary extends Component<{ children: ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  componentDidCatch(err: Error, info: ErrorInfo) {
    reportToParent("render_error", { message: err.message, stack: err.stack, componentStack: info.componentStack });
  }
  render() {
    if (this.state.err) {
      return React.createElement('div', {
        style: { padding: 32, fontFamily: 'monospace', color: '#ef4444', background: '#0f172a', minHeight: '100vh' }
      },
        React.createElement('h2', null, '⚠ Runtime Error'),
        React.createElement('pre', { style: { whiteSpace: 'pre-wrap', marginTop: 12, fontSize: 13, color: '#fbbf24' } }, this.state.err.message),
        React.createElement('pre', { style: { whiteSpace: 'pre-wrap', marginTop: 8, fontSize: 12, color: '#94a3b8' } }, this.state.err.stack)
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
  <DevErrBoundary>
    <App />
  </DevErrBoundary>
  </StrictMode>
);
