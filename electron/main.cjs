const { app, BrowserWindow, Menu, dialog, ipcMain, screen } = require("electron");
const path = require("path");

const PET_URL = process.env.PET_URL || "http://localhost:5173/?pet=1";
const TITLE = "\u684c\u5ba0\u8fdb\u7a0b\u54e8\u5175";
const COLLAPSED = { width: 220, height: 232 };
const EXPANDED = { width: 760, height: 560 };

let petWindow;
let expanded = false;
let autoPaused = false;
let pinned = false;
let userCooldownUntil = 0;
let wanderTimeout;
let wanderInterval;
let hideTimer;
let lastMenuAt = 0;

function send(channel, payload) {
  if (petWindow && !petWindow.isDestroyed()) {
    petWindow.webContents.send(channel, payload);
  }
}

function motion(state, extra = {}) {
  send("pet:motion", { state, ...extra });
}

function anchoredBounds(window, size) {
  const bounds = window.getBounds();
  return {
    x: bounds.x + bounds.width - size.width,
    y: bounds.y + bounds.height - size.height,
    width: size.width,
    height: size.height,
  };
}

function workAreaForBounds(bounds) {
  const point = {
    x: bounds.x + bounds.width / 2,
    y: bounds.y + bounds.height / 2,
  };
  return screen.getDisplayNearestPoint(point).workArea;
}

function clampBounds(bounds, margin = 12) {
  const workArea = workAreaForBounds(bounds);
  const maxX = workArea.x + workArea.width - bounds.width - margin;
  const maxY = workArea.y + workArea.height - bounds.height - margin;
  return {
    ...bounds,
    x: Math.max(workArea.x + margin, Math.min(maxX, Math.round(bounds.x))),
    y: Math.max(workArea.y + margin, Math.min(maxY, Math.round(bounds.y))),
  };
}

function isNearEdge(bounds, margin = 24) {
  const workArea = workAreaForBounds(bounds);
  return (
    bounds.x <= workArea.x + margin ||
    bounds.y <= workArea.y + margin ||
    bounds.x + bounds.width >= workArea.x + workArea.width - margin ||
    bounds.y + bounds.height >= workArea.y + workArea.height - margin
  );
}

function clearWanderMotion() {
  if (wanderTimeout) {
    clearTimeout(wanderTimeout);
    wanderTimeout = undefined;
  }
  if (wanderInterval) {
    clearInterval(wanderInterval);
    wanderInterval = undefined;
  }
}

function canAutoMove() {
  return petWindow && !expanded && !autoPaused && !pinned && Date.now() >= userCooldownUntil;
}

function scheduleWander(delayOverride) {
  if (!petWindow || expanded || autoPaused || pinned) return;
  if (wanderTimeout) clearTimeout(wanderTimeout);

  const cooldown = Math.max(0, userCooldownUntil - Date.now());
  const delay = delayOverride ?? Math.max(cooldown, 3600 + Math.random() * 9000);

  wanderTimeout = setTimeout(() => {
    if (!canAutoMove()) {
      scheduleWander();
      return;
    }
    chooseNextBehavior();
  }, delay);
}

function chooseNextBehavior() {
  if (!canAutoMove()) return;
  const roll = Math.random();

  if (roll < 0.46) {
    motion(Math.random() < 0.18 ? "sleepy" : "idle");
    scheduleWander(3200 + Math.random() * 6500);
    return;
  }

  if (roll < 0.76) {
    moveNaturally("walk");
    return;
  }

  if (roll < 0.88) {
    moveNaturally("run");
    return;
  }

  if (roll < 0.935) {
    playShortMotion("wave", 1300);
    return;
  }

  if (roll < 0.965) {
    playShortMotion("flip", 1550);
    return;
  }

  if (roll < 0.985) {
    triggerFall("trip");
    return;
  }

  motion(Math.random() < 0.5 ? "happy" : "curious");
  scheduleWander(2800 + Math.random() * 5000);
}

function playShortMotion(state, duration) {
  if (!canAutoMove()) return;
  clearWanderMotion();
  motion(state);
  setTimeout(() => {
    motion(Math.random() < 0.28 ? "curious" : "idle");
    scheduleWander(2600 + Math.random() * 6200);
  }, duration);
}

function pickTarget(start, mode) {
  const workArea = workAreaForBounds(start);
  const margin = 28;
  const distance = mode === "run" ? 300 + Math.random() * 360 : 110 + Math.random() * 250;
  const angle = Math.random() * Math.PI * 2;
  const raw = {
    x: start.x + Math.cos(angle) * distance,
    y: start.y + Math.sin(angle) * distance * 0.55,
    width: start.width,
    height: start.height,
  };
  return {
    ...raw,
    x: Math.max(workArea.x + margin, Math.min(workArea.x + workArea.width - start.width - margin, raw.x)),
    y: Math.max(workArea.y + margin, Math.min(workArea.y + workArea.height - start.height - margin, raw.y)),
  };
}

function easeInOut(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function moveNaturally(mode) {
  if (!canAutoMove()) return;
  clearWanderMotion();

  const start = petWindow.getBounds();
  const target = pickTarget(start, mode);
  const dx = target.x - start.x;
  const dy = target.y - start.y;
  const distance = Math.hypot(dx, dy);
  const speed = mode === "run" ? 210 + Math.random() * 80 : 72 + Math.random() * 42;
  const duration = Math.max(mode === "run" ? 1200 : 2200, Math.min(7200, (distance / speed) * 1000));
  const direction = dx < 0 ? -1 : 1;
  const started = Date.now();

  motion(mode, { direction });

  let pausedFrames = 0;
  wanderInterval = setInterval(() => {
    if (!canAutoMove()) {
      clearWanderMotion();
      motion("idle", { direction });
      return;
    }

    if (pausedFrames > 0) {
      pausedFrames -= 1;
      return;
    }
    if (Math.random() < 0.006) pausedFrames = 8 + Math.floor(Math.random() * 14);

    const elapsed = Date.now() - started;
    const t = Math.min(1, elapsed / duration);
    const eased = easeInOut(t);
    const bob = mode === "run" ? Math.sin(t * Math.PI * 12) * 5 : Math.sin(t * Math.PI * 8) * 3;
    const next = clampBounds({
      x: start.x + dx * eased,
      y: start.y + dy * eased + bob,
      width: start.width,
      height: start.height,
    });

    petWindow.setBounds(next);

    if (isNearEdge(next) && Math.random() < 0.025) {
      triggerFall("edge");
      return;
    }

    if (mode !== "run" && Math.random() < 0.0018) {
      triggerFall("trip");
      return;
    }

    if (t >= 1) {
      clearWanderMotion();
      motion(Math.random() < 0.18 ? "curious" : "idle", { direction });
      scheduleWander(3200 + Math.random() * 9000);
    }
  }, 33);
}

function triggerFall(reason = "fall") {
  if (!petWindow) return;
  clearWanderMotion();
  motion("fall", { reason });

  setTimeout(() => {
    motion("recover", { reason });
    setTimeout(() => {
      motion(Math.random() < 0.45 ? "upset" : "idle");
      userCooldownUntil = Date.now() + 3500 + Math.random() * 2600;
      scheduleWander();
    }, 900);
  }, 1300);
}

function setExpanded(nextExpanded) {
  if (!petWindow) return false;
  clearWanderMotion();
  expanded = nextExpanded;
  const size = expanded ? EXPANDED : COLLAPSED;
  petWindow.setBounds(clampBounds(anchoredBounds(petWindow, size)), true);
  send("pet:expanded", expanded);
  motion(expanded ? "curious" : "idle");
  if (!expanded) {
    userCooldownUntil = Date.now() + 2500 + Math.random() * 2500;
    scheduleWander();
  }
  return expanded;
}

function setAutoPaused(nextPaused) {
  autoPaused = nextPaused;
  if (autoPaused) {
    clearWanderMotion();
    motion("idle");
  } else {
    userCooldownUntil = Date.now() + 2500;
    scheduleWander();
  }
  send("pet:auto-paused", autoPaused);
  return autoPaused;
}

function bringBackToScreen() {
  if (!petWindow) return;
  petWindow.setBounds(clampBounds(petWindow.getBounds(), 24), true);
  userCooldownUntil = Date.now() + 3000;
  scheduleWander();
}

function hideForMinutes(minutes) {
  if (!petWindow) return;
  petWindow.hide();
  if (hideTimer) clearTimeout(hideTimer);
  hideTimer = setTimeout(() => {
    if (!petWindow) return;
    petWindow.show();
    bringBackToScreen();
  }, minutes * 60 * 1000);
}

async function confirmQuit() {
  const result = await dialog.showMessageBox(petWindow, {
    type: "question",
    buttons: ["继续陪我", "退出桌宠"],
    defaultId: 0,
    cancelId: 0,
    title: TITLE,
    message: "真的要让小狐狸休息吗？",
  });
  if (result.response === 1) app.quit();
}

function showPetMenu() {
  if (!petWindow) return;
  const now = Date.now();
  if (now - lastMenuAt < 300) return;
  lastMenuAt = now;

  const menu = Menu.buildFromTemplate([
    { label: "查看进程面板", click: () => setExpanded(true) },
    { type: "separator" },
    { label: autoPaused ? "恢复自主移动" : "暂停自主移动", click: () => setAutoPaused(!autoPaused) },
    { label: pinned ? "取消固定" : "固定在当前位置", click: () => {
      pinned = !pinned;
      if (pinned) clearWanderMotion();
      else scheduleWander(2500);
    } },
    { label: "隐藏 10 分钟", click: () => hideForMinutes(10) },
    { label: "重新回到屏幕内", click: bringBackToScreen },
    { type: "separator" },
    { label: "退出桌宠", click: confirmQuit },
  ]);
  menu.popup({ window: petWindow });
}

function createPetWindow() {
  const { workArea } = screen.getPrimaryDisplay();
  petWindow = new BrowserWindow({
    ...COLLAPSED,
    x: workArea.x + workArea.width - COLLAPSED.width - 28,
    y: workArea.y + workArea.height - COLLAPSED.height - 44,
    frame: false,
    transparent: true,
    resizable: false,
    movable: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    backgroundColor: "#00000000",
    title: TITLE,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  petWindow.setAlwaysOnTop(true, "floating");
  petWindow.loadURL(PET_URL);
  petWindow.webContents.once("did-finish-load", () => {
    motion("wave");
    setTimeout(() => {
      motion("idle");
      scheduleWander(1800);
    }, 1250);
  });
  petWindow.webContents.on("context-menu", showPetMenu);

  petWindow.on("closed", () => {
    clearWanderMotion();
    petWindow = undefined;
  });
}

app.whenReady().then(() => {
  createPetWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createPetWindow();
  });
});

app.on("window-all-closed", () => {
  app.quit();
});

ipcMain.handle("pet:toggle-expanded", () => setExpanded(!expanded));
ipcMain.handle("pet:set-expanded", (_event, nextExpanded) => setExpanded(Boolean(nextExpanded)));
ipcMain.handle("pet:get-bounds", () => petWindow?.getBounds());
ipcMain.handle("pet:get-screen-bounds", () => petWindow ? workAreaForBounds(petWindow.getBounds()) : undefined);
ipcMain.handle("pet:set-bounds", (_event, bounds) => {
  if (!petWindow) return undefined;
  const safe = clampBounds({ ...petWindow.getBounds(), ...bounds });
  petWindow.setBounds(safe);
  return safe;
});
ipcMain.handle("pet:suspend-auto", (_event, cooldownMs = 3000) => {
  clearWanderMotion();
  userCooldownUntil = Date.now() + Number(cooldownMs || 0);
});
ipcMain.handle("pet:resume-auto-after", (_event, cooldownMs = 3000) => {
  userCooldownUntil = Date.now() + Number(cooldownMs || 0);
  scheduleWander();
});
ipcMain.handle("pet:trigger-fall", (_event, reason) => triggerFall(reason));
ipcMain.handle("pet:show-context-menu", showPetMenu);
ipcMain.handle("pet:close", confirmQuit);
