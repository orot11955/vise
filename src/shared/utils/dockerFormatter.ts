export function formatShortStatus(status: string): string {
  if (!status) return "";
  if (status.startsWith("Up")) return "Up";
  if (status.startsWith("Exited")) return "Exited";
  return status.split(" ")[0];
}

export function formatShortPorts(ports: string): string {
  if (!ports) return "";
  const first = ports.split(",")[0].trim();

  const m = first.match(/:(\d+)->(.+)/);
  if (!m) return first;
  return `${m[1]}→${m[2]}`;
}

export function formatShortSize(size: string): string {
  if (!size) return "";
  return size.split(" ")[0];
}

export function formatUsedFromPair(pair: string): string {
  if (!pair) return "";
  return pair.split("/")[0].trim();
}

export function formatCompactPair(pair: string): string {
  if (!pair) return "";
  return pair.replace(/\s+/g, "");
}

export function formatShortID(id: string): string {
  if (!id) return "";
  return id.slice(0, 12);
}

export function formatShortRelativeTime(value: string): string {
  if (!value) return "";
  const lower = value.toLowerCase().trim();

  const numericMatch = lower.match(/(\d+)\s+([a-z]+)/);
  if (numericMatch) {
    const num = numericMatch[1];
    const unit = numericMatch[2];

    if (unit.startsWith("sec")) return `${num}s`;
    if (unit.startsWith("min")) return `${num}m`;
    if (unit.startsWith("hour")) return `${num}h`;
    if (unit.startsWith("day")) return `${num}d`;
    if (unit.startsWith("week")) return `${num}w`;
    if (unit.startsWith("month")) return `${num}mo`;
    if (unit.startsWith("year")) return `${num}y`;

    return value;
  }

  if (lower.includes("second")) return "1s";
  if (lower.includes("minute")) return "1m";
  if (lower.includes("hour")) return "1h";
  if (lower.includes("day")) return "1d";
  if (lower.includes("week")) return "1w";
  if (lower.includes("month")) return "1mo";
  if (lower.includes("year")) return "1y";

  return value;
}

export function formatShortImageCreated(created: string): string {
  return formatShortRelativeTime(created);
}

export function formatShortRunningFor(value: string): string {
  return formatShortRelativeTime(value);
}