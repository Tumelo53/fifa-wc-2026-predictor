import type { Team } from "../types";

export type RoundIndex = 0 | 1 | 2 | 3 | 4; // R32, R16, QF, SF, Final

export const ROUND_NAMES: Record<RoundIndex, string> = {
  0: "Round of 32",
  1: "Round of 16",
  2: "Quarter-Finals",
  3: "Semi-Finals",
  4: "Final",
};

export const ROUND_SHORT: Record<RoundIndex, string> = {
  0: "R32",
  1: "R16",
  2: "QF",
  3: "SF",
  4: "F",
};

export interface BracketMatch {
  id: string;
  round: RoundIndex;
  label: string;       // e.g. "R32-1"
  // R32 matches carry concrete seed teams; later rounds reference feeders.
  seedA?: Team;
  seedB?: Team;
  feederA?: string;    // match id feeding slot A
  feederB?: string;    // match id feeding slot B
}

export type SlotResolution =
  | { kind: "team"; team: Team }
  | { kind: "pair"; candidates: [Team, Team]; fromLabel: string }
  | { kind: "tbd"; fromLabel: string };

export type WinnerMap = Record<string, string>; // matchId -> winning teamId

/** Build the full R32→Final structure from the 16 seeded R32 pairs. */
export function buildBracket(r32Seeds: { teamA: Team; teamB: Team }[]): BracketMatch[] {
  const matches: BracketMatch[] = [];

  // Round 0: R32 (16 matches) with concrete teams
  r32Seeds.forEach((seed, i) => {
    matches.push({
      id: `r32-${i}`,
      round: 0,
      label: `R32-${i + 1}`,
      seedA: seed.teamA,
      seedB: seed.teamB,
    });
  });

  // Rounds 1..4 fed by pairs of the previous round
  const roundSizes: { round: RoundIndex; count: number; prefix: string }[] = [
    { round: 1, count: 8, prefix: "r16" },
    { round: 2, count: 4, prefix: "qf" },
    { round: 3, count: 2, prefix: "sf" },
    { round: 4, count: 1, prefix: "final" },
  ];

  const prevPrefixes = ["r32", "r16", "qf", "sf"];

  roundSizes.forEach(({ round, count, prefix }, ri) => {
    const prev = prevPrefixes[ri];
    for (let i = 0; i < count; i++) {
      matches.push({
        id: `${prefix}-${i}`,
        round,
        label: `${ROUND_SHORT[round]}-${i + 1}`,
        feederA: `${prev}-${i * 2}`,
        feederB: `${prev}-${i * 2 + 1}`,
      });
    }
  });

  return matches;
}

export function getMatch(matches: BracketMatch[], id: string): BracketMatch | undefined {
  return matches.find((m) => m.id === id);
}

/** Resolve what currently occupies a slot (concrete team / two possibilities / unknown). */
export function resolveSlot(
  matches: BracketMatch[],
  matchId: string,
  side: "A" | "B",
  winners: WinnerMap,
  teamById: Map<string, Team>
): SlotResolution {
  const match = getMatch(matches, matchId);
  if (!match) return { kind: "tbd", fromLabel: "?" };

  const seed = side === "A" ? match.seedA : match.seedB;
  if (seed) return { kind: "team", team: seed };

  const feederId = side === "A" ? match.feederA : match.feederB;
  if (!feederId) return { kind: "tbd", fromLabel: "?" };

  const feeder = getMatch(matches, feederId);
  const feederLabel = feeder?.label ?? "?";

  // Feeder already decided → concrete team
  const decidedId = winners[feederId];
  if (decidedId) {
    const team = teamById.get(decidedId);
    if (team) return { kind: "team", team };
  }

  // Not decided → look at the feeder's two participants
  const a = resolveSlot(matches, feederId, "A", winners, teamById);
  const b = resolveSlot(matches, feederId, "B", winners, teamById);
  if (a.kind === "team" && b.kind === "team") {
    return { kind: "pair", candidates: [a.team, b.team], fromLabel: feederLabel };
  }
  return { kind: "tbd", fromLabel: feederLabel };
}

/** Concrete teams currently contesting a match (used to validate winners). */
function concreteParticipants(
  matches: BracketMatch[],
  matchId: string,
  winners: WinnerMap,
  teamById: Map<string, Team>
): string[] {
  const ids: string[] = [];
  const a = resolveSlot(matches, matchId, "A", winners, teamById);
  const b = resolveSlot(matches, matchId, "B", winners, teamById);
  if (a.kind === "team") ids.push(a.team.id);
  if (b.kind === "team") ids.push(b.team.id);
  return ids;
}

/**
 * Set a winner, then prune any downstream picks that are no longer valid
 * (because the path that produced them changed).
 */
export function pickWinner(
  matches: BracketMatch[],
  winners: WinnerMap,
  matchId: string,
  teamId: string,
  teamById: Map<string, Team>
): WinnerMap {
  const next: WinnerMap = { ...winners, [matchId]: teamId };

  // Forward prune in round order
  const ordered = [...matches].sort((a, b) => a.round - b.round);
  for (const m of ordered) {
    if (m.round === 0) continue; // R32 always valid (concrete seeds)
    const w = next[m.id];
    if (!w) continue;
    const valid = concreteParticipants(matches, m.id, next, teamById);
    if (!valid.includes(w)) {
      delete next[m.id];
    }
  }
  return next;
}

/** Champion = winner of the final, if decided. */
export function getChampion(winners: WinnerMap, teamById: Map<string, Team>): Team | null {
  const id = winners["final-0"];
  return id ? teamById.get(id) ?? null : null;
}
