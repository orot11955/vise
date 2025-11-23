import path from "node:path";
import * as fs from "node:fs";
import { ipcMain, dialog, BrowserWindow } from "electron";
import {
  WORKBENCH_ROOT,
} from "../env.mjs";
import { ensureDir, sleep } from "../core/processUtils.ts";
import { allocatePort, loadProjects, saveProjects } from "../projects/store.ts";
import { detectProjectRuntime, getDefaultInternalPort } from "../projects/runtimeDetect.ts";
import type { CliResult, ComposeMode, ProjectStatus, StoredProject } from "../core/types.ts";
import { randomUUID } from "node:crypto";
import { generateDockerFiles } from "../docker/files.ts";
import { buildProjectView } from "../projects/view.ts";
import { inspectContainerStatus, runDockerCompose } from "../docker/compose.ts";
import { buildProjectArtifact, zipDirectory } from "../docker/build.ts";

export function registerProjectIpc(getMainWindow: () => BrowserWindow | null) {
  const mainWindow = getMainWindow()

  ipcMain.handle("import-project", async () => {
    if (!mainWindow) {
      throw new Error("mainWindow가 없습니다.");
    }

    const { canceled, filePaths } = await dialog.showOpenDialog(mainWindow, {
      title: "가져올 프로젝트 폴더 선택",
      properties: ["openDirectory"],
    });

    if (canceled || filePaths.length === 0) {
      return { success: false, errorCode: "CANCELED" as const };
    }

    const srcPath = filePaths[0];
    const name = path.basename(srcPath);

    await ensureDir(WORKBENCH_ROOT);
    const destPath = path.join(WORKBENCH_ROOT, name);

    if (fs.existsSync(destPath)) {
      return {
        success: false,
        errorCode: "ALREADY_EXISTS" as const,
        message: `이미 같은 이름의 프로젝트가 있습니다: ${destPath}`,
      };
    }

    await fs.promises.cp(srcPath, destPath, { recursive: true });

    const projects = await loadProjects();
    const usedPorts = projects.map((p) => p.hostPort);
    const hostPort = allocatePort(usedPorts);

    const runtime = await detectProjectRuntime(destPath);
    const internalPort = getDefaultInternalPort(runtime);

    const stored: StoredProject = {
      id: randomUUID(),
      name,
      type: runtime,
      path: destPath,
      hostPort,
      internalPort,
      lastStatus: "stopped",
      lastError: null,
      lastRunMode: "prod",
    };

    await generateDockerFiles(stored);

    projects.push(stored);
    await saveProjects(projects);

    const view = await buildProjectView(stored);

    return {
      success: true,
      project: view,
    };
  });

  ipcMain.handle("get-projects", async () => {
    const projects = await loadProjects();
    const views = await Promise.all(projects.map(buildProjectView));

    projects.forEach((p, idx) => {
      p.lastStatus = views[idx].status;
      p.lastRunMode = views[idx].runMode;
    });
    await saveProjects(projects);

    return { success: true, projects: views };
  });

  ipcMain.handle("start-project", async (_event, projectId: string) => {
    const projects = await loadProjects();
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx === -1) {
      return { success: false, message: "프로젝트를 찾을 수 없습니다." };
    }
    const target = projects[idx];

    await generateDockerFiles(target);

    const result = await runDockerCompose(target, ["up", "-d"], "prod");

    let status: ProjectStatus = "error";
    let errorMsg: string | null = null;

    if (result.exitCode === 0) {
      status = await inspectContainerStatus(target, "prod");

      if (status === "running") {
        await sleep(2000);
        const statusAfter = await inspectContainerStatus(target, "prod");

        if (statusAfter !== "running") {
          status = "error";
          errorMsg = "컨테이너가 실행 직후 종료되었습니다.";
        }
      } else if (status === "stopped" || status === "error") {
        errorMsg = "컨테이너가 실행 이후 곧바로 종료된 것으로 보입니다.";
      }
    } else {
      errorMsg = result.stderr || "docker compose up 실패";
    }

    projects[idx] = {
      ...target,
      lastStatus: status,
      lastError: errorMsg,
      lastRunMode: "prod",
    };
    await saveProjects(projects);

    return {
      success: status === "running",
      message: errorMsg ?? result.stdout ?? undefined,
      status,
    };
  });

  ipcMain.handle("start-project-dev", async (_event, projectId: string) => {
    const projects = await loadProjects();
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx === -1) {
      return { success: false, message: "프로젝트를 찾을 수 없습니다." };
    }
    const target = projects[idx];

    await generateDockerFiles(target);

    const result = await runDockerCompose(target, ["up", "-d"], "dev");

    let status: ProjectStatus = "error";
    let errorMsg: string | null = null;

    if (result.exitCode === 0) {
      status = await inspectContainerStatus(target, "dev");

      if (status === "running") {
        await sleep(2000);
        const statusAfter = await inspectContainerStatus(target, "dev");
        if (statusAfter !== "running") {
          status = "error";
          errorMsg = "Dev 컨테이너가 실행 직후 종료되었습니다.";
        }
      } else if (status === "stopped" || status === "error") {
        errorMsg = "Dev 컨테이너가 실행 이후 곧바로 종료된 것으로 보입니다.";
      }
    } else {
      errorMsg = result.stderr || "docker compose (dev) up 실패";
    }

    projects[idx] = {
      ...target,
      lastStatus: status,
      lastError: errorMsg,
      lastRunMode: "dev",
    };
    await saveProjects(projects);

    return {
      success: status === "running",
      message: errorMsg ?? result.stdout ?? undefined,
      status,
    };
  });

  ipcMain.handle("stop-project", async (_event, projectId: string) => {
    const projects = await loadProjects();
    const idx = projects.findIndex((p) => p.id === projectId);
    if (idx === -1) {
      return { success: false, message: "프로젝트를 찾을 수 없습니다." };
    }
    const target = projects[idx];

    let resultProd: CliResult | null = null;

    try {
      await runDockerCompose(target, ["down"], "dev");
    } catch (e) {
      console.error("[stop-project] dev down 실패:", e);
    }

    try {
      resultProd = await runDockerCompose(target, ["down"], "prod");
    } catch (e) {
      console.error("[stop-project] prod down 실패:", e);
    }

    const success = !resultProd || resultProd.exitCode === 0;
    const status: ProjectStatus = success ? "stopped" : "error";
    const errorMsg =
      !resultProd || resultProd.exitCode === 0
        ? null
        : resultProd.stderr || "docker compose down 실패";

    projects[idx] = {
      ...target,
      lastStatus: status,
      lastError: errorMsg,
    };
    await saveProjects(projects);

    return {
      success,
      message: errorMsg ?? resultProd?.stdout ?? undefined,
      status,
    };
  });

  ipcMain.handle("delete-project", async (_event, projectId: string) => {
    const projects = await loadProjects();
    const idx = projects.findIndex((p) => p.id === projectId);

    if (idx === -1) {
      return { success: false, message: "프로젝트를 찾을 수 없습니다." };
    }

    const target = projects[idx];

    try {
      await runDockerCompose(target, ["down", "--rmi", "local", "-v"], "dev").catch(
        () => { }
      );
      await runDockerCompose(target, ["down", "--rmi", "local", "-v"], "prod").catch(
        () => { }
      );
    } catch (e) {
      console.error("[delete-project] docker-compose down 실패:", e);
    }

    try {
      await fs.promises.rm(target.path, { recursive: true, force: true });
    } catch (e) {
      console.error("[delete-project] 프로젝트 디렉터리 삭제 실패:", e);
      return {
        success: false,
        message:
          (e as Error)?.message ??
          "프로젝트 디렉터리 삭제 중 오류가 발생했습니다.",
      };
    }

    projects.splice(idx, 1);
    await saveProjects(projects);

    return {
      success: true,
      message: "프로젝트가 삭제되었습니다.",
    };
  });

  ipcMain.handle(
    "get-project-logs",
    async (
      _event,
      {
        projectId,
        mode,
        tail,
      }: { projectId: string; mode?: ComposeMode; tail?: number },
    ) => {
      const projects = await loadProjects();
      const target = projects.find((p) => p.id === projectId);

      if (!target) {
        return {
          success: false,
          message: "프로젝트를 찾을 수 없습니다.",
        };
      }

      const composeMode: ComposeMode = mode ?? (target.lastRunMode ?? "prod");
      const args = ["logs", "--tail", String(tail ?? 200)];

      const result = await runDockerCompose(target, args, composeMode);

      if (result.exitCode === 0) {
        return {
          success: true,
          logs: result.stdout,
        };
      }

      return {
        success: false,
        logs: result.stdout,
        message: result.stderr || "docker compose logs 실패",
      };
    },
  );

  ipcMain.handle("build-project-artifact", async (_event, projectId: string) => {
    const projects = await loadProjects();
    const project = projects.find((p) => p.id === projectId);
    if (!project) {
      return { success: false, message: "프로젝트를 찾을 수 없습니다." };
    }

    const result = await buildProjectArtifact(project);

    if (!result.success || !result.artifactPath) {
      return result;
    }

    try {
      const stat = await fs.promises.stat(result.artifactPath);
      if (!stat.isDirectory()) {
        return result;
      }

      const artifactDir = path.dirname(result.artifactPath);
      const zipName = `${project.name}-build.zip`;
      const zipPath = path.join(artifactDir, zipName);

      await zipDirectory(result.artifactPath, zipPath);

      return {
        ...result,
        artifactPath: zipPath,
        message:
          result.message ??
          `"${project.name}" 빌드 결과를 ZIP 파일로 압축했습니다.\n${zipPath}`,
      };
    } catch (e) {
      console.error("[vise] zip build artifact error:", e);
      return result;
    }
  });


  ipcMain.handle(
    "save-build-artifact",
    async (event, artifactPath: string) => {
      try {
        const win = BrowserWindow.fromWebContents(event.sender);

        if (!artifactPath) {
          return { success: false, message: "저장할 파일이 없습니다." };
        }

        const dialogOptions: Electron.SaveDialogOptions = {
          title: "빌드 결과 다운로드",
          defaultPath: path.basename(artifactPath),
        };

        const { canceled, filePath } = win
          ? await dialog.showSaveDialog(win, dialogOptions)
          : await dialog.showSaveDialog(dialogOptions);

        if (canceled || !filePath) {
          return { success: false, canceled: true };
        }

        await fs.promises.copyFile(artifactPath, filePath);

        return {
          success: true,
          savedPath: filePath,
        };
      } catch (e) {
        console.error("[vise] save-build-artifact error:", e);

        const message =
          e instanceof Error ? e.message : typeof e === "string" ? e : String(e);

        return {
          success: false,
          message,
        };
      }
    }
  );
}