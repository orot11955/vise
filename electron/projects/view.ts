import path from "node:path";
import type { StoredProject, ProjectStatus, ComposeMode, ProjectView } from "../core/types.ts";
import { inspectContainerStatus } from "../docker/compose.ts";

export async function buildProjectView(p: StoredProject): Promise<ProjectView> {
  const devStatus = await inspectContainerStatus(p, "dev");
  const prodStatus = await inspectContainerStatus(p, "prod");

  let status: ProjectStatus = "stopped";
  let runMode: ComposeMode = p.lastRunMode ?? "prod";

  if (devStatus === "running" && prodStatus !== "running") {
    status = "running";
    runMode = "dev";
  } else if (prodStatus === "running" && devStatus !== "running") {
    status = "running";
    runMode = "prod";
  } else if (devStatus === "running" && prodStatus === "running") {
    status = "running";
  } else if (devStatus === "error" || prodStatus === "error") {
    status = "error";
  } else {
    status = "stopped";
  }

  return {
    id: p.id,
    name: p.name,
    type: p.type,
    path: p.path,
    configPath: path.join(p.path, "docker-compose.yml"),
    status,
    lastError: p.lastError ?? null,
    resolvedPorts: [
      {
        name: "web",
        container: p.internalPort,
        host: p.hostPort,
      },
    ],
    runMode,
  };
}