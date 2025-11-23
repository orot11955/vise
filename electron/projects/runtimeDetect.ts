import path from "node:path";
import * as fs from "node:fs";

import type { ProjectRuntimeType } from "../core/types.ts";

export function getDefaultInternalPort(type: ProjectRuntimeType): number {
  switch (type) {
    case "node-react":
      return 3000;
    case "node-api":
      return 8080;
    case "spring-boot":
      return 8080;
    case "go-app":
      return 8080;
    default:
      return 3000;
  }
}

export async function detectProjectRuntime(
  projectPath: string
): Promise<ProjectRuntimeType> {
  const hasFile = (name: string) => fs.existsSync(path.join(projectPath, name));

  if (
    hasFile("pom.xml") ||
    hasFile("build.gradle") ||
    hasFile("build.gradle.kts")
  ) {
    return "spring-boot";
  }

  if (hasFile("go.mod")) {
    return "go-app";
  }

  if (hasFile("package.json")) {
    try {
      const raw = await fs.promises.readFile(
        path.join(projectPath, "package.json"),
        "utf-8"
      );
      const pkg = JSON.parse(raw);

      const deps = {
        ...(pkg.dependencies || {}),
        ...(pkg.devDependencies || {}),
      };

      const hasReact =
        "react" in deps || "react-dom" in deps || "@vitejs/plugin-react" in deps;

      if (hasReact) {
        return "node-react";
      }
      return "node-api";
    } catch {
      return "node-api";
    }
  }

  return "node-api";
}