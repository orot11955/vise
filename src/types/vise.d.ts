export { };

import type { ProjectState, ProjectStatus, ResolvedPort } from "../shared/types/project";
import type { UtilityState, UtilityId } from "../shared/types/utilities";
import type { DockerEnvStatus, InitDockerEnvResult } from "../shared/types/docker";

export type CliResult = {
  command: string;
  args: string[];
  exitCode: number | null;
  stdout: string;
  stderr: string;
};

export type LoadProjectResult = {
  id: string;
  name: string;
  path: string;
  type: string;
  configPath: string;
};

export type StartProjectDevResult = {
  success: boolean;
  message?: string;
  resolvedPorts?: ResolvedPort[];
};

export type StopProjectDevResult = {
  success: boolean;
  message?: string;
};

export type BuildProjectResult = {
  success: boolean;
  message?: string;
  finishedAt?: string;
};

export type ImportProjectResult = {
  success: boolean;
  errorCode?: "CANCELED" | "ALREADY_EXISTS" | string;
  message?: string;
  project?: ProjectState;
};

export type GetProjectsResult = {
  success: boolean;
  projects: ProjectState[];
};

export type StartStopProjectResult = {
  success: boolean;
  message?: string;
  status?: ProjectStatus;
  result?: CliResult;
};

export type DeleteProjectResult = {
  success: boolean;
  message?: string;
};

export type BuildArtifactResult = {
  success: boolean;
  message?: string;
  artifactPath?: string;
  type?: ProjectState["type"] | string;
  outputDir?: string;
  logs: string[];
};

export type AppEnv = {
  workbenchRoot: string;
  logLevel: string;
  isDev: boolean;
};

interface ViseAPI {
  closeWindow: () => void;

  runCli: (name: string, args?: string[]) => Promise<CliResult>;

  checkDockerEnv: () => Promise<DockerEnvStatus>;

  initDockerEnv: () => Promise<InitDockerEnvResult>;

  onInitDockerEnvLog?: (cb: (log: string) => void) => void;

  onDockerStateChanged?: (cb: (payload: { hasSocket: boolean }) => void) => void;

  importProject: () => Promise<ImportProjectResult>;

  getProjects: () => Promise<GetProjectsResult>;

  startProject: (projectId: string, mode?: "dev" | "prod") => Promise<StartStopProjectResult>;

  stopProject: (projectId: string) => Promise<StartStopProjectResult>;

  buildProjectArtifact: (projectId: string) => Promise<BuildArtifactResult>;

  deleteProject: (projectId: string) => Promise<DeleteProjectResult>;

  selectAndLoadProject?: () => Promise<LoadProjectResult | null>;

  startProjectDev?: (projectId: string) => Promise<StartProjectDevResult>;

  stopProjectDev?: (projectId: string) => Promise<StopProjectDevResult>;

  buildProject?: (projectId: string) => Promise<BuildProjectResult>;

  onProjectLog?: (cb: (payload: { projectId: string; line: string }) => void) => void;

  onProjectStatusChanged?: (
    cb: (payload: { projectId: string; status: ProjectStatus; error?: string }) => void
  ) => void;

  getUtilities: () => Promise<UtilityState[]>;

  startUtility: (id: UtilityId) => Promise<{ success: boolean; message?: string }>;

  stopUtility: (id: UtilityId) => Promise<{ success: boolean; message?: string }>;

  resetUtility: (id: UtilityId) => Promise<{ success: boolean; message?: string }>;

  openUtilityPath: (
    id: UtilityId,
    kind: UtilityPathKind,
  ) => Promise<{ success: boolean; message?: string }>;

  getProjectLogs: (
    projectId: string,
    options?: { mode?: "dev" | "prod"; tail?: number },
  ) => Promise<LogsResult>;

  getUtilityLogs: (
    id: UtilityId,
    options?: { tail?: number },
  ) => Promise<LogsResult>;

  buildProjectArtifact(id: string): Promise<BuildResult>;

  saveBuildArtifact(artifactPath: string): Promise<SaveArtifactResult>;

  getEnv: () => Promise<AppEnv>;
}

declare global {
  interface Window {
    vise: ViseAPI;
  }
}