import { useState } from "react";
import type { ReactNode } from "react";
import styled from "styled-components";

type Placement = "top" | "bottom";

export interface TooltipProps {
  content: ReactNode;
  children: ReactNode;
  placement?: Placement;
  maxWidth?: number;
}

export function Tooltip({
  content,
  children,
  placement = "top",
  maxWidth = 240,
}: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Wrapper
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
      onFocus={() => setVisible(true)}
      onBlur={() => setVisible(false)}
      tabIndex={0}
    >
      {children}
      <Bubble
        $visible={visible}
        $placement={placement}
        $maxWidth={maxWidth}
      >
        {content}
      </Bubble>
    </Wrapper>
  );
}

const Wrapper = styled.span`
  position: relative;
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  outline: none;
`;

const Bubble = styled.div<{
  $visible: boolean;
  $placement: Placement;
  $maxWidth: number;
}>`
  position: absolute;
  z-index: 40;

  left: 50%;
  ${({ $placement }) =>
    $placement === "top"
      ? `
        bottom: 100%;
        transform: translate(-50%, -6px);
      `
      : `
        top: 100%;
        transform: translate(-50%, 6px);
      `}

  padding: 6px 8px;
  max-width: ${({ $maxWidth }) => $maxWidth}px;

  border-radius: ${({ theme }) => theme.radius.sm};
  background: rgba(15, 23, 42, 0.96);
  border: 1px solid rgba(148, 163, 184, 0.7);
  color: #f9fafb;

  font-size: 11px;
  line-height: 1.4;
  box-shadow: 0 8px 18px rgba(0, 0, 0, 0.35);

  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;

  opacity: ${({ $visible }) => ($visible ? 1 : 0)};
  pointer-events: none;
  transition: opacity 0.12s ease-out;
`;