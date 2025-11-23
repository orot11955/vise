export type ProjectRuntimeType =
  | "node-react"
  | "node-api"
  | "spring-boot"
  | "go-app";

export type ProjectStatus =
  | "stopped"
  | "starting"
  | "running"
  | "stopping"
  | "building"
  | "error";

export interface ProjectPortConfig {
  name: string;
  container: number;
  preferredHost: number;
  autoRemap?: boolean;
}

export interface ResolvedPort {
  name: string;
  container: number;
  host: number;
}

export interface ProjectMeta {
  id: string;
  name: string;
  type: ProjectRuntimeType;
  path: string;
}

export type ProjectState = {
  id: string;
  name: string;
  type: ProjectRuntimeType;
  path: string;
  configPath: string;
  status: ProjectStatus;
  lastError?: string | null;
  resolvedPorts?: ResolvedPort[];
  runMode: "dev" | "prod";
};