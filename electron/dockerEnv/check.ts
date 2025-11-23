import * as fs from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { DockerEnvStatus } from "../core/types.ts";

const execFileAsync = promisify(execFile);

export async function checkDockerEnvMac(): Promise<DockerEnvStatus> {
  async function has(cmd: string) {
    try {
      await execFileAsync("which", [cmd]);
      return true;
    } catch {
      return false;
    }
  }

  const hasBrew = await has("brew");
  const hasDocker = await has("docker");
  const hasColima = await has("colima");

  const sockPath = `/Users/${process.env.USER}/.colima/default/docker.sock`;
  const hasSocket = fs.existsSync(sockPath);

  return {
    platform: "darwin",
    hasBrew,
    hasDocker,
    hasColima,
    hasSocket,
    sockPath,
    canAutoInstall: true,
  };
}



export async function checkDockerEnvWindows(): Promise<DockerEnvStatus> {
  const base: DockerEnvStatus = {
    platform: "win32",
    hasBrew: false,
    hasDocker: false,
    hasColima: false,
    hasSocket: false,
    sockPath: "",
    canAutoInstall: true,
  };

  const wsl = await getWslStatus();
  if (!wsl.hasWSL) {
    return {
      ...base,
      hasWSL: false,
      wslDefaultDistro: undefined,
      hasWslEnv: false,
    };
  }

  let hasWslEnv = false;

  if (wsl.wslDefaultDistro) {
    try {
      const checkScript = `
        set -e
        ok=1
        for cmd in docker git curl; do
          if ! command -v "$cmd" >/dev/null 2>&1; then
            ok=0
          fi
        done
        if [ "$ok" -eq 1 ]; then echo "OK"; else echo "NG"; fi
      `.replace(/\n/g, " ");

      const { stdout } = await execFileAsync("wsl", [
        "-d",
        wsl.wslDefaultDistro,
        "--",
        "sh",
        "-lc",
        checkScript,
      ]);

      hasWslEnv = stdout.includes("OK");
    } catch {
      hasWslEnv = false;
    }
  }

  return {
    ...base,
    hasWSL: wsl.hasWSL,
    wslDefaultDistro: wsl.wslDefaultDistro,
    hasWslEnv,
    hasDocker: !!hasWslEnv,
  };
}

export async function getWslStatus() {
  try {
    await execFileAsync("wsl", ["-l"]);
  } catch {
    return {
      hasWSL: false,
      wslDefaultDistro: undefined as string | undefined,
    };
  }

  const { stdout } = await execFileAsync("wsl", ["-l", "-v"]);
  const lines = stdout.split("\n").map((l) => l.trim()).filter(Boolean);
  const dataLines = lines.slice(1);

  let defaultDistro: string | undefined;
  for (const line of dataLines) {
    if (line.startsWith("*")) {
      defaultDistro = line.replace(/^\*\s*/, "").split(/\s+/)[0];
      break;
    }
  }

  if (!defaultDistro && dataLines[0]) {
    defaultDistro = dataLines[0].split(/\s+/)[0];
  }

  return {
    hasWSL: true,
    wslDefaultDistro: defaultDistro,
  };
}