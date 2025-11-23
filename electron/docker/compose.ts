import { commandExists } from "../core/processUtils.ts";
import type { StoredProject, ComposeMode, CliResult, ProjectStatus } from "../core/types.ts";
import path from "node:path";
import { spawn } from "node:child_process";

export async function getComposeCommand(): Promise<{ cmd: string; baseArgs: string[] }> {
  if (await commandExists("docker-compose")) {
    return { cmd: "docker-compose", baseArgs: [] };
  }

  if (await commandExists("docker")) {
    return { cmd: "docker", baseArgs: ["compose"] };
  }

  throw new Error("docker-compose 또는 docker compose를 찾을 수 없습니다.");
}

export async function runDockerCompose(
  p: StoredProject,
  args: string[],
  mode: ComposeMode = "prod"
): Promise<CliResult> {
  const composeFileName =
    mode === "dev" ? "docker-compose.dev.yml" : "docker-compose.yml";

  const composePath = path.join(p.path, composeFileName);

  const { cmd, baseArgs } = await getComposeCommand();
  const finalArgs = [...baseArgs, "-f", composePath, ...args];

  return new Promise((resolve, reject) => {
    const child = spawn(cmd, finalArgs, {
      cwd: p.path,
    });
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

export function getContainerName(p: StoredProject, mode: ComposeMode = "prod") {
  return `vise_${p.name}_${mode}`;
}

export function inspectContainerStatus(
  p: StoredProject,
  mode: ComposeMode = "prod"
): Promise<ProjectStatus> {
  return new Promise((resolve) => {
    const containerName = getContainerName(p, mode);

    const child = spawn("docker", [
      "inspect",
      "-f",
      "{{.State.Status}}",
      containerName,
    ]);

    let stdout = "";
    child.stdout.on("data", (d) => (stdout += d.toString()));

    child.on("close", () => {
      const status = stdout.trim();
      if (status === "running") resolve("running");
      else if (!status) resolve("stopped");
      else if (status === "exited") resolve("error");
      else resolve("stopped");
    });

    child.on("error", () => resolve("error"));
  });
}