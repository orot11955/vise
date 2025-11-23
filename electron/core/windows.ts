import { BrowserWindow, screen, ipcMain } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDev } from "../env.mjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

export function createWindow() {
  const windowWidth = 700;
  const windowHeight = 700;

  const { width: screenWidth, height: screenHeight } =
    screen.getPrimaryDisplay().workAreaSize;

  const x = screenWidth - windowWidth - 20;
  const y = screenHeight - windowHeight - 20;

  const win = new BrowserWindow({
    width: windowWidth,
    height: windowHeight,
    x,
    y,
    frame: true,
    resizable: false,
    movable: true,
    hasShadow: true,
    webPreferences: {
      preload: path.join(__dirname, "..", "preload.cjs"),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow = win;

  ipcMain.on("vise:close-window", () => {
    if (!win.isDestroyed()) win.close();
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    const indexHtml = path.join(__dirname, "../../dist/index.html");
    console.log("Loading index.html from:", indexHtml);
    win.loadFile(indexHtml);
  }
}

export function getMainWindow() {
  return mainWindow;
}