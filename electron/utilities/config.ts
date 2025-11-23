import path from "node:path";
import { UTILITIES_DIR } from "../env.mjs";
import type { UtilityDef, UtilityId } from "../core/types.ts";

export const UTILITIES: UtilityDef[] = [
  {
    id: "nginx",
    name: "Nginx",
    description: "개발용 리버스 프록시 및 정적 파일 서버",
    ports: [{ name: "http", host: 19080, container: 80 }],
    containerName: "vise_util_nginx",
    hasDataVolume: false,
  },
  {
    id: "mariadb",
    name: "MariaDB",
    description: "개발용 MariaDB 데이터베이스",
    ports: [{ name: "mysql", host: 13306, container: 3306 }],
    containerName: "vise_util_mariadb",
    hasDataVolume: true,
  },
  {
    id: "redis",
    name: "Redis",
    description: "개발용 Redis 캐시/큐",
    ports: [{ name: "redis", host: 16379, container: 6379 }],
    containerName: "vise_util_redis",
    hasDataVolume: true,
  },
];

export function getUtilityDef(id: UtilityId): UtilityDef {
  const found = UTILITIES.find((u) => u.id === id);
  if (!found) throw new Error(`Unknown utility id: ${id}`);
  return found;
}

export function getUtilityDir(id: UtilityId): string {
  return path.join(UTILITIES_DIR, id);
}

export function getUtilityComposePath(id: UtilityId): string {
  return path.join(getUtilityDir(id), "docker-compose.yml");
}

export function getUtilityDataDir(id: UtilityId): string {
  return path.join(getUtilityDir(id), "data");
}

export function getUtilityConfigDir(id: UtilityId): string | null {
  const dir = getUtilityDir(id);
  if (id === "nginx") {
    return path.join(dir, "conf.d");
  }
  return null;
}

export function getUtilityHtmlDir(id: UtilityId): string | null {
  const dir = getUtilityDir(id);
  if (id === "nginx") {
    return path.join(dir, "html");
  }
  return null;
}