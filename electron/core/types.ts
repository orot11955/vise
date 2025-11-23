export type ProjectRuntimeType = "node-react" | "node-api" | "spring-boot" | "go-app";
export type ProjectStatus = "stopped" | "starting" | "running" | "stopping" | "building" | "error";
export type ComposeMode = "dev" | "prod";
export type JdkDistro = "temurin" | "corretto" | "zulu";
export type JavaVersion = 8 | 11 | 17 | 21;

export type ResolvedPort = {
  name: string;
  container: number;
  host: number;
};

export type StoredProject = {
  id: string;
  name: string;
  type: ProjectRuntimeType;
  path: string;
  hostPort: number;
  internalPort: number;
  lastStatus?: ProjectStatus;
  lastError?: string | null;
  lastRunMode?: ComposeMode;
};

export type ProjectView = {
  id: string;
  name: string;
  type: ProjectRuntimeType;
  path: string;
  configPath: string;
  status: ProjectStatus;
  lastBuildAt?: string;
  lastError?: string | null;
  resolvedPorts?: ResolvedPort[];
  runMode: ComposeMode;
};

export type CliResult = {
  command: string;
  args: string[];
  exitCode: number | null;
  stdout: string;
  stderr: string;
};

export type DockerEnvStatus = {
  platform: "darwin" | "win32" | "linux";
  hasBrew: boolean;
  hasDocker: boolean;
  hasColima: boolean;
  hasSocket: boolean;
  sockPath: string;
  canAutoInstall: boolean;

  hasWSL?: boolean;
  wslDefaultDistro?: string;
  hasWslEnv?: boolean;
};

export type InitDockerEnvResult = {
  success: boolean;
  errorCode?: string;
  message?: string;
};

export type PackageJson = {
  scripts?: Record<string, string>;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
  [key: string]: unknown;
};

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

export type UtilityDef = {
  id: UtilityId;
  name: string;
  description: string;
  ports: UtilityPort[];
  containerName: string;
  hasDataVolume: boolean;
};

export type UtilityPathKind =
  | "root"
  | "config"
  | "data"
  | "html"
  | "compose";


export type BuildProjectArtifactResult = {
  success: boolean;
  outputDir?: string;
  logs: string[];
  error?: string;
};

export type SaveArtifactResult = {
  success: boolean;
  message?: string;
  canceled?: boolean;
  savedPath?: string;
};