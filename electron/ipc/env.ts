import { ipcMain } from "electron";
import { WORKBENCH_ROOT, isDev } from "../env.mjs";

const logLevel =
  process.env.ELECTRON_LOG_LEVEL ?? (isDev ? "debug" : "info");

export function registerEnvIpc() {
  ipcMain.handle("get-env", () => ({
    workbenchRoot: WORKBENCH_ROOT,
    logLevel,
    isDev,
  }));
}