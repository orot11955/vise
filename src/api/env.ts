export type AppEnv = {
  workbenchRoot: string;
  logLevel: string;
  isDev: boolean;
};

export async function fetchAppEnv(): Promise<AppEnv> {
  const fallback: AppEnv = {
    workbenchRoot: import.meta.env.VITE_VISE_WORKBENCH_ROOT ?? "",
    logLevel: import.meta.env.VITE_VISE_LOG_LEVEL ?? "info",
    isDev: import.meta.env.MODE === "development",
  };

  if (!window.vise?.getEnv) return fallback;

  try {
    const env = await window.vise.getEnv();
    return { ...fallback, ...env };
  } catch {
    return fallback;
  }
}