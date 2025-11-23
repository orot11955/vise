import { ipcMain, shell } from "electron";
import type { UtilityId, UtilityPathKind } from "../core/types.ts";
import {
  listUtilities,
  startUtility,
  stopUtility,
  resetUtility,
  getUtilityLogs,
} from "../utilities/runtime.ts";
import {
  getUtilityDir,
  getUtilityDataDir,
  getUtilityConfigDir,
  getUtilityHtmlDir,
  getUtilityComposePath,
} from "../utilities/config.ts";

export function registerUtilityIpc() {
  ipcMain.handle("utils:get-all", async () => {
    return listUtilities();
  });

  ipcMain.handle("utils:start", async (_event, id: UtilityId) => {
    return startUtility(id);
  });

  ipcMain.handle("utils:stop", async (_event, id: UtilityId) => {
    return stopUtility(id);
  });

  ipcMain.handle("utils:reset", async (_event, id: UtilityId) => {
    return resetUtility(id);
  });

  ipcMain.handle(
    "utils:open-path",
    async (_event, id: UtilityId, kind: UtilityPathKind) => {
      let target: string | null = null;

      switch (kind) {
        case "root":
          target = getUtilityDir(id);
          break;
        case "data":
          target = getUtilityDataDir(id);
          break;
        case "config":
          target = getUtilityConfigDir(id);
          break;
        case "html":
          target = getUtilityHtmlDir(id);
          break;
        case "compose":
          target = getUtilityComposePath(id);
          break;
        default:
          target = null;
      }

      if (!target) {
        return {
          success: false,
          message: "해당 유틸에는 이 경로가 없습니다.",
        };
      }

      const result = await shell.openPath(target);
      if (result) {
        return {
          success: false,
          message: `경로를 열 수 없습니다.\n(${target})\n폴더가 아직 생성되지 않았을 수 있습니다.`,
        };
      }
      return { success: true };
    },
  );

  ipcMain.handle(
    "utils:get-logs",
    async (_event, { id, tail }: { id: UtilityId; tail?: number }) => {
      try {
        const result = await getUtilityLogs(id, tail ?? 200);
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
      } catch (e: unknown) {
        let message = "알 수 없는 오류가 발생했습니다.";

        if (e instanceof Error) {
          message = e.message;
        } else {
          message = String(e);
        }

        return {
          success: false,
          message,
        };
      }
    },
  );

}