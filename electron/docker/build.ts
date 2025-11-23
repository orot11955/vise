import * as fs from "node:fs";
import path from "node:path";

import { runCommand, ensureDir } from "../core/processUtils.ts";
import type {
  ProjectRuntimeType,
  StoredProject,
  JavaVersion,
} from "../core/types.ts";
import { getArtifactsDirForProject } from "../projects/store.ts";
import {
  detectNodeMajorVersion,
  getNodeBaseImageTag,
  detectJavaVersion,
} from "./image.ts";
import archiver from "archiver";

async function runInDockerWithLogs(
  image: string,
  mountDir: string,
  workDirInContainer: string,
  script: string
): Promise<string[]> {
  const args = [
    "run",
    "--rm",
    "-v",
    `${mountDir}:${workDirInContainer}`,
    "-w",
    workDirInContainer,
    image,
    "sh",
    "-lc",
    script,
  ];

  const res = await runCommand(mountDir, "docker", args);

  const logs: string[] = [];
  if (res.stdout) {
    res.stdout
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .forEach((l) => logs.push(l));
  }
  if (res.stderr) {
    res.stderr
      .split(/\r?\n/)
      .filter((l) => l.trim())
      .forEach((l) => logs.push("[ERR] " + l));
  }

  if (res.exitCode !== 0) {
    throw new Error(
      `컨테이너 빌드 실패: ${res.stderr || res.stdout || "알 수 없는 오류"}`
    );
  }

  return logs;
}

export async function buildProjectArtifact(
  project: StoredProject
): Promise<{
  success: boolean;
  type?: ProjectRuntimeType;
  outputDir?: string;
  artifactPath?: string;
  logs: string[];
  message: string;
}> {
  const logs: string[] = [];

  const projPath = project.path;
  const artifactsBase = getArtifactsDirForProject(project);
  await ensureDir(artifactsBase);

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-")
    .replace("T", "_")
    .replace("Z", "");
  const outDir = path.join(artifactsBase, timestamp);
  await ensureDir(outDir);

  try {
    if (project.type === "node-react" || project.type === "node-api") {
      const hasYarnLock = fs.existsSync(path.join(projPath, "yarn.lock"));
      const pkgRaw = await fs.promises.readFile(
        path.join(projPath, "package.json"),
        "utf-8"
      );
      const pkg = JSON.parse(pkgRaw);
      const hasBuild = !!pkg.scripts?.build;

      const detectedMajor = await detectNodeMajorVersion(projPath);
      const baseImage = getNodeBaseImageTag(detectedMajor);

      let script = hasYarnLock ? "yarn install" : "npm ci || npm install";
      if (hasBuild) {
        script += hasYarnLock ? " && yarn build" : " && npm run build";
      }

      const dockerLogs = await runInDockerWithLogs(
        baseImage,
        projPath,
        "/app",
        script
      );
      logs.push(...dockerLogs);

      const candidates = ["dist", "build", ".next"];
      let found: string | null = null;
      for (const c of candidates) {
        const full = path.join(projPath, c);
        if (fs.existsSync(full) && fs.statSync(full).isDirectory()) {
          found = full;
          break;
        }
      }

      if (!found) {
        throw new Error("dist/build/.next 디렉터리를 찾을 수 없습니다.");
      }

      const targetDir = path.join(outDir, path.basename(found));
      await fs.promises.cp(found, targetDir, { recursive: true });

      return {
        success: true,
        type: project.type,
        outputDir: outDir,
        artifactPath: targetDir,
        logs,
        message: `빌드 결과가 생성되었습니다.`,
      };
    }

    if (project.type === "spring-boot") {
      const hasPom = fs.existsSync(path.join(projPath, "pom.xml"));
      const hasGradle =
        fs.existsSync(path.join(projPath, "build.gradle")) ||
        fs.existsSync(path.join(projPath, "build.gradle.kts"));

      let jarPath: string | null = null;

      if (hasPom) {
        const dockerLogs = await runInDockerWithLogs(
          "maven:3.9-eclipse-temurin-17",
          projPath,
          "/workspace",
          "mvn -q -DskipTests package"
        );
        logs.push(...dockerLogs);

        const targetDir = path.join(projPath, "target");
        const jars = fs.readdirSync(targetDir).filter((f) => f.endsWith(".jar"));
        if (!jars.length) {
          throw new Error("target/*.jar 를 찾을 수 없습니다.");
        }
        jarPath = path.join(targetDir, jars[0]);
      } else if (hasGradle) {
        const hasWrapperScript = fs.existsSync(path.join(projPath, "gradlew"));
        const hasWrapperJar = fs.existsSync(
          path.join(projPath, "gradle", "wrapper", "gradle-wrapper.jar")
        );

        if (hasWrapperScript && hasWrapperJar) {
          const detectedJava = await detectJavaVersion(projPath);
          const javaVersion: JavaVersion = detectedJava ?? 17;
          const builderImage = `eclipse-temurin:${javaVersion}-jdk-jammy`;

          const dockerLogs = await runInDockerWithLogs(
            builderImage,
            projPath,
            "/workspace",
            "chmod +x ./gradlew && ./gradlew --no-daemon bootJar -x test"
          );
          logs.push(...dockerLogs);
        } else {
          const dockerLogs = await runInDockerWithLogs(
            "gradle:8.7-jdk17-jammy",
            projPath,
            "/workspace",
            "gradle --no-daemon bootJar -x test"
          );
          logs.push(...dockerLogs);
        }

        const buildLibs = path.join(projPath, "build", "libs");
        const jars = fs.readdirSync(buildLibs).filter((f) => f.endsWith(".jar"));
        if (!jars.length) {
          throw new Error("build/libs/*.jar 를 찾을 수 없습니다.");
        }
        jarPath = path.join(buildLibs, jars[0]);
      } else {
        throw new Error("pom.xml 또는 build.gradle을 찾을 수 없습니다.");
      }

      const destJar = path.join(outDir, path.basename(jarPath));
      await fs.promises.copyFile(jarPath, destJar);

      return {
        success: true,
        type: project.type,
        outputDir: outDir,
        artifactPath: destJar,
        logs,
        message: `Spring Boot JAR가 ${destJar} 에 생성되었습니다.`,
      };
    }

    if (project.type === "go-app") {
      const dockerLogs = await runInDockerWithLogs(
        "golang:1.22-alpine",
        projPath,
        "/src",
        "go build -o app ./..."
      );
      logs.push(...dockerLogs);

      const srcBin = path.join(projPath, "app");
      const destBin = path.join(outDir, "app");
      await fs.promises.copyFile(srcBin, destBin);

      return {
        success: true,
        type: project.type,
        outputDir: outDir,
        artifactPath: destBin,
        logs,
        message: `Go 바이너리가 ${destBin} 에 생성되었습니다.`,
      };
    }

    return {
      success: false,
      logs,
      message: "지원하지 않는 프로젝트 타입입니다.",
    };
  } catch (e) {
    const msg = (e as Error)?.message ?? String(e);
    logs.push("[ERR] " + msg);
    return {
      success: false,
      logs,
      message: msg,
    };
  }
}

export async function zipDirectory(srcDir: string, destZipPath: string): Promise<void> {
  await fs.promises.mkdir(path.dirname(destZipPath), { recursive: true });

  return new Promise<void>((resolve, reject) => {
    const output = fs.createWriteStream(destZipPath);
    const archive = archiver("zip", { zlib: { level: 9 } });

    output.on("close", () => resolve());
    output.on("error", reject);
    archive.on("error", reject);

    archive.pipe(output);
    archive.directory(srcDir, false);
    archive.finalize();
  });
}