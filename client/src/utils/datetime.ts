// All match kickoff instants are stored as UTC. South African viewers want
// SAST (Africa/Johannesburg, UTC+2). These helpers format consistently.

const SAST = "Africa/Johannesburg";

/** e.g. "Thu 11 Jun" */
export function formatMatchDateSAST(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: SAST,
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

/** e.g. "21:00" (24-hour SAST) */
export function formatMatchTimeSAST(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    timeZone: SAST,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** e.g. "Thu 11 Jun · 21:00 SAST" */
export function formatMatchDateTimeSAST(iso: string): string {
  return `${formatMatchDateSAST(iso)} · ${formatMatchTimeSAST(iso)} SAST`;
}
