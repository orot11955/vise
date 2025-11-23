import type { ColumnDef } from "../components/DataTable";
import type {
  DockerImageRow,
  DockerNetworkRow,
  DockerPsRow,
  DockerStatsRow,
  DockerSystemDfRow,
} from "../shared/types/docker";

import {
  formatShortID,
  formatShortPorts,
  formatShortRunningFor,
  formatShortSize,
  formatShortStatus,
  formatUsedFromPair,
  formatCompactPair,
  formatShortImageCreated,
} from "../shared/utils/dockerFormatter";

import { NameCell } from "../components/DataTable";
import { Tooltip } from "../components/ui/Tooltip";

async function copyToClipboard(text: string) {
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
    alert("컨테이너 ID를 클립보드에 복사했습니다.");
  } catch (e) {
    console.error(e);
    alert("복사에 실패했습니다.");
  }
}

export const DOCKER_TABLE_COLUMNS = {
  systemDf: [
    { key: "Type", header: "Type" },
    { key: "TotalCount", header: "Total" },
    { key: "Active", header: "Active" },
    {
      key: "Size",
      header: "Size",
      render: (row) => formatShortSize(row.Size),
    },
    {
      key: "Reclaimable",
      header: "Reclaim",
      render: (row) => formatShortSize(row.Reclaimable),
    },
  ] as ColumnDef<DockerSystemDfRow>[],

  containers: [
    {
      key: "Names",
      header: "Name",
      width: "24%",
      render: (row: DockerPsRow) => (
        <Tooltip content={row.ID} placement="top" maxWidth={260}>
          <NameCell
            onClick={() => {
              void copyToClipboard(row.ID);
            }}
          >
            {row.Names}
          </NameCell>
        </Tooltip>
      ),
    },
    {
      key: "Image",
      header: "Image",
    },
    {
      key: "Status",
      header: "Status",
      render: (row) => formatShortStatus(row.Status),
    },
    {
      key: "Ports",
      header: "Ports",
      render: (row) => formatShortPorts(row.Ports),
    },
    {
      key: "Size",
      header: "Size",
      render: (row) => formatShortSize(row.Size),
    },
    {
      key: "RunningFor",
      header: "Age",
      render: (row) => formatShortRunningFor(row.RunningFor),
    },
  ] as ColumnDef<DockerPsRow>[],

  stats: [
    { key: "Name", header: "Name" },
    { key: "CPUPerc", header: "CPU" },
    {
      key: "MemUsage",
      header: "Mem",
      render: (row) => formatUsedFromPair(row.MemUsage),
    },
    { key: "MemPerc", header: "Mem %" },
    {
      key: "NetIO",
      header: "Net I/O",
      render: (row) => formatCompactPair(row.NetIO),
    },
    {
      key: "BlockIO",
      header: "Block I/O",
      render: (row) => formatCompactPair(row.BlockIO),
    },
    { key: "PIDs", header: "PIDs" },
  ] as ColumnDef<DockerStatsRow>[],

  images: [
    { key: "Repository", header: "Repository" },
    { key: "Tag", header: "Tag" },
    {
      key: "ID",
      header: "ID",
      render: (row) => formatShortID(row.ID),
    },
    {
      key: "Size",
      header: "Size",
      render: (row) => formatShortSize(row.Size),
    },
    {
      key: "CreatedSince",
      header: "Created",
      render: (row) => formatShortImageCreated(row.CreatedSince),
    },
  ] as ColumnDef<DockerImageRow>[],

  networks: [
    { key: "Name", header: "Name" },
    {
      key: "ID",
      header: "ID",
      render: (row) => formatShortID(row.ID),
    },
    { key: "Driver", header: "Driver" },
    { key: "Scope", header: "Scope" },
  ] as ColumnDef<DockerNetworkRow>[],
};