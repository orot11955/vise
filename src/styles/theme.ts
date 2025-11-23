export const appTheme = {
  colors: {
    bg: "#0d0d0e",
    surface: "#1a1a1c",
    border: "#3b3b3d",
    borderLight: "#555558",
    text: "#e5e5e5",
    textDim: "#b5b5b5",
    accent: "#ff8f22",
    accentBg: "rgba(22, 163, 74, 0.15)",
    accentHover: "#ffa949",
    success: "#16a34a",
    successBg: "rgba(22, 163, 74, 0.15)",
    danger: "#ef4444",
    dangerBg: "rgba(239, 68, 68, 0.15)",
    bgSubtle: "rgba(255, 255, 255, 0.06)",
    surfaceSoft: "rgba(255, 255, 255, 0.03)",
    warning: "#eab308",
    warningBg: "rgba(234, 179, 8, 0.18)",
    dangerHover: "#f87171",
  },
  radius: {
    xs: "3px",
    sm: "6px",
    md: "10px",
    lg: "16px",
    xl: "20px",
  },
  shadow: {
    card: "0 0 8px rgba(0,0,0,0.2)",
  },
  font: {
    size: {
      xs: "10px",
      sm: "12px",
      base: "14px",
      md: "16px",
      lg: "18px",
    },
    weight: {
      normal: 400,
      medium: 500,
      semibold: 600,
      bold: 600,
    },
  },
} as const;

export type AppTheme = typeof appTheme;