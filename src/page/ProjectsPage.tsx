import { useEffect, useState } from "react";
import styled, { keyframes } from "styled-components";
import type { ProjectState } from "../shared/types/project";

type ImportResult = Awaited<ReturnType<typeof window.vise.importProject>>;
type GetProjectsResult = Awaited<ReturnType<typeof window.vise.getProjects>>;
type DeleteResult = Awaited<ReturnType<typeof window.vise.deleteProject>>;
type BuildResult = Awaited<
  ReturnType<typeof window.vise.buildProjectArtifact>
>;

type RunMode = "dev" | "prod";
type RunModeMap = Record<string, RunMode>;

const RUN_MODE_STORAGE_KEY = "vise.runModes";

import {
  PageRoot,
  PageHeader,
  PageTitleGroup,
  PageTitle,
  PageDescription,
  PageActions,
} from "../components/ui/Page";
import { Button } from "../components/ui/Button";
import { Card } from "../components/ui/Card";
import {
  ContainerCard,
  type StatusTone,
} from "../components/ContainerCard";

function projectKey(p: Pick<ProjectState, "path">) {
  return p.path;
}

function statusLabel(status: ProjectState["status"]) {
  switch (status) {
    case "running":
      return "실행 중";
    case "starting":
      return "시작 중";
    case "stopping":
      return "중지 중";
    case "building":
      return "빌드 중";
    case "error":
      return "에러";
    case "stopped":
    default:
      return "정지";
  }
}

function statusTone(status: ProjectState["status"]): StatusTone {
  if (status === "running") return "success";
  if (status === "error") return "danger";
  if (
    status === "building" ||
    status === "starting" ||
    status === "stopping"
  ) {
    return "warning";
  }
  return "neutral";
}

export function ProjectsPage() {
  const [projects, setProjects] = useState<ProjectState[]>([]);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [pendingProjectId, setPendingProjectId] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<
    "start" | "stop" | "build" | null
  >(null);
  const [runModes, setRunModes] = useState<RunModeMap>({});
  const [buildMessages, setBuildMessages] = useState<Record<string, string>>(
    {},
  );
  const [isLoaded, setIsLoaded] = useState(false);
  const [buildResults, setBuildResults] = useState<Record<string, BuildResult | undefined>>({});

  useEffect(() => {
    let saved: RunModeMap = {};

    try {
      const raw = localStorage.getItem(RUN_MODE_STORAGE_KEY);
      if (raw) saved = JSON.parse(raw);
    } catch {
      saved = {};
    }

    setRunModes(saved);
    void refreshProjects();
    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (!isLoaded) return;
    try {
      localStorage.setItem(RUN_MODE_STORAGE_KEY, JSON.stringify(runModes));
    } catch {
      // ignore
    }
  }, [runModes, isLoaded]);

  async function refreshProjects() {
    const res: GetProjectsResult = await window.vise.getProjects();
    if (!res.success) return;

    setProjects(res.projects);
  }

  async function handleImport() {
    setImporting(true);
    try {
      const res: ImportResult = await window.vise.importProject();
      if (!res.success) {
        if (res.errorCode !== "CANCELED") {
          alert(res.message ?? "프로젝트 가져오기에 실패했습니다.");
        }
        return;
      }

      if (res.project) {
        const project: ProjectState = res.project;
        const key = projectKey(project);
        setProjects((prev) => [...prev, project]);
        setRunModes((prev) => ({ ...prev, [key]: "prod" }));
      } else {
        await refreshProjects();
      }
    } finally {
      setImporting(false);
    }
  }

  async function handleStart(id: string, path: string) {
    setLoading(true);
    setPendingProjectId(id);
    setPendingAction("start");

    setBuildMessages((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    const key = path;
    const mode = runModes[key] ?? "prod";

    try {
      const res = await window.vise.startProject(id, mode);
      if (!res.success && res.message) {
        alert(res.message);
      }
      await refreshProjects();
    } finally {
      setLoading(false);
      setPendingProjectId(null);
      setPendingAction(null);
    }
  }

  async function handleStop(id: string) {
    setLoading(true);
    setPendingProjectId(id);
    setPendingAction("stop");

    setBuildMessages((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    try {
      const res = await window.vise.stopProject(id);
      if (!res.success && res.message) {
        alert(res.message);
      }
      await refreshProjects();
    } finally {
      setLoading(false);
      setPendingProjectId(null);
      setPendingAction(null);
    }
  }

  async function handleDelete(id: string, name: string, path: string) {
    const ok = window.confirm(
      `프로젝트 "${name}" 를 삭제하시겠습니까?\n\n` +
      "SSD workbench 내 복사본과 연결된 컨테이너 설정이 삭제됩니다.",
    );
    if (!ok) return;

    setLoading(true);
    try {
      const res: DeleteResult = await window.vise.deleteProject(id);
      if (!res.success) {
        alert(res.message ?? "프로젝트 삭제에 실패했습니다.");
        return;
      }

      const key = path;

      setProjects((prev) => prev.filter((p) => p.id !== id));
      setRunModes((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setBuildMessages((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
    } finally {
      setLoading(false);
    }
  }

  async function handleBuild(id: string, name: string) {
    setLoading(true);
    setPendingProjectId(id);
    setPendingAction("build");

    setBuildMessages((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });

    try {
      const res: BuildResult = await window.vise.buildProjectArtifact(id);
      if (!res.success) {
        alert(res.message ?? `${name} 빌드에 실패했습니다.`);
        return;
      }

      setBuildResults((prev) => ({ ...prev, [id]: res }));

      const msg =
        res.message ??
        (res.artifactPath
          ? `${name} 빌드 완료: ${res.artifactPath}`
          : `${name} 빌드가 완료되었습니다.`);

      setBuildMessages((prev) => ({
        ...prev,
        [id]: msg,
      }));
    } finally {
      setLoading(false);
      setPendingProjectId(null);
      setPendingAction(null);
    }
  }

  async function handleDownloadArtifact(projectId: string, projectName: string) {
    const result = buildResults[projectId];

    if (!result?.artifactPath) {
      alert(
        `"${projectName}" 프로젝트의 빌드 결과를 찾지 못했습니다.\n먼저 빌드를 다시 실행해 주세요.`
      );
      return;
    }

    try {
      const res = await window.vise.saveBuildArtifact(result.artifactPath);

      if (!res.success) {
        if (res.canceled) return;

        alert(
          res.message ??
          `"${projectName}" 빌드 결과를 저장하는 중 오류가 발생했습니다.`
        );
        return;
      }

      alert(
        `"${projectName}" 빌드 결과를 저장했습니다.\n\n저장 위치:\n${res.savedPath}`
      );
    } catch (e) {
      const message =
        e instanceof Error ? e.message : typeof e === "string" ? e : String(e);
      alert(
        `"${projectName}" 빌드 결과를 저장하는 중 알 수 없는 오류가 발생했습니다.\n\n${message}`
      );
    }
  }

  return (
    <PageRoot>
      <PageHeader>
        <PageTitleGroup>
          <PageTitle>프로젝트 관리</PageTitle>
          <PageDescription>
            SSD workbench에 불러온 프로젝트를 컨테이너로 실행/중지할 수 있습니다.
          </PageDescription>
        </PageTitleGroup>

        <PageActions>
          <Button
            $variant="primary"
            $size="sm"
            onClick={handleImport}
            disabled={importing || loading}
          >
            {importing ? "가져오는 중..." : "프로젝트 가져오기"}
          </Button>
        </PageActions>
      </PageHeader>

      {projects.length === 0 ? (
        <EmptyState>
          아직 가져온 프로젝트가 없습니다. 상단의 <b>프로젝트 가져오기</b> 버튼을
          이용하세요.
        </EmptyState>
      ) : (
        <CardsGrid>
          {projects.map((p) => {
            const isPending = pendingProjectId === p.id;
            const showProgress =
              isPending &&
              (pendingAction === "start" ||
                pendingAction === "stop" ||
                pendingAction === "build");

            const progressText =
              pendingAction === "start"
                ? "컨테이너를 시작하는 중입니다..."
                : pendingAction === "stop"
                  ? "컨테이너를 중지하는 중입니다..."
                  : pendingAction === "build"
                    ? "프로젝트를 빌드하는 중입니다..."
                    : "";

            const key = projectKey(p);
            const mode = runModes[key] ?? "prod";
            const buildMessage = buildMessages[p.id];
            const buildResult = buildResults[p.id];

            const canChangeMode = p.status === "stopped";

            return (
              <ContainerCard
                key={p.id}
                title={p.name}
                typeLabel={p.type}
                statusLabel={statusLabel(p.status)}
                statusTone={statusTone(p.status)}
                logsFetcher={() =>
                  window.vise.getProjectLogs(p.id, {
                    mode: p.runMode,
                    tail: 200,
                  })
                }
                bodyChildren={
                  <>
                    <MetaRow>
                      <MetaItem>
                        <MetaLabel>경로</MetaLabel>
                        <PathText>{p.path}</PathText>
                      </MetaItem>
                    </MetaRow>

                    {p.resolvedPorts && p.resolvedPorts.length > 0 && (
                      <PortsRow>
                        <MetaLabel>포트</MetaLabel>
                        <PortsPills>
                          {p.resolvedPorts.map((rp) => (
                            <PortPill key={rp.name}>
                              {rp.name}: {rp.host} → {rp.container}
                            </PortPill>
                          ))}
                        </PortsPills>
                      </PortsRow>
                    )}

                    <ModeRow>
                      <MetaLabel>실행 모드</MetaLabel>
                      <ModeToggle
                        disabled={!canChangeMode}
                        title={
                          canChangeMode
                            ? ""
                            : "컨테이너를 중지한 후 모드를 변경할 수 있습니다."
                        }
                      >
                        <ModeButton
                          type="button"
                          $active={mode === "dev"}
                          disabled={!canChangeMode}
                          onClick={() => {
                            if (!canChangeMode || mode === "dev") return;
                            setRunModes((prev) => ({
                              ...prev,
                              [key]: "dev",
                            }));
                          }}
                        >
                          dev
                        </ModeButton>
                        <ModeButton
                          type="button"
                          $active={mode === "prod"}
                          disabled={!canChangeMode}
                          onClick={() => {
                            if (!canChangeMode || mode === "prod") return;
                            setRunModes((prev) => ({
                              ...prev,
                              [key]: "prod",
                            }));
                          }}
                        >
                          prod
                        </ModeButton>
                      </ModeToggle>
                    </ModeRow>

                    {showProgress && (
                      <>
                        <ProgressBarOuter>
                          <ProgressBarInner />
                        </ProgressBarOuter>
                        <ProgressText>{progressText}</ProgressText>
                      </>
                    )}

                    {buildMessage && !isPending && (
                      <BuildResultRow>
                        <BuildResultText>{buildMessage}</BuildResultText>

                        {buildResult?.artifactPath && (
                          <DownloadButton
                            type="button"
                            disabled={loading}
                            onClick={() =>
                              handleDownloadArtifact(p.id, p.name)
                            }
                          >
                            다운로드
                          </DownloadButton>
                        )}
                      </BuildResultRow>
                    )}
                  </>
                }
                mainActions={
                  <ActionsRow>
                    <PrimaryActionButton
                      disabled={
                        loading ||
                        (isPending && pendingAction === "start") ||
                        p.status === "running"
                      }
                      onClick={() => handleStart(p.id, p.path)}
                    >
                      {p.status === "running" ? "실행 중" : "시작"}
                    </PrimaryActionButton>

                    <GhostActionButton
                      disabled={
                        loading ||
                        (isPending && pendingAction === "stop") ||
                        p.status === "stopped"
                      }
                      onClick={() => handleStop(p.id)}
                    >
                      {p.status === "stopped" ? "정지됨" : "중지"}
                    </GhostActionButton>

                    <GhostActionButton
                      disabled={loading || (isPending && pendingAction === "build")}
                      onClick={() => handleBuild(p.id, p.name)}
                    >
                      빌드
                    </GhostActionButton>

                    <DangerActionButton
                      disabled={loading || isPending}
                      onClick={() => handleDelete(p.id, p.name, p.path)}
                    >
                      삭제
                    </DangerActionButton>
                  </ActionsRow>
                }
              />
            );
          })}
        </CardsGrid>
      )}
    </PageRoot>
  );
}

const EmptyState = styled(Card)`
  margin-top: 16px;
  padding: 16px;
  border-style: dashed;
  color: ${({ theme }) => theme.colors.textDim};
`;

const CardsGrid = styled.div`
  margin-top: 16px;
  display: grid;
  grid-template-columns: 1fr;  
  gap: 12px;
`;

const MetaRow = styled.div`
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.colors.textDim};
  display: flex;
  flex-direction: column;
  gap: 4px;
`;

const MetaItem = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
`;

const MetaLabel = styled.span`
  color: ${({ theme }) => theme.colors.textDim};
  margin-right: 4px;
  flex-shrink: 0;
`;

const PathText = styled.div`
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const PortsRow = styled.div`
  font-size: ${({ theme }) => theme.font.size.sm};
  margin-top: 4px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const PortsPills = styled.div`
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

const ModeRow = styled.div`
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.colors.textDim};
`;

const ModeToggle = styled.div<{ disabled?: boolean }>`
  display: inline-flex;
  align-items: center;
  padding: 2px;
  border-radius: 999px;
  background: ${({ theme }) => theme.colors.surface};
  border: 1px solid ${({ theme }) => theme.colors.borderLight};
  opacity: ${({ disabled }) => (disabled ? 0.5 : 1)};
  cursor: ${({ disabled }) => (disabled ? "not-allowed" : "default")};
  gap: 4px;
`;

const ModeButton = styled.button<{ $active: boolean }>`
  min-width: 44px;
  padding: 3px 10px;
  border-radius: 999px;
  border: none;
  font-size: ${({ theme }) => theme.font.size.xs};
  font-weight: ${({ theme }) => theme.font.weight.medium};
  cursor: pointer;

  background: ${({ $active, theme }) =>
    $active ? theme.colors.accent : "transparent"};
  color: ${({ $active, theme }) =>
    $active ? theme.colors.bg : theme.colors.textDim};

  transition: 0.15s ease;

  &:hover {
    background: ${({ $active, theme }) =>
    $active ? theme.colors.accentHover : theme.colors.surface};
  }

  &:disabled {
    cursor: not-allowed;
    background: ${({ $active, theme }) =>
    $active ? theme.colors.accent : "transparent"};
  }
`;

const ActionsRow = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 6px;
`;

const PrimaryActionButton = styled(Button).attrs({
  $variant: "primary" as const,
  $size: "sm" as const,
})`
  flex: 1;
`;

const GhostActionButton = styled(Button).attrs({
  $variant: "ghost" as const,
  $size: "sm" as const,
})`
  width: 100px;
  flex: 1;
`;

const DangerActionButton = styled(Button).attrs({
  $variant: "danger" as const,
  $size: "sm" as const,
})`
  flex: 1;
`;

const progressAnim = keyframes`
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
`;

const ProgressBarOuter = styled.div`
  margin-top: 8px;
  height: 4px;
  width: 100%;
  border-radius: ${({ theme }) => theme.radius.md};
  background: ${({ theme }) => theme.colors.border};
  overflow: hidden;
`;

const ProgressBarInner = styled.div`
  width: 50%;
  height: 100%;
  background: ${({ theme }) => theme.colors.accent};
  animation: ${progressAnim} 0.9s infinite linear;
`;

const ProgressText = styled.div`
  margin-top: 4px;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.colors.textDim};
`;

const BuildResultRow = styled.div`
  margin-top: 6px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const BuildResultText = styled.div`
  flex: 1;
  font-size: ${({ theme }) => theme.font.size.sm};
  color: ${({ theme }) => theme.colors.text};
  word-break: break-all;
`;


const DownloadButton = styled(Button).attrs({
  $variant: "ghost" as const,
  $size: "sm" as const,
})`
  padding-inline: 10px;
  height: 22px;
  font-size: ${({ theme }) => theme.font.size.xs};
  border-radius: 999px;
  border: 1px solid ${({ theme }) => theme.colors.borderLight};
  white-space: nowrap;
`;