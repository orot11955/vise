import path from "node:path";
import * as fs from "node:fs";

import type { StoredProject } from "../core/types.ts";
import {
  WORKBENCH_ROOT,
  PROJECTS_FILE,
} from "../env.mjs";
import { ensureDir } from "../core/processUtils.ts";

export async function loadProjects(): Promise<StoredProject[]> {
  try {
    const raw = await fs.promises.readFile(PROJECTS_FILE, "utf-8");
    return JSON.parse(raw);
  } catch {
    return [];
  }
}

export async function saveProjects(list: StoredProject[]) {
  await ensureDir(WORKBENCH_ROOT);
  await fs.promises.writeFile(
    PROJECTS_FILE,
    JSON.stringify(list, null, 2),
    "utf-8"
  );
}

export function allocatePort(used: number[], start = 18080, end = 18180): number {
  for (let p = start; p <= end; p++) {
    if (!used.includes(p)) return p;
  }
  throw new Error("사용 가능한 포트가 없습니다. (포트 풀 범위를 늘려야 합니다)");
}


export function getArtifactsDirForProject(p: StoredProject) {
  return path.join(WORKBENCH_ROOT, "artifacts", p.name);
}