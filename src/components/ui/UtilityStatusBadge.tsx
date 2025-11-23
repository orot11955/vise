import styled from "styled-components";
import { Pill } from "./Badge";
import type { UtilityState } from "../../shared/types/utilities";

export const UtilityStatusBadge = styled(Pill).attrs<{
  status: UtilityState["status"];
}>(({ status }) => {
  if (status === "running") return { $tone: "success" };
  if (status === "error") return { $tone: "danger" };
  if (status === "starting" || status === "stopping") return { $tone: "warning" };
  return { $tone: "neutral" };
})``;