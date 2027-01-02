let electron = require("electron");
// src/preload/index.ts
var bridge = {
	platform: process.platform,
	version: "0.1.0",
	getBackendStatus: () => electron.ipcRenderer.invoke("desktop-locker:backend-status")
};
electron.contextBridge.exposeInMainWorld("desktopLocker", bridge);
