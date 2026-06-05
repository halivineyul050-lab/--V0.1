import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  Bell,
  Bot,
  Cpu,
  Gauge,
  MemoryStick,
  Network,
  Pause,
  Play,
  RadioTower,
  RefreshCw,
  Search,
  ShieldCheck,
  Siren,
} from "lucide-react";
import DesktopPetMode from "@/pet/DesktopPetMode";
import { PetImageMascot, useRandomFoxExpression } from "@/pet/FoxPet";
import type { Severity, Snapshot, SortKey, StatusMeta, ProcessItem } from "@/pet/types";

const severityMeta: Record<Severity, StatusMeta> = {
  calm: {
    label: "安静巡航",
    line: "全部进程稳定",
    detail: "没有发现需要立刻处理的后台波动",
    icon: ShieldCheck,
  },
  notice: {
    label: "有新动静",
    line: "进程发生变化",
    detail: "有新进程或退出事件，正在继续观察",
    icon: Bell,
  },
  warning: {
    label: "需要看看",
    line: "发现资源压力",
    detail: "CPU 或内存占用进入关注阈值",
    icon: Activity,
  },
  critical: {
    label: "立刻关注",
    line: "出现高风险占用",
    detail: "有进程资源占用明显异常",
    icon: Siren,
  },
};

function formatTime(value: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" });
}

function formatSnapshotTime(value?: string) {
  if (!value) return "--:--:--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--:--";
  return date.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function getProcessPath(process: ProcessItem) {
  return process.path || process.commandLine || "No path";
}

export default function Home() {
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("cpu");
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isPetMode = useMemo(() => new URLSearchParams(window.location.search).has("pet"), []);

  const fetchSnapshot = useCallback(async () => {
    try {
      setError(null);
      const response = await fetch("/api/processes");
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = (await response.json()) as Snapshot;
      setSnapshot(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSnapshot();
  }, [fetchSnapshot]);

  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(() => {
      void fetchSnapshot();
    }, 3500);
    return () => window.clearInterval(timer);
  }, [fetchSnapshot, paused]);

  useEffect(() => {
    document.documentElement.classList.toggle("pet-window-root", isPetMode);
    document.body.classList.toggle("pet-window", isPetMode);
    return () => {
      document.documentElement.classList.remove("pet-window-root");
      document.body.classList.remove("pet-window");
    };
  }, [isPetMode]);

  const severity = snapshot?.summary.severity ?? "calm";
  const status = severityMeta[severity];
  const StatusIcon = status.icon;
  const dashboardExpression = useRandomFoxExpression(severity);

  const filteredProcesses = useMemo(() => {
    const source = snapshot?.processes ?? [];
    const keyword = query.trim().toLowerCase();
    const filtered = keyword
      ? source.filter((process) => {
          const haystack = `${process.name} ${process.pid} ${process.ppid} ${process.path} ${process.commandLine} ${process.ports.join(" ")}`.toLowerCase();
          return haystack.includes(keyword);
        })
      : source;

    return [...filtered]
      .sort((a, b) => {
        if (sortKey === "cpu") return b.cpu - a.cpu || b.memoryMb - a.memoryMb;
        if (sortKey === "memory") return b.memoryMb - a.memoryMb || b.cpu - a.cpu;
        if (sortKey === "name") return a.name.localeCompare(b.name);
        if (sortKey === "ports") return b.ports.length - a.ports.length || b.cpu - a.cpu;
        return a.pid - b.pid;
      })
      .slice(0, 180);
  }, [query, snapshot?.processes, sortKey]);

  const topProcesses = useMemo(() => (snapshot?.processes ?? []).slice(0, 6), [snapshot?.processes]);

  const metricItems = [
    {
      label: "全部进程",
      value: snapshot?.summary.total ?? 0,
      sub: `${snapshot?.logicalProcessors ?? 0} 核心`,
      icon: Activity,
      tone: "teal",
    },
    {
      label: "CPU 合计",
      value: `${snapshot?.summary.totalCpu ?? 0}%`,
      sub: `${snapshot?.summary.highCpu ?? 0} 个高占用`,
      icon: Cpu,
      tone: "amber",
    },
    {
      label: "内存合计",
      value: `${Math.round((snapshot?.summary.totalMemoryMb ?? 0) / 1024)} GB`,
      sub: `${snapshot?.summary.highMemory ?? 0} 个高占用`,
      icon: MemoryStick,
      tone: "violet",
    },
    {
      label: "监听进程",
      value: snapshot?.summary.listening ?? 0,
      sub: "开放本机端口",
      icon: Network,
      tone: "green",
    },
  ];

  if (isPetMode) {
    return (
      <DesktopPetMode
        error={error}
        fetchSnapshot={fetchSnapshot}
        loading={loading}
        severity={severity}
        snapshot={snapshot}
        status={status}
      />
    );
  }

  return (
    <div className="sentinel-app">
      <header className="sentinel-topbar">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true">
            <Bot size={22} />
          </div>
          <div>
            <h1>桌宠进程哨兵</h1>
            <p>全量后台进程监督</p>
          </div>
        </div>

        <div className={`status-chip status-chip--${severity}`}>
          <StatusIcon size={16} />
          <span>{status.label}</span>
        </div>
      </header>

      <main className="sentinel-layout">
        <section className={`pet-console pet-console--${severity}`} aria-label="桌宠状态">
          <div className="pet-stage pet-stage--fox">
            <PetImageMascot expression={dashboardExpression} severity={severity} />
          </div>

          <div className="pet-readout">
            <div className="readout-label">状态</div>
            <h2>{status.line}</h2>
            <p>{status.detail}</p>
          </div>

          <div className="pet-stats">
            <div>
              <span>新增</span>
              <strong>{snapshot?.summary.newCount ?? 0}</strong>
            </div>
            <div>
              <span>退出</span>
              <strong>{snapshot?.summary.exitedCount ?? 0}</strong>
            </div>
            <div>
              <span>刷新</span>
              <strong>{formatSnapshotTime(snapshot?.timestamp)}</strong>
            </div>
          </div>
        </section>

        <section className="overview-console" aria-label="进程概览">
          <div className="metric-grid">
            {metricItems.map((item) => {
              const Icon = item.icon;
              return (
                <div className={`metric-tile metric-tile--${item.tone}`} key={item.label}>
                  <Icon size={20} />
                  <div>
                    <span>{item.label}</span>
                    <strong>{item.value}</strong>
                    <small>{item.sub}</small>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="watch-grid">
            <div className="watch-panel">
              <div className="section-title">
                <Siren size={17} />
                <h2>异常队列</h2>
              </div>
              <div className="alert-list">
                {loading ? (
                  <div className="empty-row">正在扫描全量进程</div>
                ) : error ? (
                  <div className="empty-row empty-row--error">{error}</div>
                ) : snapshot?.alerts.length ? (
                  snapshot.alerts.slice(0, 8).map((alert) => (
                    <div className={`alert-row alert-row--${alert.severity}`} key={`${alert.type}-${alert.pid}-${alert.title}`}>
                      <span className="alert-dot" />
                      <div>
                        <strong>{alert.title}</strong>
                        <small>PID {alert.pid} / {alert.detail}</small>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="empty-row">暂无异常</div>
                )}
              </div>
            </div>

            <div className="watch-panel">
              <div className="section-title">
                <Gauge size={17} />
                <h2>高占用排行</h2>
              </div>
              <div className="rank-list">
                {topProcesses.map((process) => (
                  <div className="rank-row" key={process.pid}>
                    <span>{process.name}</span>
                    <div>
                      <strong>{process.cpu}%</strong>
                      <small>{process.memoryMb} MB</small>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="watch-panel watch-panel--wide">
              <div className="section-title">
                <RadioTower size={17} />
                <h2>重复进程组</h2>
              </div>
              <div className="group-list">
                {snapshot?.summary.repeatedGroups.length ? (
                  snapshot.summary.repeatedGroups.map((group) => (
                    <span className="group-pill" key={group.name}>
                      {group.name}
                      <strong>{group.count}</strong>
                    </span>
                  ))
                ) : (
                  <div className="empty-row">暂无密集同名进程</div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="process-console" aria-label="全量进程列表">
          <div className="process-toolbar">
            <div className="section-title">
              <Activity size={17} />
              <h2>全部进程</h2>
              <span className="count-badge">{filteredProcesses.length}</span>
            </div>

            <div className="tool-cluster">
              <label className="search-box">
                <Search size={16} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="搜索名称、PID、路径、端口"
                />
              </label>

              <select value={sortKey} onChange={(event) => setSortKey(event.target.value as SortKey)} aria-label="排序">
                <option value="cpu">CPU</option>
                <option value="memory">内存</option>
                <option value="ports">端口</option>
                <option value="name">名称</option>
                <option value="pid">PID</option>
              </select>

              <button type="button" className="icon-button" onClick={() => setPaused((value) => !value)} title={paused ? "继续刷新" : "暂停刷新"}>
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>

              <button type="button" className="icon-button" onClick={() => void fetchSnapshot()} title="立即刷新">
                <RefreshCw size={16} />
              </button>
            </div>
          </div>

          <div className="process-table-shell">
            <table className="process-table">
              <thead>
                <tr>
                  <th>进程</th>
                  <th>PID</th>
                  <th>CPU</th>
                  <th>内存</th>
                  <th>端口</th>
                  <th>启动</th>
                  <th>路径</th>
                </tr>
              </thead>
              <tbody>
                {filteredProcesses.map((process) => (
                  <tr key={process.pid}>
                    <td>
                      <div className="process-name">
                        <span className={process.cpu >= 20 || process.memoryMb >= 700 ? "process-signal process-signal--hot" : "process-signal"} />
                        <strong>{process.name}</strong>
                      </div>
                    </td>
                    <td>{process.pid}</td>
                    <td>{process.cpu}%</td>
                    <td>{process.memoryMb} MB</td>
                    <td>{process.ports.length ? process.ports.slice(0, 4).join(", ") : "-"}</td>
                    <td>{formatTime(process.createdAt)}</td>
                    <td>
                      <span className="path-cell" title={getProcessPath(process)}>
                        {getProcessPath(process)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
