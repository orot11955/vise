import * as fs from "node:fs";
import path from "node:path";
import type { UtilityId } from "../core/types.ts";
import {
  getUtilityDef,
  getUtilityDir,
  getUtilityComposePath,
  getUtilityDataDir,
} from "./config.ts";

function ensureDirSync(p: string) {
  if (!fs.existsSync(p)) {
    fs.mkdirSync(p, { recursive: true });
  }
}

export async function ensureUtilityFiles(id: UtilityId) {
  const def = getUtilityDef(id);
  const dir = getUtilityDir(id);

  ensureDirSync(dir);

  const composePath = getUtilityComposePath(id);
  if (!fs.existsSync(composePath)) {
    let yaml = "";

    if (id === "nginx") {
      const confDir = path.join(dir, "conf.d");
      const htmlDir = path.join(dir, "html");
      ensureDirSync(confDir);
      ensureDirSync(htmlDir);

      const defaultConf = path.join(confDir, "default.conf");
      if (!fs.existsSync(defaultConf)) {
        fs.writeFileSync(
          defaultConf,
          `
server {
  listen 80;
  server_name localhost;

  root /usr/share/nginx/html;
  index index.html;
}
`.trimStart(),
          "utf8",
        );
      }

      const indexHtml = path.join(htmlDir, "index.html");
      if (!fs.existsSync(indexHtml)) {
        fs.writeFileSync(
          indexHtml,
          "<h1>vise nginx util</h1>",
          "utf8",
        );
      }

      yaml = `
services:
  nginx:
    image: nginx:1.27-alpine
    container_name: ${def.containerName}
    ports:
      - "${def.ports[0].host}:${def.ports[0].container}"
    volumes:
      - ./conf.d:/etc/nginx/conf.d
      - ./html:/usr/share/nginx/html
`.trimStart();
    } else if (id === "mariadb") {
      ensureDirSync(getUtilityDataDir(id));

      yaml = `
services:
  mariadb:
    image: mariadb:11
    container_name: ${def.containerName}
    environment:
      - MARIADB_ROOT_PASSWORD=vise
      - MARIADB_DATABASE=dev
      - MARIADB_USER=dev
      - MARIADB_PASSWORD=dev
    ports:
      - "${def.ports[0].host}:${def.ports[0].container}"
    volumes:
      - ./data:/var/lib/mysql
`.trimStart();
    } else if (id === "redis") {
      ensureDirSync(getUtilityDataDir(id));

      yaml = `
services:
  redis:
    image: redis:7-alpine
    container_name: ${def.containerName}
    command: ["redis-server", "--appendonly", "yes"]
    ports:
      - "${def.ports[0].host}:${def.ports[0].container}"
    volumes:
      - ./data:/data
`.trimStart();
    }

    fs.writeFileSync(composePath, yaml, "utf8");
  }
}