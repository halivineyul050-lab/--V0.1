import { useEffect, useState } from "react";
import type { FoxExpression, PetMotionState, Severity } from "./types";

const expressionPools: Record<Severity, FoxExpression[]> = {
  calm: ["happy", "curious", "sleepy", "proud", "shy"],
  notice: ["curious", "happy", "focused", "proud", "smug"],
  warning: ["focused", "worried", "curious", "alert", "upset"],
  critical: ["alert", "worried", "focused", "angry"],
};

export const expressionLabels: Record<FoxExpression, string> = {
  happy: "开心",
  curious: "好奇",
  sleepy: "犯困",
  proud: "得意",
  worried: "担心",
  alert: "警觉",
  focused: "专注",
  dragged: "被拎起",
  fall: "摔倒",
  recover: "爬起来",
  upset: "委屈",
  angry: "生气",
  smug: "小得意",
  shy: "害羞",
};

export function pickExpression(severity: Severity) {
  const pool = expressionPools[severity];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function expressionFromMotion(state: PetMotionState, fallback: FoxExpression): FoxExpression {
  if (state === "walk") return "curious";
  if (state === "run") return "happy";
  if (state === "wave") return "happy";
  if (state === "flip") return "smug";
  if (state === "dragged") return "dragged";
  if (state === "fall") return "fall";
  if (state === "recover") return "recover";
  if (state === "angry") return "angry";
  if (state === "upset") return "upset";
  if (state === "smug") return "smug";
  if (state === "sleepy") return "sleepy";
  if (state === "alert") return "alert";
  if (state === "happy") return "happy";
  if (state === "curious") return "curious";
  return fallback;
}

export function useRandomFoxExpression(severity: Severity) {
  const [expression, setExpression] = useState<FoxExpression>(() => pickExpression(severity));

  useEffect(() => {
    setExpression(pickExpression(severity));
    let timer = 0;

    const schedule = () => {
      const delay = 2600 + Math.random() * 4200;
      timer = window.setTimeout(() => {
        setExpression(pickExpression(severity));
        schedule();
      }, delay);
    };

    schedule();
    return () => window.clearTimeout(timer);
  }, [severity]);

  return expression;
}

export function PetImageMascot({ expression, severity }: { expression: FoxExpression; severity: Severity }) {
  const [blinking, setBlinking] = useState(false);
  const canBlink = expression !== "fall" && expression !== "recover" && expression !== "dragged";

  useEffect(() => {
    const preload = new Image();
    preload.src = "/assets/pet-fox-blink.png";
  }, []);

  useEffect(() => {
    if (!canBlink) {
      setBlinking(false);
      return;
    }

    let blinkTimer = 0;
    let reopenTimer = 0;

    const schedule = () => {
      const delay = expression === "sleepy" ? 900 + Math.random() * 1700 : 900 + Math.random() * 3800;
      blinkTimer = window.setTimeout(() => {
        setBlinking(true);
        const hold = expression === "sleepy" ? 360 : 120;
        reopenTimer = window.setTimeout(() => {
          setBlinking(false);
          schedule();
        }, hold);
      }, delay);
    };

    schedule();

    return () => {
      window.clearTimeout(blinkTimer);
      window.clearTimeout(reopenTimer);
    };
  }, [canBlink, expression]);

  return (
    <img
      className={`pet-image-mascot pet-image-mascot--${expression} pet-image-mascot--${severity}`}
      src={blinking ? "/assets/pet-fox-blink.png" : "/assets/pet-fox-cutout.png"}
      alt="Q版小狐狸桌宠"
      draggable={false}
    />
  );
}
