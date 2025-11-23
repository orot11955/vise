import { app, BrowserWindow } from "electron";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  WORKBENCH_ROOT,
  ensureWorkbenchDirs,
} from "./env.mjs";

import { patchPathForTools } from "./core/processUtils.ts";
import { registerCliIpc } from "./ipc/cli.ts";
import { registerProjectIpc } from "./ipc/projects.ts";
import { registerDockerEnvIpc } from "./ipc/dockerEnv.ts";
import { registerEnvIpc } from "./ipc/env.ts";
import { startDockerWatcher } from "./dockerEnv/watcher.ts";
import { createWindow, getMainWindow } from "./core/windows.ts";
import { registerUtilityIpc } from "./ipc/utilities.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

patchPathForTools();

app.whenReady().then(() => {
  ensureWorkbenchDirs();
  createWindow();
  startDockerWatcher(getMainWindow);

  registerCliIpc();
  registerProjectIpc(getMainWindow);
  registerDockerEnvIpc();
  registerEnvIpc();
  registerUtilityIpc();

  console.log("[vise] WORKBENCH_ROOT =", WORKBENCH_ROOT);

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});