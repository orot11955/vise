import styled, { css } from "styled-components";

export type BadgeTone = "success" | "warning" | "danger" | "neutral";

export const Pill = styled.span<{
  $tone?: BadgeTone;
}>`
  display: inline-flex;
  align-items: center;
  justify-content: center;

  padding: 2px 8px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;

  ${({ $tone = "neutral", theme }) => {
    switch ($tone) {
      case "success":
        return css`
          border: 1px solid ${theme.colors.success};
          color: ${theme.colors.success};
          background: ${theme.colors.successBg};
        `;
      case "warning":
        return css`
          border: 1px solid ${theme.colors.warning};
          color: ${theme.colors.warning};
          background: ${theme.colors.warningBg};
        `;
      case "danger":
        return css`
          border: 1px solid ${theme.colors.danger};
          color: ${theme.colors.danger};
          background: ${theme.colors.dangerBg};
        `;
      case "neutral":
      default:
        return css`
          border: 1px solid ${theme.colors.borderLight};
          color: ${theme.colors.textDim};
          background: ${theme.colors.surfaceSoft};
        `;
    }
  }}
`;