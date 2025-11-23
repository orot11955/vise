export const APP_MODE = import.meta.env.MODE;
export const VISE_ENV = import.meta.env.VITE_VISE_ENV ?? APP_MODE;
export const IS_DEV = APP_MODE === "development";
export const IS_PROD = APP_MODE === "production";

export const LOG_LEVEL =
  import.meta.env.VITE_VISE_LOG_LEVEL ?? (IS_DEV ? "debug" : "info");

export const WORKBENCH_ROOT =
  import.meta.env.VITE_VISE_WORKBENCH_ROOT ?? "";