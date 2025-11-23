import path from "node:path";
import * as fs from "node:fs";

import { detectNodeMajorVersion, getNodeBaseImageTag, detectJavaVersion, resolveJavaBaseImages } from "./image.ts";

import type { PackageJson, StoredProject } from "../core/types.ts";

export async function generateDockerFiles(p: StoredProject) {
  const dockerfileProdPath = path.join(p.path, "Dockerfile");
  const dockerfileDevPath = path.join(p.path, "Dockerfile.dev");
  const composeProdPath = path.join(p.path, "docker-compose.yml");
  const composeDevPath = path.join(p.path, "docker-compose.dev.yml");

  const hasPom = fs.existsSync(path.join(p.path, "pom.xml"));
  const hasGradle =
    fs.existsSync(path.join(p.path, "build.gradle")) ||
    fs.existsSync(path.join(p.path, "build.gradle.kts"));

  if (p.type === "node-react" || p.type === "node-api") {
    const internalPort = p.internalPort;

    const detectedMajor = await detectNodeMajorVersion(p.path);
    const baseImage = getNodeBaseImageTag(detectedMajor);

    let pkg: PackageJson = {};
    try {
      const rawPkg = await fs.promises.readFile(
        path.join(p.path, "package.json"),
        "utf-8"
      );
      pkg = JSON.parse(rawPkg);
    } catch {
      pkg = {};
    }
    const hasBuildScript = !!pkg.scripts?.build;
    const hasDevScript = !!pkg.scripts?.dev;
    const hasYarnLock = fs.existsSync(path.join(p.path, "yarn.lock"));

    const installCmd = hasYarnLock ? "yarn install" : "npm ci || npm install";

    const buildCmd = hasBuildScript
      ? hasYarnLock
        ? "RUN yarn build"
        : "RUN npm run build"
      : "# build script 없음 → 스킵";

    const devCmd = hasDevScript
      ? hasYarnLock
        ? 'CMD ["yarn", "dev"]'
        : 'CMD ["npm", "run", "dev"]'
      : hasYarnLock
        ? 'CMD ["yarn", "start"]'
        : 'CMD ["npm", "start"]';

    const prodCmd = hasYarnLock
      ? 'CMD ["yarn", "start"]'
      : 'CMD ["npm", "start"]';

    const prodDockerfile = `
FROM ${baseImage}

WORKDIR /app

COPY . .

RUN ${installCmd}

${buildCmd}

EXPOSE ${internalPort}

${prodCmd}
    `.trimStart();

    const devDockerfile = `
FROM ${baseImage}

WORKDIR /app

COPY . .

RUN ${installCmd}

EXPOSE ${internalPort}

${devCmd}
    `.trimStart();

    const prodCompose = `
services:
  web:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: vise_${p.name}_prod
    working_dir: /app
    ports:
      - "${p.hostPort}:${internalPort}"
    environment:
      - NODE_ENV=production
    restart: unless-stopped
    `.trimStart();

    const devCompose = `
services:
  web:
    build:
      context: .
      dockerfile: Dockerfile.dev
    container_name: vise_${p.name}_dev
    working_dir: /app
    ports:
      - "${p.hostPort}:${internalPort}"
    environment:
      - NODE_ENV=development
    volumes:
      - .:/app
      - /app/node_modules
    `.trimStart();

    await fs.promises.writeFile(
      dockerfileProdPath,
      prodDockerfile + "\n",
      "utf-8"
    );
    await fs.promises.writeFile(
      dockerfileDevPath,
      devDockerfile + "\n",
      "utf-8"
    );
    await fs.promises.writeFile(composeProdPath, prodCompose + "\n", "utf-8");
    await fs.promises.writeFile(composeDevPath, devCompose + "\n", "utf-8");

    return;
  }

  let needDockerfile = true;
  try {
    const stat = await fs.promises.stat(dockerfileProdPath);
    if (stat.size > 50) {
      needDockerfile = false;
    }
  } catch {
    needDockerfile = true;
  }

  if (needDockerfile) {
    let dockerfile = "";

    if (p.type === "spring-boot") {
      const detectedJava = await detectJavaVersion(p.path);
      const { mavenBuilder, gradleBuilder, runtime } =
        resolveJavaBaseImages(detectedJava);

      const gradlewPath = path.join(p.path, "gradlew");
      const wrapperJarPath = path.join(
        p.path,
        "gradle",
        "wrapper",
        "gradle-wrapper.jar"
      );
      const hasWrapperScript = fs.existsSync(gradlewPath);
      const hasWrapperJar = fs.existsSync(wrapperJarPath);

      if (hasPom) {
        dockerfile = `
FROM ${mavenBuilder} AS builder

WORKDIR /workspace

COPY pom.xml .
COPY src ./src

RUN mvn -q -DskipTests package

FROM ${runtime} AS runtime

WORKDIR /app

COPY --from=builder /workspace/target/*.jar app.jar

EXPOSE ${p.internalPort}

ENTRYPOINT ["java", "-jar", "app.jar"]
        `.trimStart();
      } else if (hasGradle) {
        if (hasWrapperScript && hasWrapperJar) {
          dockerfile = `
FROM ${gradleBuilder} AS builder

WORKDIR /workspace

COPY . .

RUN chmod +x ./gradlew

RUN ./gradlew --no-daemon bootJar -x test

FROM ${runtime} AS runtime

WORKDIR /app

COPY --from=builder /workspace/build/libs/*.jar app.jar

EXPOSE ${p.internalPort}

ENTRYPOINT ["java", "-jar", "app.jar"]
          `.trimStart();
        } else {
          dockerfile = `
FROM gradle:8.7-jdk17-jammy AS builder

WORKDIR /workspace

COPY . .

RUN gradle --no-daemon bootJar -x test

FROM ${runtime} AS runtime

WORKDIR /app

COPY --from=builder /workspace/build/libs/*.jar app.jar

EXPOSE ${p.internalPort}

ENTRYPOINT ["java", "-jar", "app.jar"]
          `.trimStart();
        }
      } else {
        dockerfile = `
FROM ${runtime} AS runtime

WORKDIR /app

COPY . .

EXPOSE ${p.internalPort}

CMD ["java", "-version"]
        `.trimStart();
      }
    } else if (p.type === "go-app") {
      dockerfile = `
FROM golang:1.22-alpine AS builder

WORKDIR /src

COPY . .

RUN go build -o app ./...

FROM alpine:3.19

WORKDIR /app

COPY --from=builder /src/app .

EXPOSE ${p.internalPort}

CMD ["./app"]
      `.trimStart();
    } else {
      dockerfile = `
FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci || npm install

COPY . .

EXPOSE ${p.internalPort}

CMD ["npm", "start"]
      `.trimStart();
    }

    await fs.promises.writeFile(
      dockerfileProdPath,
      dockerfile.trimStart() + "\n",
      "utf-8"
    );
  }

  const serviceName = "app";
  const workingDir = "/app";

  const prodCompose = `
services:
  ${serviceName}:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: vise_${p.name}_prod
    working_dir: ${workingDir}
    ports:
      - "${p.hostPort}:${p.internalPort}"
    restart: unless-stopped
  `.trimStart();

  const devCompose = `
services:
  ${serviceName}:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: vise_${p.name}_dev
    working_dir: ${workingDir}
    ports:
      - "${p.hostPort}:${p.internalPort}"
    restart: unless-stopped
  `.trimStart();

  await fs.promises.writeFile(composeProdPath, prodCompose + "\n", "utf-8");
  await fs.promises.writeFile(composeDevPath, devCompose + "\n", "utf-8");
}