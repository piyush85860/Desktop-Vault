let electron = require("electron");
let node_path = require("node:path");
// src/main/index.ts
var mainWindow = null;
electron.ipcMain.handle("desktop-locker:backend-status", (event) => {
	if (!mainWindow || event.sender !== mainWindow.webContents) throw new Error("Backend status is only available to the Desktop Locker window.");
	return {
		availability: "not-linked",
		encryptionAvailable: false,
		storageAvailable: false,
		detail: "The C++ core is not built or loaded by Electron yet."
	};
});
function createWindow() {
	mainWindow = new electron.BrowserWindow({
		width: 1440,
		height: 920,
		minWidth: 980,
		minHeight: 680,
		backgroundColor: "#30333d",
		title: "Desktop Locker",
		webPreferences: {
			preload: (0, node_path.join)(__dirname, "../preload/index.js"),
			contextIsolation: true,
			nodeIntegration: false,
			sandbox: true
		}
	});
	if (process.env.ELECTRON_RENDERER_URL) mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL);
	else mainWindow.loadFile((0, node_path.join)(__dirname, "../renderer/index.html"));
	mainWindow.on("closed", () => {
		mainWindow = null;
	});
}
electron.app.whenReady().then(() => {
	createWindow();
	electron.app.on("activate", () => {
		if (electron.BrowserWindow.getAllWindows().length === 0) createWindow();
	});
});
electron.app.on("window-all-closed", () => {
	if (process.platform !== "darwin") electron.app.quit();
});
