import * as fs from "node:fs";
import path from "node:path";
import { spawn, exec } from "node:child_process";
import { getMainWindow } from "./windows.ts";

export function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function commandExists(cmd: string): Promise<boolean> {
  return new Promise((resolve) => {
    exec(`command -v ${cmd}`, (error) => {
      resolve(!error);
    });
  });
}

export async function ensureDir(dir: string) {
  await fs.promises.mkdir(dir, { recursive: true });
}

export function patchPathForTools() {
  const extraPaths: string[] = [];

  if (process.platform === "darwin") {
    extraPaths.push("/opt/homebrew/bin", "/usr/local/bin");
  } else if (process.platform === "win32") {
    extraPaths.push(
      "C:\\Program Files\\Git\\bin",
      "C:\\Windows\\System32"
    );
  } else {
    extraPaths.push("/usr/local/bin", "/usr/bin");
  }

  const delimiter = path.delimiter;
  const current = process.env.PATH || "";

  process.env.PATH = [...extraPaths, current].filter(Boolean).join(delimiter);

  console.log("[vise] patched PATH:", process.env.PATH);
}

export function runScript(script: string, logChannel?: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn("bash", ["-lc", script], { shell: false });
    const mainWindow = getMainWindow();

    child.stdout.on("data", (data) => {
      const text = data.toString();
      console.log("[init-docker-env stdout]", text);

      if (logChannel && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(logChannel, text);
      }
    });

    child.stderr.on("data", (data) => {
      const text = data.toString();
      console.error("[init-docker-env stderr]", text);

      if (logChannel && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send(logChannel, `[stderr] ${text}`);
      }
    });

    child.on("close", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`script failed with code ${code}`));
    });

    child.on("error", (err) => reject(err));
  });
}

export function runCommand(
  cwd: string,
  cmd: string,
  args: string[]
): Promise<{ exitCode: number | null; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { cwd });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));

    child.on("close", (code) => {
      resolve({ exitCode: code, stdout, stderr });
    });

    child.on("error", (err) => reject(err));
  });
}