import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, PointerEvent } from "react";
import { Activity, Maximize2, Minimize2, RefreshCw } from "lucide-react";
import { expressionFromMotion, expressionLabels, PetImageMascot, useRandomFoxExpression } from "./FoxPet";
import type { FoxExpression, PetBounds, PetMotionState, Severity, Snapshot, StatusMeta } from "./types";

type DesktopPetModeProps = {
  error: string | null;
  fetchSnapshot: () => Promise<void>;
  loading: boolean;
  severity: Severity;
  snapshot: Snapshot | null;
  status: StatusMeta;
};

type DragMemory = {
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startScreenX: number;
  startScreenY: number;
  startAt: number;
  lastScreenX: number;
  lastScreenY: number;
  lastAt: number;
  lastVelocity: number;
  bounds?: PetBounds;
  dragging: boolean;
};

const DRAG_THRESHOLD = 6;

type LifeCue = "none" | "look" | "bounce" | "yawn" | "nod" | "listen" | "dance" | "think";

const lifeCuePool: LifeCue[] = ["look", "bounce", "yawn", "nod", "listen", "dance", "think"];

const lifeLines: Record<Severity, string[]> = {
  calm: ["我在盯着后台", "今天还算安静", "我自己巡一圈", "刚才好像有点动静", "别担心，我醒着呢"],
  notice: ["咦，有新进程", "我听到后台响了一下", "先别急，我看看", "有东西刚刚路过"],
  warning: ["这里有点热", "我盯紧这个占用", "CPU 好像在跑步", "我先记住它"],
  critical: ["这个要看一下", "我有点紧张了", "这里不太对劲", "先别放它跑"],
};

function randomItem<T>(items: T[]) {
  return items[Math.floor(Math.random() * items.length)];
}

function isBusyMotion(state: PetMotionState) {
  return state === "walk" || state === "run" || state === "dragged" || state === "fall" || state === "recover" || state === "flip" || state === "wave";
}

function clampPreviewPosition(x: number, y: number) {
  const maxX = Math.max(4, window.innerWidth - 214);
  const maxY = Math.max(4, window.innerHeight - 222);
  return {
    x: Math.max(4, Math.min(maxX, x)),
    y: Math.max(4, Math.min(maxY, y)),
  };
}

function makePreviewTarget() {
  return clampPreviewPosition(
    8 + Math.random() * Math.max(0, window.innerWidth - 230),
    8 + Math.random() * Math.max(0, window.innerHeight - 240),
  );
}

export default function DesktopPetMode({
  error,
  fetchSnapshot,
  loading,
  severity,
  snapshot,
  status,
}: DesktopPetModeProps) {
  const [expanded, setExpanded] = useState(false);
  const [previewOffset, setPreviewOffset] = useState({ x: 8, y: 4 });
  const [motionState, setMotionState] = useState<PetMotionState>("idle");
  const [direction, setDirection] = useState(1);
  const [manualExpression, setManualExpression] = useState<FoxExpression | null>(null);
  const [lifeCue, setLifeCue] = useState<LifeCue>("none");
  const [lifeLine, setLifeLine] = useState<string | null>(null);
  const baseExpression = useRandomFoxExpression(severity);
  const dragRef = useRef<DragMemory | null>(null);
  const clickTimerRef = useRef(0);
  const suppressClickRef = useRef(false);
  const expressionTimerRef = useRef(0);
  const previewTimerRef = useRef(0);
  const lifeTimerRef = useRef(0);
  const lifeClearTimerRef = useRef(0);

  const expression = manualExpression ?? expressionFromMotion(motionState, baseExpression);
  const StatusIcon = status.icon;
  const topProcesses = useMemo(() => (snapshot?.processes ?? []).slice(0, 5), [snapshot?.processes]);

  useEffect(() => {
    const offExpanded = window.desktopPet?.onExpanded?.((nextExpanded) => {
      setExpanded(nextExpanded);
    });
    const offMotion = window.desktopPet?.onMotion?.((motion) => {
      setMotionState(motion.state);
      if (typeof motion.direction === "number") setDirection(motion.direction < 0 ? -1 : 1);
      setManualExpression(null);
    });

    return () => {
      offExpanded?.();
      offMotion?.();
    };
  }, []);

  useEffect(() => {
    if (window.desktopPet || expanded) return;
    previewTimerRef.current = window.setInterval(() => {
      const roll = Math.random();
      const nextState: PetMotionState = roll < 0.12 ? "flip" : roll < 0.36 ? "wave" : roll < 0.58 ? "run" : "walk";
      setMotionState((current) => (current === "fall" || current === "recover" ? current : nextState));
      if (nextState === "walk" || nextState === "run") {
        setPreviewOffset((current) => {
          const target = makePreviewTarget();
          setDirection(target.x < current.x ? -1 : 1);
          return target;
        });
      }
      window.setTimeout(() => {
        setMotionState(Math.random() < 0.22 ? "curious" : "idle");
      }, nextState === "flip" ? 1500 : nextState === "wave" ? 1300 : 1800);
    }, 5200 + Math.random() * 3200);

    return () => window.clearInterval(previewTimerRef.current);
  }, [expanded]);

  useEffect(() => {
    return () => {
      window.clearTimeout(clickTimerRef.current);
      window.clearTimeout(expressionTimerRef.current);
      window.clearInterval(previewTimerRef.current);
      window.clearTimeout(lifeTimerRef.current);
      window.clearTimeout(lifeClearTimerRef.current);
    };
  }, []);

  useEffect(() => {
    window.clearTimeout(lifeTimerRef.current);
    window.clearTimeout(lifeClearTimerRef.current);

    if (expanded || isBusyMotion(motionState)) {
      setLifeCue("none");
      setLifeLine(null);
      return;
    }

    const schedule = () => {
      const delay = 2200 + Math.random() * 5200;
      lifeTimerRef.current = window.setTimeout(() => {
        if (expanded || isBusyMotion(motionState) || dragRef.current?.dragging) {
          schedule();
          return;
        }

        const cue = randomItem(lifeCuePool);
        setLifeCue(cue);
        setLifeLine(randomItem(lifeLines[severity]));

        const duration = cue === "yawn" ? 2300 : cue === "dance" ? 1800 : 1350 + Math.random() * 650;
        lifeClearTimerRef.current = window.setTimeout(() => {
          setLifeCue("none");
          setLifeLine(null);
          schedule();
        }, duration);
      }, delay);
    };

    schedule();

    return () => {
      window.clearTimeout(lifeTimerRef.current);
      window.clearTimeout(lifeClearTimerRef.current);
    };
  }, [expanded, motionState, severity]);

  const flashExpression = (next: FoxExpression, duration = 1200) => {
    window.clearTimeout(expressionTimerRef.current);
    setManualExpression(next);
    expressionTimerRef.current = window.setTimeout(() => setManualExpression(null), duration);
  };

  const flashLine = (line: string, duration = 1200) => {
    setLifeLine(line);
    window.clearTimeout(lifeClearTimerRef.current);
    lifeClearTimerRef.current = window.setTimeout(() => setLifeLine(null), duration);
  };

  const setExpandedEverywhere = async (nextExpanded: boolean) => {
    if (window.desktopPet) {
      const confirmed = await window.desktopPet.setExpanded(nextExpanded);
      setExpanded(confirmed);
      return;
    }
    setExpanded(nextExpanded);
  };

  const toggleExpanded = async () => {
    if (window.desktopPet) {
      const nextExpanded = await window.desktopPet.toggleExpanded();
      setExpanded(nextExpanded);
      return;
    }
    setExpanded((value) => !value);
  };

  const handlePointerDown = async (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    window.clearTimeout(clickTimerRef.current);
    suppressClickRef.current = false;
    const bounds = await window.desktopPet?.getBounds();
    dragRef.current = {
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startScreenX: event.screenX,
      startScreenY: event.screenY,
      startAt: performance.now(),
      lastScreenX: event.screenX,
      lastScreenY: event.screenY,
      lastAt: performance.now(),
      lastVelocity: 0,
      bounds,
      dragging: false,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;

    const dx = event.clientX - drag.startClientX;
    const dy = event.clientY - drag.startClientY;
    if (!drag.dragging && Math.hypot(dx, dy) >= DRAG_THRESHOLD) {
      drag.dragging = true;
      suppressClickRef.current = true;
      setLifeCue("none");
      setMotionState("dragged");
      flashExpression("dragged", 900);
      flashLine("哎，轻一点", 1100);
      void window.desktopPet?.suspendAuto(6000);
    }

    if (!drag.dragging) return;
    setDirection(dx < 0 ? -1 : 1);
    const nextX = (drag.bounds?.x ?? previewOffset.x) + event.screenX - drag.startScreenX;
    const nextY = (drag.bounds?.y ?? previewOffset.y) + event.screenY - drag.startScreenY;

    if (window.desktopPet && drag.bounds) {
      void window.desktopPet.setBounds({
        x: Math.round(nextX),
        y: Math.round(nextY),
        width: drag.bounds.width,
        height: drag.bounds.height,
      });
    } else {
      setPreviewOffset(clampPreviewPosition(nextX, nextY));
    }

    const now = performance.now();
    const frameTime = Math.max(16, now - drag.lastAt);
    drag.lastVelocity = Math.hypot(event.screenX - drag.lastScreenX, event.screenY - drag.lastScreenY) / frameTime;
    drag.lastScreenX = event.screenX;
    drag.lastScreenY = event.screenY;
    drag.lastAt = now;
  };

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    event.currentTarget.releasePointerCapture(event.pointerId);
    dragRef.current = null;

    if (!drag.dragging) return;
    const now = performance.now();
    const releaseDt = Math.max(16, now - drag.lastAt);
    const totalDt = Math.max(24, now - drag.startAt);
    const releaseSpeed = Math.hypot(event.screenX - drag.lastScreenX, event.screenY - drag.lastScreenY) / releaseDt;
    const averageSpeed = Math.hypot(event.screenX - drag.startScreenX, event.screenY - drag.startScreenY) / totalDt;
    const speed = Math.max(drag.lastVelocity, releaseSpeed, averageSpeed);
    setMotionState("recover");
    flashExpression("recover", 900);

    window.setTimeout(() => {
      setMotionState("idle");
      flashExpression(speed > 0.9 ? "upset" : "happy", 1100);
    }, 850);

    if (speed > 1.15) {
      void window.desktopPet?.triggerFall("throw");
    } else {
      void window.desktopPet?.resumeAutoAfter(2600 + Math.random() * 2400);
    }
  };

  const handlePetClick = () => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    if (motionState !== "fall" && motionState !== "recover") {
      setLifeCue("none");
      setMotionState("wave");
      flashExpression("happy", 900);
      flashLine("收到，我看看", 900);
    }
    window.clearTimeout(clickTimerRef.current);
    clickTimerRef.current = window.setTimeout(() => {
      void toggleExpanded();
    }, 260);
  };

  const handlePetDoubleClick = () => {
    window.clearTimeout(clickTimerRef.current);
    suppressClickRef.current = false;
    void setExpandedEverywhere(true);
  };

  const handleMouseEnter = () => {
    if (motionState === "fall" || motionState === "recover") return;
    void window.desktopPet?.suspendAuto(4000);
    setLifeCue("none");
    setMotionState("wave");
    flashExpression("happy", 1000);
    flashLine("你来啦", 1000);
  };

  const handleMouseLeave = () => {
    if (dragRef.current?.dragging) return;
    void window.desktopPet?.resumeAutoAfter(2600);
    setMotionState("idle");
  };

  const handleContextMenu = (event: React.MouseEvent) => {
    event.preventDefault();
    void window.desktopPet?.showContextMenu();
  };

  const movementStyle =
    !window.desktopPet && !expanded
      ? ({
          "--pet-x": `${previewOffset.x}px`,
          "--pet-y": `${previewOffset.y}px`,
        } as CSSProperties)
      : undefined;

  return (
    <div
      className={[
        "desktop-pet-shell",
        `desktop-pet-shell--${severity}`,
        `desktop-pet-shell--${expression}`,
        `pet-motion--${motionState}`,
        `life-cue--${lifeCue}`,
        direction < 0 ? "pet-facing-left" : "pet-facing-right",
        expanded ? "is-expanded" : "",
      ].join(" ")}
      style={movementStyle}
      onContextMenu={handleContextMenu}
    >
      <button
        className="desktop-pet-fox-button"
        type="button"
        onClick={handlePetClick}
        onDoubleClick={handlePetDoubleClick}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onPointerDown={(event) => void handlePointerDown(event)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        title={expanded ? "单击收起，拖动移动" : "单击展开，拖动移动"}
      >
        <span className="pet-visual">
          <PetImageMascot expression={expression} severity={severity} />
          <span className="pet-wave-lines" aria-hidden="true" />
          <span className="pet-flip-stars" aria-hidden="true" />
          <span className="pet-emote" aria-hidden="true" />
        </span>
        <span className="fox-count-pill">{snapshot?.summary.total ?? "--"} 个进程</span>
        <span className="fox-speech">{lifeLine ?? `${expressionLabels[expression]} / ${status.label}`}</span>
      </button>

      {expanded ? (
        <section className="pet-dock-panel">
          <div className="pet-dock-header">
            <div>
              <span>桌宠进程哨兵</span>
              <strong>{status.line}</strong>
            </div>
            <div className="pet-window-actions">
              <button type="button" onClick={() => void fetchSnapshot()} title="刷新">
                <RefreshCw size={15} />
              </button>
              <button type="button" onClick={() => void toggleExpanded()} title="收起">
                <Minimize2 size={15} />
              </button>
            </div>
          </div>

          <div className={`pet-dock-status pet-dock-status--${severity}`}>
            <StatusIcon size={20} />
            <div>
              <strong>{status.label}</strong>
              <span>{error ? error : loading ? "正在扫描后台进程" : status.detail}</span>
            </div>
          </div>

          <div className="pet-dock-metrics">
            <div>
              <span>全部</span>
              <strong>{snapshot?.summary.total ?? 0}</strong>
            </div>
            <div>
              <span>CPU</span>
              <strong>{snapshot?.summary.totalCpu ?? 0}%</strong>
            </div>
            <div>
              <span>内存</span>
              <strong>{Math.round((snapshot?.summary.totalMemoryMb ?? 0) / 1024)} GB</strong>
            </div>
            <div>
              <span>端口</span>
              <strong>{snapshot?.summary.listening ?? 0}</strong>
            </div>
          </div>

          <div className="pet-dock-list">
            <div className="pet-dock-title">
              <Activity size={15} />
              <span>当前排行</span>
              <small>{expressionLabels[expression]}</small>
            </div>
            {topProcesses.map((process) => (
              <div className="pet-process-row" key={process.pid}>
                <span>{process.name}</span>
                <strong>{process.cpu}%</strong>
                <small>{process.memoryMb} MB</small>
              </div>
            ))}
          </div>

          <button className="open-full-board" type="button" onClick={() => void setExpandedEverywhere(true)} title="保持展开">
            <Maximize2 size={15} />
            <span>进程面板</span>
          </button>
        </section>
      ) : null}
    </div>
  );
}
