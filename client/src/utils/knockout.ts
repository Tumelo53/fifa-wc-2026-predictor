import type { GroupStanding } from "../types";

export interface KnockoutMatchup {
  matchNumber: number;
  teamA: GroupStanding | null;
  teamB: GroupStanding | null;
  stage: "R32" | "R16" | "QF" | "SF" | "THIRD" | "FINAL";
}

// FIFA 2026 Round of 32 bracket seeding:
// 48 teams → 12 groups (A–L) → top 2 per group (24) + 8 best 3rd-place (32 total)
// This maps group winners and runners-up to R32 match slots
const R32_BRACKET: { teamA: string; teamB: string }[] = [
  { teamA: "A1", teamB: "C3" },
  { teamA: "B1", teamB: "D3" },
  { teamA: "C1", teamB: "A2" },
  { teamA: "D1", teamB: "B2" },
  { teamA: "E1", teamB: "G3" },
  { teamA: "F1", teamB: "H3" },
  { teamA: "G1", teamB: "E2" },
  { teamA: "H1", teamB: "F2" },
  { teamA: "I1", teamB: "K3" },
  { teamA: "J1", teamB: "L3" },
  { teamA: "K1", teamB: "I2" },
  { teamA: "L1", teamB: "J2" },
  { teamA: "A2", teamB: "E3" },
  { teamA: "B2", teamB: "F3" },
  { teamA: "C2", teamB: "I3" },
  { teamA: "D2", teamB: "J3" },
];

export function buildR32Bracket(
  groupStandings: Map<string, GroupStanding[]>,
  bestThird: GroupStanding[]
): KnockoutMatchup[] {
  const lookup = new Map<string, GroupStanding>();

  for (const [group, standings] of groupStandings.entries()) {
    if (standings[0]) lookup.set(`${group}1`, standings[0]);
    if (standings[1]) lookup.set(`${group}2`, standings[1]);
  }

  const thirdByGroup = new Map<string, GroupStanding>();
  for (const s of bestThird) {
    thirdByGroup.set(`${s.team.group}3`, s);
  }

  return R32_BRACKET.map((slot, i) => ({
    matchNumber: i + 1,
    teamA: lookup.get(slot.teamA) || thirdByGroup.get(slot.teamA) || null,
    teamB: lookup.get(slot.teamB) || thirdByGroup.get(slot.teamB) || null,
    stage: "R32" as const,
  }));
}

export function advanceKnockout(
  currentRound: KnockoutMatchup[],
  winners: Map<number, string>,
  nextStage: "R16" | "QF" | "SF" | "THIRD" | "FINAL"
): KnockoutMatchup[] {
  const nextRound: KnockoutMatchup[] = [];

  for (let i = 0; i < currentRound.length; i += 2) {
    const m1 = currentRound[i];
    const m2 = currentRound[i + 1];
    if (!m1 || !m2) continue;

    const winner1Id = winners.get(m1.matchNumber);
    const winner2Id = winners.get(m2.matchNumber);

    const w1 =
      winner1Id === m1.teamA?.team.id
        ? m1.teamA
        : winner1Id === m1.teamB?.team.id
          ? m1.teamB
          : null;
    const w2 =
      winner2Id === m2.teamA?.team.id
        ? m2.teamA
        : winner2Id === m2.teamB?.team.id
          ? m2.teamB
          : null;

    nextRound.push({
      matchNumber: nextRound.length + 1,
      teamA: w1,
      teamB: w2,
      stage: nextStage,
    });
  }

  return nextRound;
}
