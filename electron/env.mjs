import { app } from "electron";
import path from "node:path";
import * as os from "node:os";
import * as fs from "node:fs";

export const isDev = !app.isPackaged;

export function resolvePortableBaseDir() {
  const envPortable = process.env.VISE_PORTABLE_DIR;
  if (envPortable && envPortable.trim()) {
    return envPortable;
  }

  const exePath = app.getPath("exe");
  let baseDir = path.dirname(exePath);

  if (process.platform === "darwin") {
    const marker = ".app/Contents/MacOS";
    const idx = baseDir.indexOf(marker);
    if (idx !== -1) {
      const appBundlePath = baseDir.slice(0, idx + ".app".length);
    } else {
      const genericMarker = "/Contents/MacOS";
      const idx2 = baseDir.indexOf(genericMarker);
      if (idx2 !== -1) {
        const appBundlePath = baseDir.slice(0, idx2);
        baseDir = path.dirname(appBundlePath);
      }
    }
  }

  return baseDir;
}

export function resolveWorkbenchRoot() {
  const envRoot = process.env.VISE_WORKBENCH_ROOT;
  if (envRoot && envRoot.trim()) {
    return envRoot;
  }

  if (isDev) {
    return path.join(os.homedir(), "vise-workbench");
  }

  const base = resolvePortableBaseDir();
  return path.join(base, "vise-workbench");
}

export const WORKBENCH_ROOT = resolveWorkbenchRoot();
export const PROJECTS_FILE = path.join(WORKBENCH_ROOT, "projects.json");
export const ARTIFACTS_DIR = path.join(WORKBENCH_ROOT, "artifacts");
export const UTILITIES_DIR = path.join(WORKBENCH_ROOT, "utilities");

export function ensureWorkbenchDirs() {
  for (const dir of [WORKBENCH_ROOT, ARTIFACTS_DIR, UTILITIES_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  if (!fs.existsSync(PROJECTS_FILE)) {
    try {
      fs.writeFileSync(PROJECTS_FILE, "[]", { encoding: "utf8" });
    } catch {
    }
  }
}