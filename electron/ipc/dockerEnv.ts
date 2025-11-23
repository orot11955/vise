import { ipcMain } from "electron";
import { checkDockerEnvMac, checkDockerEnvWindows } from "../dockerEnv/check.ts";
import { initDockerEnvMac, initDockerEnvWindows } from "../dockerEnv/init.ts";
import type { DockerEnvStatus, InitDockerEnvResult } from "../core/types.ts";

export function registerDockerEnvIpc() {
  ipcMain.handle("check-docker-env", async () => {
    if (process.platform === "darwin") {
      return await checkDockerEnvMac();
    }
    if (process.platform === "win32") {
      return await checkDockerEnvWindows();
    }

    return {
      platform: "linux",
      hasBrew: false,
      hasDocker: false,
      hasColima: false,
      hasSocket: false,
      sockPath: "",
      canAutoInstall: false,
      hasWSL: false,
      wslDefaultDistro: undefined,
      hasWslEnv: false,
    } satisfies DockerEnvStatus;
  });

  ipcMain.handle("init-docker-env", async () => {
    if (process.platform === "darwin") {
      return await initDockerEnvMac();
    }
    if (process.platform === "win32") {
      return await initDockerEnvWindows();
    }

    return {
      success: false,
      errorCode: "UNSUPPORTED_PLATFORM",
      message: "현재 플랫폼에서는 Docker 자동 설치를 지원하지 않습니다.",
    } as InitDockerEnvResult;
  });
}