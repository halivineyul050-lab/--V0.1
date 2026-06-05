const { contextBridge, ipcRenderer } = require("electron");

function on(channel, callback) {
  const listener = (_event, payload) => callback(payload);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("desktopPet", {
  close: () => ipcRenderer.invoke("pet:close"),
  getBounds: () => ipcRenderer.invoke("pet:get-bounds"),
  getScreenBounds: () => ipcRenderer.invoke("pet:get-screen-bounds"),
  resumeAutoAfter: (cooldownMs) => ipcRenderer.invoke("pet:resume-auto-after", cooldownMs),
  setBounds: (bounds) => ipcRenderer.invoke("pet:set-bounds", bounds),
  setExpanded: (expanded) => ipcRenderer.invoke("pet:set-expanded", expanded),
  showContextMenu: () => ipcRenderer.invoke("pet:show-context-menu"),
  suspendAuto: (cooldownMs) => ipcRenderer.invoke("pet:suspend-auto", cooldownMs),
  toggleExpanded: () => ipcRenderer.invoke("pet:toggle-expanded"),
  triggerFall: (reason) => ipcRenderer.invoke("pet:trigger-fall", reason),
  onAutoPaused: (callback) => on("pet:auto-paused", (value) => callback(Boolean(value))),
  onExpanded: (callback) => on("pet:expanded", (value) => callback(Boolean(value))),
  onMotion: (callback) => on("pet:motion", callback),
});
