export type UtilityId = "nginx" | "mariadb" | "redis";

export type UtilityStatus =
  | "stopped"
  | "starting"
  | "running"
  | "stopping"
  | "error";

export type UtilityPort = {
  name: string;
  host: number;
  container: number;
};

export type UtilityState = {
  id: UtilityId;
  name: string;
  description: string;
  status: UtilityStatus;
  ports: UtilityPort[];
};

export type UtilityPathKind =
  | "root"
  | "config"
  | "data"
  | "html"
  | "compose";