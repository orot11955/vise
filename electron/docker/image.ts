import * as fs from "node:fs";
import path from "node:path";

import type { JavaVersion, JdkDistro } from "../core/types.ts";

export function normalizeJavaVersion(raw: string | undefined | null): JavaVersion | null {
  if (!raw) return null;

  const text = raw.trim();
  if (/1\.8/.test(text)) return 8;
  if (/8\b/.test(text)) return 8;
  if (/11\b/.test(text)) return 11;
  if (/17\b/.test(text)) return 17;
  if (/21\b/.test(text)) return 21;
  return null;
}

export async function detectJavaVersion(projectPath: string): Promise<JavaVersion | null> {
  const pomPath = path.join(projectPath, "pom.xml");
  if (fs.existsSync(pomPath)) {
    try {
      const xml = await fs.promises.readFile(pomPath, "utf-8");

      const m1 = xml.match(/<java\.version>\s*([^<]+)\s*<\/java\.version>/);
      const m2 = xml.match(
        /<maven\.compiler\.target>\s*([^<]+)\s*<\/maven\.compiler\.target>/
      );

      const ver = normalizeJavaVersion(m1?.[1] ?? m2?.[1]);
      if (ver) return ver;
    } catch {
      // ignore
    }
  }

  const gradleFiles = ["build.gradle", "build.gradle.kts"];
  for (const f of gradleFiles) {
    const gradlePath = path.join(projectPath, f);
    if (!fs.existsSync(gradlePath)) continue;

    try {
      const g = await fs.promises.readFile(gradlePath, "utf-8");

      const m1 = g.match(/sourceCompatibility\s*=\s*['"]([^'"]+)['"]/);
      const m2 = g.match(/JavaVersion\.VERSION_([A-Z0-9_]+)/);

      if (m1) {
        const ver = normalizeJavaVersion(m1[1]);
        if (ver) return ver;
      }

      if (m2) {
        const token = m2[1];
        if (token === "1_8") return 8;
        const ver = normalizeJavaVersion(token.replace("_", "."));
        if (ver) return ver;
      }
    } catch {
      // ignore
    }
  }

  return null;
}

export function resolveJavaBaseImages(
  version: JavaVersion | null,
  distro: JdkDistro = "temurin"
): { mavenBuilder: string; gradleBuilder: string; runtime: string } {
  const v: JavaVersion = version ?? 17;

  if (distro === "temurin") {
    return {
      mavenBuilder: `maven:3.9-eclipse-temurin-${v}`,
      gradleBuilder: `eclipse-temurin:${v}-jdk-jammy`,
      runtime: `eclipse-temurin:${v}-jre-jammy`,
    };
  }

  return resolveJavaBaseImages(version, "temurin");
}

export async function detectNodeMajorVersion(
  projectPath: string
): Promise<number | null> {
  try {
    const nvmrcPath = path.join(projectPath, ".nvmrc");
    if (fs.existsSync(nvmrcPath)) {
      const content = (await fs.promises.readFile(nvmrcPath, "utf-8")).trim();
      const match = content.match(/(\d+)(\.\d+)?(\.\d+)?/);
      if (match) {
        const major = parseInt(match[1], 10);
        if (!Number.isNaN(major)) return major;
      }
    }
  } catch {
    // ignore
  }

  try {
    const pkgPath = path.join(projectPath, "package.json");
    if (fs.existsSync(pkgPath)) {
      const raw = await fs.promises.readFile(pkgPath, "utf-8");
      const pkg = JSON.parse(raw);
      const engine = pkg.engines?.node as string | undefined;
      if (engine) {
        const match = engine.match(/(\d+)(\.\d+)?(\.\d+)?/);
        if (match) {
          const major = parseInt(match[1], 10);
          if (!Number.isNaN(major)) return major;
        }
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export function getNodeBaseImageTag(major: number | null): string {
  const fallback = 20;
  const m = major ?? fallback;
  return `node:${m}-alpine`;
}