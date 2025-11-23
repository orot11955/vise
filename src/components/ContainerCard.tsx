import React, { useState, useRef, useEffect } from "react";
import styled from "styled-components";
import { Card as BaseCard } from "./ui/Card";
import { Pill } from "./ui/Badge";
import RA from "../assets/right-arrow.svg";
import DA from "../assets/down-arrow.svg";

export type PortInfo = {
  name: string;
  host: number | string;
  container: number | string;
};

export type LogsFetchResult = {
  success: boolean;
  logs?: string;
  message?: string;
};

export type LogsFetcher = () => Promise<LogsFetchResult>;

export type StatusTone = "neutral" | "success" | "warning" | "danger";

export interface ContainerCardProps {
  title: string;
  subtitle?: string;
  typeLabel?: string;

  statusLabel: string;
  statusTone: StatusTone;

  ports?: PortInfo[];

  connectionInfo?: React.ReactNode;

  bodyChildren?: React.ReactNode;

  logsFetcher?: LogsFetcher;

  mainActions?: React.ReactNode;

  fileActions?: React.ReactNode;
}

export function ContainerCard({
  title,
  subtitle,
  typeLabel,
  statusLabel,
  statusTone,
  ports,
  connectionInfo,
  bodyChildren,
  logsFetcher,
  mainActions,
  fileActions,
}: ContainerCardProps) {
  const [logsOpen, setLogsOpen] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logsValue, setLogsValue] = useState<string | null>(null);
  const [logsError, setLogsError] = useState<string | null>(null);

  const logsRef = useRef<HTMLPreElement | null>(null);
  const hasLogs = !!logsFetcher;

  // 🔁 열려 있을 때만 2초마다 로그 폴링 (깜빡임 없이)
  useEffect(() => {
    if (!logsFetcher || !logsOpen) return;

    let cancelled = false;

    const fetchLogs = async () => {
      if (!logsFetcher) return;
      // 초기 1회만 로딩 표시
      if (logsValue == null) setLogsLoading(true);
      setLogsError(null);

      try {
        const res = await logsFetcher();
        if (cancelled) return;

        if (!res.success) {
          setLogsError(res.message || "로그를 가져오지 못했습니다.");
          if (res.logs !== undefined) {
            setLogsValue(res.logs);
          }
        } else {
          setLogsValue(res.logs ?? "");
        }
      } catch (e: unknown) {
        if (cancelled) return;
        setLogsError(e instanceof Error ? e.message : String(e));
      } finally {
        if (!cancelled && logsValue == null) {
          setLogsLoading(false);
        }
      }
    };

    void fetchLogs(); // 처음 한 번

    const id = window.setInterval(() => {
      void fetchLogs(); // 이후에는 조용히 내용만 갈아끼움
    }, 2000);

    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
    // logsValue는 의도적으로 deps에 넣지 않음 (초기 로딩 판단용으로만 사용)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [logsOpen, logsFetcher]);

  // ⬇ 로그가 바뀔 때마다 항상 맨 아래로 스크롤
  useEffect(() => {
    if (logsOpen && logsRef.current) {
      logsRef.current.scrollTop = logsRef.current.scrollHeight;
    }
  }, [logsOpen, logsValue]);

  const handleToggleLogs = () => {
    setLogsOpen((prev) => !prev);
  };

  const chevron = logsOpen ? <Arrow src={DA} /> : <Arrow src={RA} />;

  return (
    <CardRoot>
      <Header>
        <div>
          <Name>{title}</Name>
          {subtitle && <SubName>{subtitle}</SubName>}
        </div>
        <HeaderRight>
          {typeLabel && <TypeBadge>{typeLabel}</TypeBadge>}
          <StatusBadge $tone={statusTone}>{statusLabel}</StatusBadge>
        </HeaderRight>
      </Header>

      <Body>
        {bodyChildren}

        {ports && ports.length > 0 && (
          <PortsRow>
            {ports.map((p) => (
              <PortPill key={p.name}>
                {p.name}: {p.host} → {p.container}
              </PortPill>
            ))}
          </PortsRow>
        )}

        {connectionInfo}
      </Body>

      {(mainActions || fileActions) && (
        <Footer>
          <FooterMain>{mainActions}</FooterMain>
          <FooterRight>{fileActions}</FooterRight>
        </Footer>
      )}

      {hasLogs && (
        <LogsSection>
          <LogsHeaderRow>
            <ChevronButton type="button" onClick={handleToggleLogs}>
              {chevron}
            </ChevronButton>
          </LogsHeaderRow>

          {logsOpen && (
            <StableLogsWrapper>
              <LogsBox ref={logsRef}>
                {logsLoading && logsValue == null
                  ? "불러오는 중..."
                  : logsError
                    ? logsError
                    : logsValue && logsValue.length > 0
                      ? logsValue
                      : "표시할 로그가 없습니다."}
              </LogsBox>
            </StableLogsWrapper>
          )}
        </LogsSection>
      )}
    </CardRoot>
  );
}

const CardRoot = styled(BaseCard)`
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 16px;
`;

const Header = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 12px;
`;

const HeaderRight = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const Name = styled.div`
  font-size: 15px;
  font-weight: 600;
`;

const SubName = styled.div`
  margin-top: 2px;
  font-size: 13px;
  color: ${({ theme }) => theme.colors.textDim};
`;

const TypeBadge = styled(Pill).attrs({
  $tone: "neutral" as const,
})`
  font-size: 11px;
`;

const StatusBadge = styled(Pill) <{ $tone: StatusTone }>`
  font-size: 11px;
`;

const Body = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const PortsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const PortPill = styled.div`
  font-size: 11px;
  border-radius: 999px;
  padding: 3px 8px;
  background: ${({ theme }) => theme.colors.bgSubtle};
  color: ${({ theme }) => theme.colors.textDim};
`;

const LogsSection = styled.div`
  margin-top: 6px;
  padding-top: 6px;
`;

const LogsHeaderRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const ChevronButton = styled.button`
  border: none;
  background: transparent;
  padding: 2px 4px;
  border-radius: ${({ theme }) => theme.radius.sm};
  font-size: 11px;
  cursor: pointer;
  line-height: 1;

  &:hover {
    background: ${({ theme }) => theme.colors.bgSubtle};
  }
`;

const LogsBox = styled.pre`
  margin-top: 4px;
  max-height: 220px;
  width: 100%;
  padding: 8px 10px;
  background: ${({ theme }) => theme.colors.surfaceSoft};
  border-radius: ${({ theme }) => theme.radius.md};
  overflow-y: auto;
  overflow-x: hidden;
  font-size: 11px;
  line-height: 1.4;
  white-space: pre-wrap;
  word-break: break-all;
  overflow-wrap: anywhere;

  scrollbar-width: none;
  -ms-overflow-style: none;
  &::-webkit-scrollbar {
    display: none;
  }
`;

const Footer = styled.div`
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
  align-items: center;
`;

const FooterMain = styled.div`
  display: flex;
  gap: 6px;
`;

const FooterRight = styled.div`
  display: flex;
  gap: 6px;
`;

const Arrow = styled.img`
  width: 25px;
  filter: brightness(0) invert(1);
`;

const StableLogsWrapper = styled.div`
  width: 100%;
`;