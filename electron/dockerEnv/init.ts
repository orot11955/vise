import { commandExists, runScript } from "../core/processUtils.ts";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import type { InitDockerEnvResult } from "../core/types.ts";
import { getWslStatus } from "./check.ts";

const execFileAsync = promisify(execFile);

export async function initDockerEnvMac(): Promise<InitDockerEnvResult> {
  const hasBrew = await commandExists("brew");
  if (!hasBrew) {
    const brewInstallScript = `
      set -e

      echo "[vise] Homebrew not found. Installing Homebrew..."

      NONINTERACTIVE=1 /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"

      if [ -d "/opt/homebrew/bin" ]; then
        echo 'eval "$(/opt/homebrew/bin/brew shellenv)"' >> ~/.zprofile || true
        eval "$(/opt/homebrew/bin/brew shellenv)"
      elif [ -d "/usr/local/Homebrew/bin" ]; then
        echo 'eval "$(/usr/local/Homebrew/bin/brew shellenv)"' >> ~/.zprofile || true
        eval "$(/usr/local/Homebrew/bin/brew shellenv)"
      fi

      echo "[vise] Homebrew installation finished."
    `;

    try {
      await runScript(brewInstallScript, "init-docker-env-log");
    } catch (e: unknown) {
      const err = e instanceof Error ? e : new Error(String(e));
      console.error(err);
      return {
        success: false,
        errorCode: "BREW_INSTALL_FAILED",
        message:
          "Homebrew 설치 중 오류가 발생했습니다. 네트워크 상태를 확인한 뒤 다시 시도해주세요.",
      };
    }
  }

  const mainScript = `
    set -e

    if [ -d "/opt/homebrew/bin" ]; then
      eval "$(/opt/homebrew/bin/brew shellenv)"
    elif [ -d "/usr/local/Homebrew/bin" ]; then
      eval "$(/usr/local/Homebrew/bin/brew shellenv)"
    fi

    echo "[vise] Checking docker..."
    if ! command -v docker >/dev/null 2>&1; then
      echo "[vise] Installing docker docker-compose..."
      brew install docker docker-compose
    else
      echo "[vise] docker already installed."
    fi

    echo "[vise] Checking colima..."
    if ! command -v colima >/dev/null 2>&1; then
      echo "[vise] Installing colima..."
      brew install colima
    else
      echo "[vise] colima already installed."
    fi

    echo "[vise] Starting colima..."
    colima start --cpu 2 --memory 4 || colima start

    echo "[vise] Docker env init done."
  `;

  try {
    await runScript(mainScript, "init-docker-env-log");
    return { success: true };
  } catch (e: unknown) {
    const err = e instanceof Error ? e : new Error(String(e));
    console.error(err);
    return {
      success: false,
      errorCode: "INIT_SCRIPT_FAILED",
      message: "docker/colima 설치 또는 기동 중 오류가 발생했습니다.",
    };
  }
}

export async function initDockerEnvWindows(): Promise<InitDockerEnvResult> {
  const wsl = await getWslStatus();

  if (!wsl.hasWSL) {
    try {
      await execFileAsync("wsl", ["--install", "-d", "Ubuntu-22.04"]);
      return {
        success: false,
        errorCode: "WSL_REBOOT_REQUIRED",
        message:
          "WSL과 Ubuntu-22.04를 설치했습니다. Windows를 재부팅한 후 다시 vise-app을 실행해주세요.",
      };
    } catch (e: unknown) {
      const err = e instanceof Error ? e : new Error(String(e));
      return {
        success: false,
        errorCode: "WSL_INSTALL_FAILED",
        message: `WSL 설치 명령이 실패했습니다: ${err.message}`,
      };
    }
  }

  if (!wsl.wslDefaultDistro) {
    return {
      success: false,
      errorCode: "NO_WSL_DISTRO",
      message:
        "WSL 배포판이 감지되지 않았습니다. 'wsl --install -d Ubuntu-22.04'를 먼저 실행해주세요.",
    };
  }

  const setupScript = `
    set -e
    sudo apt-get update
    sudo apt-get install -y \
      build-essential git curl wget ca-certificates \
      unzip zip tar htop tmux jq

    curl -fsSL https://get.docker.com | sh
    sudo usermod -aG docker "$USER"

    echo "OK"
  `.replace(/\n/g, " ");

  try {
    const { stdout } = await execFileAsync("wsl", [
      "-d",
      wsl.wslDefaultDistro,
      "--",
      "sh",
      "-lc",
      setupScript,
    ]);

    const ok = stdout.includes("OK");
    if (!ok) {
      return {
        success: false,
        errorCode: "WSL_ENV_INCOMPLETE",
        message:
          "WSL 내부 환경 설치가 완료되지 않았습니다. 로그를 확인해주세요.",
      };
    }

    return {
      success: true,
      message:
        "WSL 내부 개발 환경 설치를 완료했습니다. 터미널 재로그인 후 사용하세요.",
    };
  } catch (e: unknown) {
    const err = e instanceof Error ? e : new Error(String(e));
    return {
      success: false,
      errorCode: "WSL_ENV_FAILED",
      message: `WSL 내부 설치 중 오류가 발생했습니다: ${err.message}`,
    };
  }
}