import styled, { css } from "styled-components";

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
type ButtonSize = "sm" | "md";

interface BaseButtonProps {
  $variant?: ButtonVariant;
  $size?: ButtonSize;
  $iconOnly?: boolean;
}

const variantStyles = {
  primary: css`
    background: ${({ theme }) => theme.colors.accent};
    color: #000;
    border: 1px solid ${({ theme }) => theme.colors.accent};
    &:hover {
      background: ${({ theme }) => theme.colors.accentHover};
    }
    &:disabled {
      opacity: 0.6;
    }
  `,
  secondary: css`
    background: ${({ theme }) => theme.colors.surface};
    color: ${({ theme }) => theme.colors.text};
    border: 1px solid ${({ theme }) => theme.colors.border};
    &:hover {
      border-color: ${({ theme }) => theme.colors.accent};
      color: ${({ theme }) => theme.colors.accent};
    }
    &:disabled {
      opacity: 0.5;
    }
  `,
  ghost: css`
    background: transparent;
    color: ${({ theme }) => theme.colors.textDim};
    border: 1px solid ${({ theme }) => theme.colors.borderLight};
    &:hover {
      background: ${({ theme }) => theme.colors.surfaceSoft};
    }
    &:disabled {
      opacity: 0.4;
    }
  `,
  danger: css`
    background: ${({ theme }) => theme.colors.danger};
    color: #fff;
    border: 1px solid ${({ theme }) => theme.colors.danger};
    &:hover {
      background: ${({ theme }) => theme.colors.dangerHover};
    }
    &:disabled {
      opacity: 0.6;
    }
  `,
};

const sizeStyles = {
  sm: css`
    padding: 4px 10px;
    font-size: 11px;
  `,
  md: css`
    padding: 6px 14px;
    font-size: 13px;
  `,
};

export const Button = styled.button<BaseButtonProps>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;

  border-radius: ${({ theme }) => theme.radius.md};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  cursor: pointer;
  transition: 0.2s;
  border: 1px solid transparent;
  outline: none;

  ${({ $size = "md" }) => sizeStyles[$size]};
  ${({ $variant = "primary" }) => variantStyles[$variant]};

  ${({ $iconOnly }) =>
    $iconOnly &&
    css`
      padding: 4px;
      border-radius: 999px;
    `}
`;

export const IconButton = styled(Button).attrs({
  $variant: "ghost",
  $size: "sm",
})`
  padding: 4px;
  border-radius: 999px;
`;