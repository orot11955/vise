import React, { useState, useEffect, useRef } from "react";
import styled from "styled-components";
import type { DockerEnvStatus } from "../shared/types/docker";


interface Props {
  status: DockerEnvStatus;
}

export function SetupDockerPage({ status }: Props) {
  const [isRunning, setIsRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const logRef = useRef<HTMLDivElement>(null);

  const resolvedPlatform: "darwin" | "win32" | "linux" =
    status.platform ??
    (status.sockPath?.includes(".colima")
      ? "darwin"
      : "linux");

  const isMac = resolvedPlatform === "darwin";
  const isWin = resolvedPlatform === "win32";

  useEffect(() => {
    if (!window.vise.onInitDockerEnvLog) return;
    window.vise.onInitDockerEnvLog((line) => {
      setLogs((prev) => [...prev, line]);
    });
  }, []);

  useEffect(() => {
    if (!logRef.current) return;
    logRef.current.scrollTo({
      top: logRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [logs]);

  const handleStartSetup = async () => {
    setIsRunning(true);
    setError(null);

    try {
      const res = await window.vise.initDockerEnv();
      if (res.success) {
        setDone(true);
        setTimeout(() => window.location.reload(), 800);
      } else {
        setError(res.message || "설치 스크립트가 실패했습니다.");
      }
    } catch (e: unknown) {
      if (e instanceof Error) {
        setError(e.message);
      } else {
        setError(String(e));
      }
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <Wrapper>
      <Card>
        <Title>첫 실행 환경 설정</Title>

        {isMac && (
          <Subtitle>
            이 앱은 <Accent>Docker</Accent> + <Accent>Colima</Accent> 환경이 필요합니다.
            <br />
            아래 환경을 한 번만 설정하면 이후에는 자동으로 사용됩니다.
          </Subtitle>
        )}

        {isWin && (
          <Subtitle>
            이 앱은 Windows에서 <Accent>WSL 기반 Docker 환경</Accent>이 필요합니다.
            <br />
            WSL과 WSL 내부 도구를 한 번만 설정하면 이후에는 자동으로 사용됩니다.
          </Subtitle>
        )}

        {!isMac && !isWin && (
          <Subtitle>
            현재 플랫폼에서는 자동 설정 기능이 제한적일 수 있습니다.
            <br />
            Docker 환경을 수동으로 구성한 뒤 다시 시도해 주세요.
          </Subtitle>
        )}

        <Section>
          <SectionTitle>현재 상태</SectionTitle>

          {isMac && (
            <StatusList>
              <StatusItem>
                <StatusLabel>Homebrew 설치</StatusLabel>
                <StatusDescription />
                <StatusBadge $ok={status.hasBrew}>
                  {status.hasBrew ? "정상" : "없음"}
                </StatusBadge>
              </StatusItem>

              <StatusItem>
                <StatusLabel>Docker 설치</StatusLabel>
                <StatusDescription />
                <StatusBadge $ok={status.hasDocker}>
                  {status.hasDocker ? "정상" : "없음"}
                </StatusBadge>
              </StatusItem>

              <StatusItem>
                <StatusLabel>Colima 설치</StatusLabel>
                <StatusDescription />
                <StatusBadge $ok={status.hasColima}>
                  {status.hasColima ? "정상" : "없음"}
                </StatusBadge>
              </StatusItem>

              <StatusItem>
                <StatusLabel>Colima socket</StatusLabel>
                <StatusDescription>{status.sockPath}</StatusDescription>
                <StatusBadge $ok={status.hasSocket}>
                  {status.hasSocket ? "사용 가능" : "없음"}
                </StatusBadge>
              </StatusItem>
            </StatusList>
          )}

          {isWin && (
            <StatusList>
              <StatusItem>
                <StatusLabel>WSL 설치</StatusLabel>
                <StatusDescription>Windows Subsystem for Linux</StatusDescription>
                <StatusBadge $ok={!!status.hasWSL}>
                  {status.hasWSL ? "정상" : "없음"}
                </StatusBadge>
              </StatusItem>

              <StatusItem>
                <StatusLabel>WSL 기본 배포판</StatusLabel>
                <StatusDescription>
                  {status.wslDefaultDistro || "없음"}
                </StatusDescription>
                <StatusBadge $ok={!!status.wslDefaultDistro}>
                  {status.wslDefaultDistro ? "선택됨" : "없음"}
                </StatusBadge>
              </StatusItem>

              <StatusItem>
                <StatusLabel>WSL 내부 개발 환경</StatusLabel>
                <StatusDescription>
                  {status.hasWslEnv ? "docker / git / curl 등 준비됨" : "미설치"}
                </StatusDescription>
                <StatusBadge $ok={!!status.hasWslEnv}>
                  {status.hasWslEnv ? "정상" : "미설치"}
                </StatusBadge>
              </StatusItem>
            </StatusList>
          )}

          {!isMac && !isWin && (
            <StatusList>
              <StatusItem>
                <StatusLabel>Docker 환경</StatusLabel>
                <StatusDescription>수동 구성 필요</StatusDescription>
                <StatusBadge $ok={false}>확인 필요</StatusBadge>
              </StatusItem>
            </StatusList>
          )}
        </Section>

        <Section>
          <SectionTitle>자동 설정</SectionTitle>

          <Description>
            {isMac &&
              "아래 버튼을 누르면 Homebrew가 없을 경우 설치하고, Docker / Colima를 순서대로 설치한 뒤 Colima를 시작합니다."}
            {isWin &&
              "아래 버튼을 누르면 WSL이 없을 경우 설치하고, WSL 내에 docker / git / curl 등을 설치합니다."}
            {!isMac && !isWin &&
              "현재 플랫폼에서는 자동 설정이 제한적일 수 있습니다. Docker를 수동으로 설치한 뒤 다시 시도해 주세요."}
          </Description>

          <Actions>
            <PrimaryButton
              type="button"
              onClick={handleStartSetup}
              disabled={isRunning || done || !status.canAutoInstall}
            >
              {done
                ? "설치 완료"
                : isRunning
                  ? "설치 중..."
                  : isMac
                    ? "Homebrew 포함 자동 설치 시작"
                    : isWin
                      ? "WSL / WSL 환경 자동 설치 시작"
                      : "자동 설치 시도"}
            </PrimaryButton>

            {isMac && !status.hasBrew && (
              <Hint>
                Homebrew가 없어서 네트워크가 필요합니다.
                <br />
                회사망/프록시 사용 시 설정을 먼저 확인해 주세요.
              </Hint>
            )}

            {isWin && !status.hasWSL && (
              <Hint>
                WSL이 설치되지 않은 상태입니다. 자동 설치 후 Windows 재부팅이 필요할 수
                있습니다.
              </Hint>
            )}

            {isWin && status.hasWSL && !status.hasWslEnv && (
              <Hint>
                WSL은 있지만 내부 개발 환경이 아직 준비되지 않았습니다.
                <br />
                자동 설치를 실행하면 docker / git / curl 등을 WSL 안에 구성합니다.
              </Hint>
            )}

            {!isMac && !isWin && (
              <Hint>지원되지 않는 플랫폼에서는 자동 설치가 동작하지 않을 수 있습니다.</Hint>
            )}
          </Actions>

          {error && <ErrorBox>오류: {error}</ErrorBox>}
        </Section>

        <Section>
          <SectionTitle>설치 로그</SectionTitle>
          <LogBox ref={logRef}>
            {logs.length === 0
              ? "설치 로그가 여기에 표시됩니다."
              : logs.map((line, idx) => <div key={idx}>{line}</div>)}
          </LogBox>
        </Section>
      </Card>
    </Wrapper>
  );
}

const Wrapper = styled.div`
  min-height: 100vh;
  background: ${({ theme }) => theme.colors.bg};

  display: flex;
  align-items: center;
  justify-content: center;
`;

const Card = styled.div`
  padding: 28px 32px 24px;
  height: 667px;

  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.border};
  box-shadow: ${({ theme }) => theme.shadow.card};

  color: ${({ theme }) => theme.colors.text};
`;

const Title = styled.h1`
  font-size: 26px;
  font-weight: ${({ theme }) => theme.font.weight.bold};
  margin: 0 0 6px;
`;

const Subtitle = styled.p`
  margin: 0 0 20px;
  color: ${({ theme }) => theme.colors.textDim};
  font-size: ${({ theme }) => theme.font.size.base};
  line-height: 1.6;
`;

const Accent = styled.span`
  font-weight: ${({ theme }) => theme.font.weight.bold};
  color: ${({ theme }) => theme.colors.accent};
`;

const Section = styled.section`
  & + & {
    margin-top: 18px;
    padding-top: 16px;
    border-top: 1px solid ${({ theme }) => theme.colors.border};
  }
`;

const SectionTitle = styled.h2`
  font-size: 12px;
  font-weight: ${({ theme }) => theme.font.weight.medium};
  color: ${({ theme }) => theme.colors.textDim};
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin: 0 0 8px;
`;

const StatusList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const StatusItem = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 120px) minmax(0, 1fr) auto;
  align-items: center;
  gap: 8px;
  font-size: 13px;
`;

const StatusLabel = styled.div`
  color: ${({ theme }) => theme.colors.text};
  padding-right: 4px;
`;

const StatusDescription = styled.div`
  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 12px;
  color: ${({ theme }) => theme.colors.textDim};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const StatusBadge = styled.span<{ $ok: boolean }>`
  padding: 3px 10px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 600;

  border: 1px solid
    ${({ $ok, theme }) => ($ok ? theme.colors.success : theme.colors.danger)};
  color: ${({ $ok, theme }) => ($ok ? theme.colors.success : theme.colors.danger)};
  background: ${({ $ok, theme }) =>
    $ok ? theme.colors.successBg : theme.colors.dangerBg};
`;

const Description = styled.p`
  margin: 0 0 8px;
  font-size: 13px;
  line-height: 1.5;
  color: ${({ theme }) => theme.colors.textDim};
`;

const Actions = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const PrimaryButton = styled.button`
  padding: 10px 14px;
  border-radius: ${({ theme }) => theme.radius.md};

  border: 1px solid ${({ theme }) => theme.colors.accent};
  background: ${({ theme }) => theme.colors.accent};
  color: #000;

  font-size: ${({ theme }) => theme.font.size.md};
  font-weight: ${({ theme }) => theme.font.weight.bold};
  cursor: pointer;

  transition: 0.2s;

  &:hover:not(:disabled) {
    background: ${({ theme }) => theme.colors.accentHover};
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

const Hint = styled.p`
  margin: 0;
  font-size: 12px;
  color: ${({ theme }) => theme.colors.textDim};
`;

const ErrorBox = styled.div`
  margin-top: 8px;
  padding: 8px 10px;
  border-radius: ${({ theme }) => theme.radius.md};

  border: 1px solid ${({ theme }) => theme.colors.danger};
  background: rgba(239, 68, 68, 0.15);

  font-size: 12px;
  color: ${({ theme }) => theme.colors.danger};
`;

const LogBox = styled.div`
  height: 170px;
  max-height: 180px;

  margin-top: 4px;
  padding: 8px 10px;

  border-radius: ${({ theme }) => theme.radius.md};
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme }) => theme.colors.surface};

  font-family: ui-monospace, Menlo, Consolas, monospace;
  font-size: 12px;
  line-height: 1.5;

  overflow-y: auto;
  white-space: pre-wrap;
  color: ${({ theme }) => theme.colors.text};

  scrollbar-width: none;
  -ms-overflow-style: none;

  &::-webkit-scrollbar {
    display: none;
  }
`;