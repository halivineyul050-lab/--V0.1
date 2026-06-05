import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { fileURLToPath } from "url";
import { promisify } from "util";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const execFileAsync = promisify(execFile);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: "50mb" }));

type RawProcess = {
  pid?: number;
  ppid?: number;
  name?: string;
  path?: string | null;
  commandLine?: string | null;
  createdAt?: string | null;
  workingSet?: number | null;
  kernelTime?: number | null;
  userTime?: number | null;
};

type RawPort = {
  LocalAddress?: string;
  LocalPort?: number;
  OwningProcess?: number;
};

type RawSnapshot = {
  timestamp?: string;
  logicalProcessors?: number;
  processes?: RawProcess[] | RawProcess;
  ports?: RawPort[] | RawPort;
};

type PreviousProcess = {
  name: string;
  cpuTime: number;
};

let previousProcesses: Map<number, PreviousProcess> | null = null;
let previousSnapshotMs = 0;

const processSnapshotScript = `
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$ErrorActionPreference = "SilentlyContinue"
$ports = @()
try {
  $ports = Get-NetTCPConnection -State Listen | Select-Object LocalAddress,LocalPort,OwningProcess
} catch {}

$processes = Get-CimInstance Win32_Process | ForEach-Object {
  $createdAt = $null
  if ($_.CreationDate) {
    try { $createdAt = $_.CreationDate.ToUniversalTime().ToString("o") } catch { $createdAt = [string]$_.CreationDate }
  }
  [pscustomobject]@{
    pid = [int]$_.ProcessId
    ppid = [int]$_.ParentProcessId
    name = [string]$_.Name
    path = [string]$_.ExecutablePath
    commandLine = [string]$_.CommandLine
    createdAt = $createdAt
    workingSet = [double]$_.WorkingSetSize
    kernelTime = [double]$_.KernelModeTime
    userTime = [double]$_.UserModeTime
  }
}

[pscustomobject]@{
  timestamp = (Get-Date).ToUniversalTime().ToString("o")
  logicalProcessors = [int]$env:NUMBER_OF_PROCESSORS
  processes = @($processes)
  ports = @($ports)
} | ConvertTo-Json -Depth 5 -Compress
`;

function asArray<T>(value: T[] | T | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

function round(value: number, digits = 1) {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function truncate(value: string | null | undefined, length: number) {
  if (!value) return "";
  return value.length > length ? `${value.slice(0, length - 1)}...` : value;
}

async function readProcessSnapshot() {
  const { stdout } = await execFileAsync(
    "powershell.exe",
    ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", processSnapshotScript],
    { maxBuffer: 24 * 1024 * 1024, windowsHide: true },
  );

  const parsed = JSON.parse(stdout) as RawSnapshot;
  const snapshotMs = parsed.timestamp ? Date.parse(parsed.timestamp) : Date.now();
  const logicalProcessors = Math.max(1, Number(parsed.logicalProcessors) || 1);
  const portsByPid = new Map<number, number[]>();

  for (const port of asArray(parsed.ports)) {
    const pid = Number(port.OwningProcess);
    const localPort = Number(port.LocalPort);
    if (!Number.isFinite(pid) || !Number.isFinite(localPort)) continue;
    const ports = portsByPid.get(pid) ?? [];
    ports.push(localPort);
    portsByPid.set(pid, ports);
  }

  const elapsedSeconds =
    previousSnapshotMs > 0 ? Math.max(0.25, (snapshotMs - previousSnapshotMs) / 1000) : 0;
  const currentMap = new Map<number, PreviousProcess>();
  const previousMap = previousProcesses;

  const processes = asArray(parsed.processes)
    .map((item) => {
      const pid = Number(item.pid);
      const name = item.name || "unknown";
      const cpuTime = Number(item.kernelTime || 0) + Number(item.userTime || 0);
      const previous = previousMap?.get(pid);
      let cpu = 0;

      if (previous && previous.cpuTime <= cpuTime && elapsedSeconds > 0) {
        const cpuSeconds = (cpuTime - previous.cpuTime) / 10_000_000;
        cpu = Math.max(0, Math.min(999, (cpuSeconds / elapsedSeconds / logicalProcessors) * 100));
      }

      if (pid === 0 || name.toLowerCase() === "system idle process") {
        cpu = 0;
      }

      currentMap.set(pid, { name, cpuTime });

      return {
        pid,
        ppid: Number(item.ppid) || 0,
        name,
        path: truncate(item.path, 240),
        commandLine: truncate(item.commandLine, 420),
        createdAt: item.createdAt || null,
        memoryMb: round(Number(item.workingSet || 0) / 1024 / 1024, 1),
        cpu: round(cpu, 1),
        ports: [...new Set(portsByPid.get(pid) ?? [])].sort((a, b) => a - b),
      };
    })
    .filter((item) => Number.isFinite(item.pid) && item.pid >= 0)
    .sort((a, b) => b.cpu - a.cpu || b.memoryMb - a.memoryMb);

  const newProcesses = previousMap
    ? processes
        .filter((process) => !previousMap.has(process.pid))
        .slice(0, 20)
        .map((process) => ({ pid: process.pid, name: process.name, path: process.path }))
    : [];

  const currentPids = new Set(processes.map((process) => process.pid));
  const exitedProcesses = previousMap
    ? [...previousMap.entries()]
        .filter(([pid]) => !currentPids.has(pid))
        .slice(0, 20)
        .map(([pid, process]) => ({ pid, name: process.name }))
    : [];

  const nameCounts = new Map<string, number>();
  for (const process of processes) {
    nameCounts.set(process.name, (nameCounts.get(process.name) ?? 0) + 1);
  }

  const repeatedGroups = [...nameCounts.entries()]
    .filter(([, count]) => count >= 8)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, count]) => ({ name, count }));

  const highCpu = processes.filter((process) => process.cpu >= 20).slice(0, 8);
  const highMemory = processes.filter((process) => process.memoryMb >= 700).slice(0, 8);
  const listening = processes.filter((process) => process.ports.length > 0).length;
  const totalCpu = round(processes.reduce((sum, process) => sum + process.cpu, 0), 1);
  const totalMemoryMb = round(processes.reduce((sum, process) => sum + process.memoryMb, 0), 1);

  const alerts = [
    ...highCpu.slice(0, 4).map((process) => ({
      type: "cpu",
      severity: process.cpu >= 60 ? "critical" : "warning",
      title: `${process.name} CPU ${process.cpu}%`,
      pid: process.pid,
      detail: process.path || "No executable path",
    })),
    ...highMemory.slice(0, 4).map((process) => ({
      type: "memory",
      severity: process.memoryMb >= 1800 ? "critical" : "warning",
      title: `${process.name} ${process.memoryMb} MB`,
      pid: process.pid,
      detail: process.path || "No executable path",
    })),
    ...newProcesses.slice(0, 6).map((process) => ({
      type: "new",
      severity: "notice",
      title: `New process: ${process.name}`,
      pid: process.pid,
      detail: process.path || "No executable path",
    })),
  ];

  const severity = alerts.some((alert) => alert.severity === "critical")
    ? "critical"
    : alerts.some((alert) => alert.severity === "warning")
      ? "warning"
      : newProcesses.length > 0 || exitedProcesses.length > 0
        ? "notice"
        : "calm";

  previousProcesses = currentMap;
  previousSnapshotMs = snapshotMs;

  return {
    timestamp: parsed.timestamp || new Date().toISOString(),
    logicalProcessors,
    summary: {
      total: processes.length,
      totalCpu,
      totalMemoryMb,
      listening,
      highCpu: highCpu.length,
      highMemory: highMemory.length,
      newCount: newProcesses.length,
      exitedCount: exitedProcesses.length,
      repeatedGroups,
      severity,
    },
    alerts,
    events: {
      newProcesses,
      exitedProcesses,
    },
    processes,
  };
}

if (process.env.NODE_ENV !== "production") {
  const devLogPath = path.resolve(process.cwd(), "http_debug.jsonl");
  try {
    fs.writeFileSync(devLogPath, "");
  } catch {}

  app.use("/api", (req, res, next) => {
    const start = Date.now();
    const reqBody = req.body;
    let resBody: unknown;
    const origJson = res.json.bind(res);
    const origSend = res.send.bind(res);

    res.json = (body) => {
      resBody = body;
      return origJson(body);
    };
    res.send = (body) => {
      resBody = body;
      return origSend(body);
    };
    res.on("finish", () => {
      try {
        const entry = {
          ts: new Date().toISOString(),
          method: req.method,
          url: req.originalUrl,
          status: res.statusCode,
          reqBody: reqBody ? JSON.stringify(reqBody).slice(0, 2048) : undefined,
          resBody: resBody
            ? typeof resBody === "string"
              ? resBody.slice(0, 2048)
              : JSON.stringify(resBody).slice(0, 2048)
            : undefined,
          duration: Date.now() - start,
        };
        fs.appendFileSync(devLogPath, `${JSON.stringify(entry)}\n`);
        const lines = fs.readFileSync(devLogPath, "utf-8").split("\n").filter(Boolean);
        if (lines.length > 50) {
          fs.writeFileSync(devLogPath, `${lines.slice(-50).join("\n")}\n`);
        }
      } catch {}
    });
    next();
  });
}

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.get("/api/processes", async (_req, res) => {
  try {
    const snapshot = await readProcessSnapshot();
    res.json(snapshot);
  } catch (error) {
    res.status(500).json({
      error: "process_snapshot_failed",
      message: error instanceof Error ? error.message : String(error),
    });
  }
});

if (process.env.NODE_ENV !== "production") {
  const feLogPath = path.resolve(process.cwd(), "frontend_runtime_errors.log");
  try {
    fs.writeFileSync(feLogPath, "");
  } catch {}

  app.post("/api/__frontend_errors", (req, res) => {
    try {
      const line = `${JSON.stringify(req.body)}\n`;
      fs.appendFileSync(feLogPath, line);
      const lines = fs.readFileSync(feLogPath, "utf-8").split("\n").filter(Boolean);
      if (lines.length > 30) {
        fs.writeFileSync(feLogPath, `${lines.slice(-30).join("\n")}\n`);
      }
    } catch {}
    res.json({ ok: true });
  });
}

if (process.env.NODE_ENV === "production") {
  const distPath = path.resolve(__dirname, "../../dist");
  app.use(express.static(distPath));

  app.get("*", (_req, res) => {
    res.sendFile(path.join(distPath, "index.html"));
  });
}

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
