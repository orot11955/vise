import React, { useCallback, useEffect, useState } from "react";
import { DataTable } from "../components/DataTable";
import { DOCKER_TABLE_COLUMNS } from "../config/dockerEnv";
import type {
  DockerImageRow,
  DockerNetworkRow,
  DockerPsRow,
  DockerStatsRow,
  DockerSystemDfRow,
} from "../shared/types/docker";
import { jsonParser } from "../shared/utils/jsonParser";

import reload from "../assets/reload-2.svg";

import {
  PageRoot,
  PageHeader,
  PageTitleGroup,
  PageTitle,
  PageDescription,
  PageActions,
} from "../components/ui/Page";
import { IconButton } from "../components/ui/Button";
import styled, { keyframes } from "styled-components";

export function DashboardPage() {
  const [dfRows, setDfRows] = useState<DockerSystemDfRow[]>([]);
  const [containerRows, setContainerRows] = useState<DockerPsRow[]>([]);
  const [statsRows, setStatsRows] = useState<DockerStatsRow[]>([]);
  const [imageRows, setImageRows] = useState<DockerImageRow[]>([]);
  const [networkRows, setNetworkRows] = useState<DockerNetworkRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [refreshSeconds] = useState(5);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const [dfRes, psRes, statsRes, imagesRes, networksRes] =
        await Promise.all([
          window.vise.runCli("docker", [
            "system",
            "df",
            "--format",
            "{{json .}}",
          ]),
          window.vise.runCli("docker", [
            "ps",
            "-a",
            "--size",
            "--format",
            "{{json .}}",
          ]),
          window.vise.runCli("docker", [
            "stats",
            "--no-stream",
            "--format",
            "{{json .}}",
          ]),
          window.vise.runCli("docker", ["images", "--format", "{{json .}}"]),
          window.vise.runCli("docker", [
            "network",
            "ls",
            "--format",
            "{{json .}}",
          ]),
        ]);

      setDfRows(dfRes.stdout ? jsonParser<DockerSystemDfRow>(dfRes.stdout) : []);
      setContainerRows(psRes.stdout ? jsonParser<DockerPsRow>(psRes.stdout) : []);
      setStatsRows(statsRes.stdout ? jsonParser<DockerStatsRow>(statsRes.stdout) : []);
      setImageRows(imagesRes.stdout ? jsonParser<DockerImageRow>(imagesRes.stdout) : []);
      setNetworkRows(networksRes.stdout ? jsonParser<DockerNetworkRow>(networksRes.stdout) : []);

    } catch (e) {
      console.error(e);
      const msg = e instanceof Error ? e.message : String(e);
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
    const id = window.setInterval(() => void loadAll(), refreshSeconds * 1000);
    return () => window.clearInterval(id);
  }, [loadAll, refreshSeconds]);

  return (
    <PageRoot>
      <PageHeader>
        <PageTitleGroup>
          <PageTitle>프로젝트 / 컨테이너 대시보드</PageTitle>
          <PageDescription>
            Docker 환경 상태와 컨테이너 정보를 한눈에 확인합니다.
          </PageDescription>
        </PageTitleGroup>

        <PageActions>
          <IconButton
            $variant="ghost"
            $size="sm"
            onClick={() => void loadAll()}
            disabled={loading}
          >
            <RefreshIcon src={reload} alt="새로고침" $spinning={loading} />
          </IconButton>
        </PageActions>
      </PageHeader>

      {error && <ErrorText>{error}</ErrorText>}

      <DataTable
        title="요약"
        columns={DOCKER_TABLE_COLUMNS.systemDf}
        rows={dfRows}
        rowKey={(row) => row.Type}
      />

      <DataTable
        title="컨테이너 목록"
        columns={DOCKER_TABLE_COLUMNS.containers}
        rows={containerRows}
        rowKey={(row) => row.ID}
      />

      <DataTable
        title="컨테이너 리소스"
        columns={DOCKER_TABLE_COLUMNS.stats}
        rows={statsRows}
        rowKey={(row) => row.Container}
      />

      <DataTable
        title="이미지 목록"
        columns={DOCKER_TABLE_COLUMNS.images}
        rows={imageRows}
        rowKey={(row) => row.ID}
      />

      <DataTable
        title="네트워크 목록"
        columns={DOCKER_TABLE_COLUMNS.networks}
        rows={networkRows}
        rowKey={(row) => row.ID}
      />
    </PageRoot>
  );
}

const spin = keyframes`
  0% { transform: rotate(0deg); }
  100% { transform: rotate(360deg); }
`;

const RefreshIcon = styled.img<{ $spinning: boolean }>`
  width: 16px;
  height: 16px;
  display: block;
  filter: brightness(0) invert(1);

  animation: ${({ $spinning }) =>
    $spinning ? spin : "none"} 0.9s linear infinite;
`;

const ErrorText = styled.div`
  margin-bottom: 12px;
  color: ${({ theme }) => theme.colors.danger};
  font-size: ${({ theme }) => theme.font.size.sm};
`;