import { useEffect, useMemo, useState } from "react";
import styled from "styled-components";
import type {
  UtilityState,
  UtilityId,
  UtilityPathKind,
} from "../shared/types/utilities";

type Action = "start" | "stop" | "reset" | "startAll" | "stopAll";

import {
  PageRoot,
  PageHeader,
  PageTitleGroup,
  PageTitle,
  PageDescription,
} from "../components/ui/Page";
import { Button } from "../components/ui/Button";
import { Card as BaseCard } from "../components/ui/Card";
import {
  ContainerCard,
  type StatusTone,
} from "../components/ContainerCard"

export function UtilitiesPage() {
  const [utils, setUtils] = useState<UtilityState[]>([]);
  const [busyId, setBusyId] = useState<UtilityId | "all" | null>(null);
  const [busyAction, setBusyAction] = useState<Action | null>(null);

  const loading = busyId !== null;

  const refresh = async () => {
    const list = await window.vise.getUtilities();
    setUtils(list);
  };

  useEffect(() => {
    void refresh();

    const timer = setInterval(() => {
      void refresh();
    }, 5000);

    return () => clearInterval(timer);
  }, []);

  const stats = useMemo(() => {
    const total = utils.length;
    const running = utils.filter((u) => u.status === "running").length;
    const stopped = utils.filter((u) => u.status === "stopped").length;
    const error = utils.filter((u) => u.status === "error").length;
    return { total, running, stopped, error };
  }, [utils]);

  const openPath = async (id: UtilityId, kind: UtilityPathKind) => {
    const res = await window.vise.openUtilityPath(id, kind);
    if (!res.success && res.message) {
      alert(res.message);
    }
  };

  const statusLabel = (s: UtilityState["status"]) => {
    switch (s) {
      case "running":
        return "실행 중";
      case "starting":
        return "시작 중";
      case "stopping":
        return "중지 중";
      case "error":
        return "오류";
      case "stopped":
      default:
        return "중지됨";
    }
  };

  const statusTone = (s: UtilityState["status"]): StatusTone => {
    if (s === "running") return "success";
    if (s === "error") return "danger";
    if (s === "starting" || s === "stopping") return "warning";
    return "neutral";
  };

  const typeLabel = (id: UtilityId) => {
    switch (id) {
      case "nginx":
        return "proxy";
      case "mariadb":
        return "database";
      case "redis":
        return "cache";
      default:
        return "utility";
    }
  };

  const handleAction = async (id: UtilityId, action: Action) => {
    if (action === "startAll" || action === "stopAll") {
      return;
    }

    setBusyId(id);
    setBusyAction(action);
    try {
      let res;
      if (action === "start") {
        res = await window.vise.startUtility(id);
      } else if (action === "stop") {
        res = await window.vise.stopUtility(id);
      } else {
        const ok = window.confirm(
          "정말로 초기화할까요?\n해당 유틸의 데이터 디렉토리는 모두 삭제됩니다.",
        );
        if (!ok) return;
        res = await window.vise.resetUtility(id);
      }

      if (!res.success && res.message) {
        alert(res.message);
      }
      await refresh();
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  };

  const handleStartAll = async () => {
    setBusyId("all");
    setBusyAction("startAll");
    try {
      for (const u of utils) {
        if (u.status !== "running") {
          await window.vise.startUtility(u.id);
        }
      }
      await refresh();
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  };

  const handleStopAll = async () => {
    setBusyId("all");
    setBusyAction("stopAll");
    try {
      for (const u of utils) {
        if (u.status === "running" || u.status === "starting") {
          await window.vise.stopUtility(u.id);
        }
      }
      await refresh();
    } finally {
      setBusyId(null);
      setBusyAction(null);
    }
  };

  const openInBrowser = (u: UtilityState) => {
    if (u.id !== "nginx") return;
    const port = u.ports[0]?.host;
    if (!port) return;
    window.open(`http://localhost:${port}`, "_blank");
  };

  const copyText = async (text: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = text;
        textarea.style.position = "fixed";
        textarea.style.left = "-9999px";
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
      }
      alert("클립보드에 복사했습니다.");
    } catch (e) {
      console.error(e);
      alert("복사에 실패했습니다.");
    }
  };

  const renderConnectionInfo = (u: UtilityState) => {
    if (u.id === "mariadb") {
      const port = u.ports[0]?.host;
      const dsn = `mysql://dev:dev@127.0.0.1:${port ?? 13306}/dev`;
      return (
        <ConnRow>
          <ConnLabel>접속 예시</ConnLabel>
          <ConnValue>{dsn}</ConnValue>
          <SmallGhostButton $size="sm" onClick={() => void copyText(dsn)}>
            복사
          </SmallGhostButton>
        </ConnRow>
      );
    }

    if (u.id === "redis") {
      const port = u.ports[0]?.host;
      const url = `redis://127.0.0.1:${port ?? 16379}/0`;
      return (
        <ConnRow>
          <ConnLabel>접속 예시</ConnLabel>
          <ConnValue>{url}</ConnValue>
          <SmallGhostButton $size="sm" onClick={() => void copyText(url)}>
            복사
          </SmallGhostButton>
        </ConnRow>
      );
    }

    if (u.id === "nginx") {
      const port = u.ports[0]?.host;
      return (
        <ConnRow>
          <ConnLabel>접속 URL</ConnLabel>
          <ConnValue>http://localhost:{port ?? 19080}</ConnValue>
          <SmallGhostButton $size="sm" onClick={() => openInBrowser(u)}>
            열기
          </SmallGhostButton>
        </ConnRow>
      );
    }

    return null;
  };

  if (utils.length === 0) {
    return (
      <PageRoot>
        <PageHeader>
          <PageTitleGroup>
            <PageTitle>개발 유틸 컨테이너</PageTitle>
            <PageDescription>
              Nginx, MariaDB, Redis 등 개발에 필요한 유틸 컨테이너를 필요할 때만
              켜서 사용하고, 버튼 한 번으로 초기화할 수 있습니다.
            </PageDescription>
          </PageTitleGroup>
        </PageHeader>

        <EmptyStateCard>등록된 유틸 컨테이너가 없습니다.</EmptyStateCard>
      </PageRoot>
    );
  }

  return (
    <PageRoot>
      <PageHeader>
        <PageTitleGroup>
          <PageTitle>개발 유틸 컨테이너</PageTitle>
          <PageDescription>
            Nginx, MariaDB, Redis 등 개발에 필요한 유틸 컨테이너를 필요할 때만
            켜서 사용하고, 버튼 한 번으로 초기화할 수 있습니다.
          </PageDescription>
        </PageTitleGroup>
      </PageHeader>

      <Toolbar>
        <Stats>
          <StatChip>
            전체 <strong>{stats.total}</strong>
          </StatChip>
          <StatChip $kind="success">
            실행 중 <strong>{stats.running}</strong>
          </StatChip>
          <StatChip>
            중지 <strong>{stats.stopped}</strong>
          </StatChip>
          {stats.error > 0 && (
            <StatChip $kind="danger">
              오류 <strong>{stats.error}</strong>
            </StatChip>
          )}
        </Stats>

        <ToolbarActions>
          <Button
            $variant="ghost"
            $size="sm"
            disabled={loading}
            onClick={() => void handleStartAll()}
          >
            {busyAction === "startAll" ? "모두 시작 중..." : "모두 시작"}
          </Button>
          <Button
            $variant="secondary"
            $size="sm"
            disabled={loading}
            onClick={() => void handleStopAll()}
          >
            {busyAction === "stopAll" ? "모두 정지 중..." : "모두 정지"}
          </Button>
        </ToolbarActions>
      </Toolbar>

      <Grid>
        {utils.map((u) => {
          const isRunning = u.status === "running";
          const isBusy = busyId === u.id;
          const mainActionLabel =
            isBusy && busyAction === "start"
              ? "시작 중..."
              : isBusy && busyAction === "stop"
                ? "정지 중..."
                : isRunning
                  ? "정지"
                  : "시작";

          return (
            <ContainerCard
              key={u.id}
              title={u.name}
              subtitle={u.description}
              typeLabel={typeLabel(u.id)}
              statusLabel={statusLabel(u.status)}
              statusTone={statusTone(u.status)}
              ports={u.ports}
              connectionInfo={renderConnectionInfo(u)}
              logsFetcher={() =>
                window.vise.getUtilityLogs(u.id, { tail: 200 })
              }
              mainActions={
                <>
                  <PrimaryActionButton
                    disabled={loading}
                    onClick={() =>
                      void handleAction(u.id, isRunning ? "stop" : "start")
                    }
                  >
                    {mainActionLabel}
                  </PrimaryActionButton>
                  <DangerActionButton
                    disabled={isBusy || loading}
                    onClick={() => void handleAction(u.id, "reset")}
                  >
                    {isBusy && busyAction === "reset"
                      ? "초기화 중..."
                      : "초기화"}
                  </DangerActionButton>
                </>
              }
              fileActions={
                <>
                  <GhostButton
                    $size="sm"
                    onClick={() => void openPath(u.id, "root")}
                  >
                    폴더
                  </GhostButton>

                  {u.id === "nginx" && (
                    <>
                      <GhostButton
                        $size="sm"
                        onClick={() => void openPath(u.id, "config")}
                      >
                        conf.d
                      </GhostButton>
                      <GhostButton
                        $size="sm"
                        onClick={() => void openPath(u.id, "html")}
                      >
                        html
                      </GhostButton>
                    </>
                  )}

                  {(u.id === "mariadb" || u.id === "redis") && (
                    <GhostButton
                      $size="sm"
                      onClick={() => void openPath(u.id, "data")}
                    >
                      데이터
                    </GhostButton>
                  )}
                </>
              }
            />
          );
        })}
      </Grid>
    </PageRoot>
  );
}

const EmptyStateCard = styled(BaseCard)`
  margin-top: 16px;
  padding: 16px;
  border-style: dashed;
  color: ${({ theme }) => theme.colors.textDim};
`;

const Toolbar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
`;

const Stats = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const StatChip = styled.div<{ $kind?: "success" | "danger" }>`
  font-size: 12px;
  border-radius: 999px;
  padding: 4px 10px;
  border: 1px solid ${({ theme }) => theme.colors.border};
  background: ${({ theme, $kind }) => {
    if ($kind === "success") return theme.colors.successBg;
    if ($kind === "danger") return theme.colors.dangerBg;
    return theme.colors.bgSubtle;
  }};
  color: ${({ theme, $kind }) => {
    if ($kind === "success") return theme.colors.success;
    if ($kind === "danger") return theme.colors.danger;
    return theme.colors.textDim;
  }};
  strong {
    margin-left: 4px;
  }
`;

const ToolbarActions = styled.div`
  display: flex;
  gap: 8px;
`;

const Grid = styled.div`
  display: grid;
  grid-template-columns: 1fr;
  gap: 12px;
`;

const ConnRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
`;

const ConnLabel = styled.span`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.textDim};
  flex-shrink: 0;
`;

const ConnValue = styled.span`
  font-size: 11px;
  color: ${({ theme }) => theme.colors.text};
  white-space: nowrap;
  text-overflow: ellipsis;
  overflow: hidden;
`;

const SmallGhostButton = styled(Button).attrs({
  $variant: "ghost" as const,
})`
  flex-shrink: 0;
  font-size: 11px;
  padding-inline: 8px;
`;

const PrimaryActionButton = styled(Button).attrs({
  $variant: "primary" as const,
  $size: "sm" as const,
})`
  min-width: 80px;
`;

const DangerActionButton = styled(Button).attrs({
  $variant: "danger" as const,
  $size: "sm" as const,
})`
  min-width: 80px;
`;

const GhostButton = styled(Button).attrs({
  $variant: "ghost" as const,
})`
  font-size: 11px;
  padding-inline: 8px;
`;