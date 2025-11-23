import { ipcMain } from "electron";
import { spawn } from "node:child_process";

export function registerCliIpc() {
  ipcMain.handle("run-cli", async (_event, { name, args }) => {
    const ALLOWED_COMMANDS: Record<string, string> = {
      listDir: "ls",
      showDate: "date",
      docker: "docker",
    };

    const command = ALLOWED_COMMANDS[name];
    if (!command) {
      throw new Error("허용되지 않은 명령입니다.");
    }

    const finalArgs = Array.isArray(args) ? args : [];

    return new Promise((resolve, reject) => {
      const child = spawn(command, finalArgs);
      let stdout = "";
      let stderr = "";

      child.stdout.on("data", (d) => (stdout += d.toString()));
      child.stderr.on("data", (d) => (stderr += d.toString()));

      child.on("close", (code) => {
        resolve({ command, args: finalArgs, exitCode: code, stdout, stderr });
      });

      child.on("error", (err) => reject(err));
    });
  });
}