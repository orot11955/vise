import { BrowserWindow } from "electron";
import * as fs from "node:fs";
import * as os from "node:os";

let lastSocketState: boolean | null = null;

export function startDockerWatcher(getMainWindow: () => BrowserWindow | null) {
  setInterval(() => {
    const sockPath = `${os.homedir()}/.colima/default/docker.sock`;
    const hasSocket = fs.existsSync(sockPath);
    const mainWindow = getMainWindow();

    if (lastSocketState === null) {
      lastSocketState = hasSocket;
      return;
    }

    if (lastSocketState !== hasSocket) {
      lastSocketState = hasSocket;

      console.log("[vise] docker-state-changed →", hasSocket);

      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("docker-state-changed", {
          hasSocket,
        });
      }
    }
  }, 3000);
}