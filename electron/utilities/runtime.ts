// electron/utilities/runtime.ts
import { spawn } from "node:child_process";
import * as fs from "node:fs";

import type { UtilityId, UtilityStatus } from "../core/types.ts";
import { ensureUtilityFiles } from "./files.ts";
import {
  getUtilityDef,
  getUtilityDir,
  getUtilityComposePath,
  getUtilityDataDir,
  UTILITIES,
} from "./config.ts";
import type { CliResult } from "../core/types.ts";
import { getComposeCommand } from "../docker/compose.ts";

export type UtilityState = {
  id: UtilityId;
  name: string;
  description: string;
  status: UtilityStatus;
  ports: { name: string; host: number; container: number }[];
};

export async function runCompose(
  id: UtilityId,
  args: string[],
): Promise<CliResult> {
  const dir = getUtilityDir(id);
  const composePath = getUtilityComposePath(id);

  const { cmd, baseArgs } = await getComposeCommand();
  const finalArgs = [...baseArgs, "-f", composePath, ...args];

  return new Promise((resolve, reject) => {
    const child = spawn(cmd, finalArgs, { cwd: dir });

    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));

    child.on("close", (code) => {
      resolve({
        command: cmd,
        args: finalArgs,
        exitCode: code,
        stdout,
        stderr,
      });
    });

    child.on("error", (err) => reject(err));
  });
}

export async function getUtilityStatus(id: UtilityId): Promise<UtilityStatus> {
  const def = getUtilityDef(id);

  return new Promise((resolve) => {
    const child = spawn("docker", [
      "ps",
      "--filter",
      `name=${def.containerName}`,
      "--format",
      "{{.Status}}",
    ]);

    let stdout = "";
    child.stdout.on("data", (d) => {
      stdout += d.toString();
    });

    child.on("close", () => {
      const status = stdout.trim().toLowerCase();
      if (!status) {
        return resolve("stopped");
      }
      if (status.startsWith("up")) {
        return resolve("running");
      }
      if (status.startsWith("exited")) {
        return resolve("error");
      }
      return resolve("stopped");
    });

    child.on("error", () => {
      resolve("error");
    });
  });
}

export async function listUtilities(): Promise<UtilityState[]> {
  const states: UtilityState[] = [];
  for (const u of UTILITIES) {
    const status = await getUtilityStatus(u.id as UtilityId);
    states.push({
      id: u.id as UtilityId,
      name: u.name,
      description: u.description,
      status,
      ports: u.ports,
    });
  }
  return states;
}

export async function startUtility(id: UtilityId): Promise<{ success: boolean; message?: string }> {
  await ensureUtilityFiles(id);
  const result = await runCompose(id, ["up", "-d"]);
  if (result.exitCode === 0) {
    return { success: true };
  }
  return {
    success: false,
    message: result.stderr || "docker compose up 실패",
  };
}

export async function stopUtility(id: UtilityId): Promise<{ success: boolean; message?: string }> {
  const result = await runCompose(id, ["down"]);
  if (result.exitCode === 0) {
    return { success: true };
  }
  return {
    success: false,
    message: result.stderr || "docker compose down 실패",
  };
}

export async function resetUtility(
  id: UtilityId,
): Promise<{ success: boolean; message?: string }> {
  const def = getUtilityDef(id);

  await runCompose(id, ["down", "-v"]);

  if (def.hasDataVolume) {
    const dataDir = getUtilityDataDir(id);
    if (fs.existsSync(dataDir)) {
      fs.rmSync(dataDir, { recursive: true, force: true });
    }
  }

  await ensureUtilityFiles(id);

  return { success: true };
}

export async function getUtilityLogs(
  id: UtilityId,
  tail: number = 200,
): Promise<CliResult> {
  const def = getUtilityDef(id);
  const composePath = getUtilityComposePath(id);
  const utilityDir = getUtilityDir(id);
  const { cmd, baseArgs } = await getComposeCommand();

  const args = [
    ...baseArgs,
    "-f",
    composePath,
    "logs",
    "--tail",
    String(tail),
    def.id,
  ];

  return new Promise<CliResult>((resolve, reject) => {
    const child = spawn(cmd, args, { cwd: utilityDir });
    let stdout = "";
    let stderr = "";

    child.stdout.on("data", (d) => (stdout += d.toString()));
    child.stderr.on("data", (d) => (stderr += d.toString()));

    child.on("close", (exitCode) => {
      resolve({ command: cmd, args, exitCode, stdout, stderr });
    });

    child.on("error", (err) => reject(err));
  });
}