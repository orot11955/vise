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

export type DockerSystemDfRow = {
  Active: string;
  Reclaimable: string;
  Size: string;
  TotalCount: string;
  Type: string;
};

export type DockerPsRow = {
  ID: string;
  Image: string;
  Command: string;
  CreatedAt: string;
  RunningFor: string;
  Ports: string;
  Status: string;
  Size: string;
  Names: string;
  Labels?: string;
};

export type DockerStatsRow = {
  Container: string;
  Name: string;
  CPUPerc: string;
  MemUsage: string;
  MemPerc: string;
  NetIO: string;
  BlockIO: string;
  PIDs: string;
};

export type DockerImageRow = {
  ID: string;
  Repository: string;
  Tag: string;
  Digest?: string;
  CreatedSince: string;
  Size: string;
};

export type DockerNetworkRow = {
  ID: string;
  Name: string;
  Driver: string;
  Scope: string;
};