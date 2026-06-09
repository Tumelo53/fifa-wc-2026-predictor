import type { Team, Match } from "../types";
import {
  expectedGoals,
  matchProbabilities,
  mostLikelyScore,
  getElo,
} from "./simulation";
import { calculateGroupStandings, getBestThirdPlaceTeams } from "./standings";
import type { GroupStanding } from "../types";

export type KnockoutStage = "R32" | "R16" | "QF" | "SF" | "THIRD" | "FINAL";

export interface KnockoutPrediction {
  stage: KnockoutStage;
  matchLabel: string;
  teamA: Team;
  teamB: Team;
  scoreA: number;
  scoreB: number;
  winProbA: number;
  winProbB: number;
  winner: Team;
}

export interface FullTournamentPrediction {
  groupStandings: Map<string, GroupStanding[]>;
  bestThirds: GroupStanding[];
  knockout: {
    r32: KnockoutPrediction[];
    r16: KnockoutPrediction[];
    qf: KnockoutPrediction[];
    sf: KnockoutPrediction[];
    third: KnockoutPrediction;
    final: KnockoutPrediction;
  };
  champion: Team;
  runnerUp: Team;
  thirdPlace: Team;
}

function predictMatch(
  teamA: Team,
  teamB: Team,
  stage: KnockoutStage,
  label: string
): KnockoutPrediction {
  const lambdaA = expectedGoals(teamA.id, teamB.id, teamA.eloRating, teamB.eloRating);
  const lambdaB = expectedGoals(teamB.id, teamA.id, teamB.eloRating, teamA.eloRating);
  const { pWinA, pWinB } = matchProbabilities(lambdaA, lambdaB);
  const [scoreA, scoreB] = mostLikelyScore(lambdaA, lambdaB);

  // In knockout, must have a winner. If predicted draw, give edge to favourite
  let finalScoreA = scoreA;
  let finalScoreB = scoreB;
  if (finalScoreA === finalScoreB) {
    // Simulate penalties — stronger team edges it
    if (pWinA >= pWinB) {
      finalScoreA += 1; // represented as win after pens
    } else {
      finalScoreB += 1;
    }
  }

  const winner = finalScoreA > finalScoreB ? teamA : teamB;

  return {
    stage,
    matchLabel: label,
    teamA,
    teamB,
    scoreA: finalScoreA,
    scoreB: finalScoreB,
    winProbA: pWinA / (pWinA + pWinB),
    winProbB: pWinB / (pWinA + pWinB),
    winner,
  };
}

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

export function predictFullTournament(
  teams: Team[],
  matches: Match[]
): FullTournamentPrediction {
  // ─── Step 1: Predict group stage scores and compute standings ───
  const groupMatches = matches.filter((m) => m.stage === "GROUP");
  const aiPredictions = new Map<string, { scoreA: number; scoreB: number }>();

  for (const match of groupMatches) {
    const lambdaA = expectedGoals(
      match.teamA.id, match.teamB.id,
      match.teamA.eloRating, match.teamB.eloRating
    );
    const lambdaB = expectedGoals(
      match.teamB.id, match.teamA.id,
      match.teamB.eloRating, match.teamA.eloRating
    );
    const [scoreA, scoreB] = mostLikelyScore(lambdaA, lambdaB);
    aiPredictions.set(match.id, { scoreA, scoreB });
  }

  const groupStandings = new Map<string, GroupStanding[]>();
  for (const group of GROUPS) {
    const groupTeams = teams.filter((t) => t.group === group);
    const gMatches = groupMatches.filter((m) => m.groupName === group);
    groupStandings.set(group, calculateGroupStandings(groupTeams, gMatches, aiPredictions));
  }

  const bestThirds = getBestThirdPlaceTeams(groupStandings, 8);

  // ─── Step 2: Build R32 bracket ──────────────────────────────────
  const w = (g: string) => groupStandings.get(g)![0]?.team;
  const ru = (g: string) => groupStandings.get(g)![1]?.team;

  // Sort best thirds by ELO for seeding
  const thirds = [...bestThirds].sort(
    (a, b) => getElo(b.team.id, b.team.eloRating) - getElo(a.team.id, a.team.eloRating)
  );
  // 8 best third-place teams (already strength-sorted above)
  const thirdTeams = thirds.slice(0, 8).map((s) => s.team);

  // Guard: a group winner must not meet the 3rd-place team from their own group
  const winnersAH = [w("A"), w("B"), w("C"), w("D"), w("E"), w("F"), w("G"), w("H")];
  for (let i = 0; i < winnersAH.length; i++) {
    if (thirdTeams[i] && winnersAH[i] && thirdTeams[i].group === winnersAH[i].group) {
      const swap = (i + 1) % thirdTeams.length;
      [thirdTeams[i], thirdTeams[swap]] = [thirdTeams[swap], thirdTeams[i]];
    }
  }

  // R32 matchups — all 12 winners + 12 runners-up + 8 best thirds, each once.
  // Winners A–H meet the best thirds; winners I–L and the runners-up cross over.
  const r32Matchups: { a: Team; b: Team; label: string }[] = [
    { a: w("A"), b: thirdTeams[0], label: "R32-1" },
    { a: w("B"), b: thirdTeams[1], label: "R32-2" },
    { a: w("C"), b: thirdTeams[2], label: "R32-3" },
    { a: w("D"), b: thirdTeams[3], label: "R32-4" },
    { a: w("E"), b: thirdTeams[4], label: "R32-5" },
    { a: w("F"), b: thirdTeams[5], label: "R32-6" },
    { a: w("G"), b: thirdTeams[6], label: "R32-7" },
    { a: w("H"), b: thirdTeams[7], label: "R32-8" },
    { a: w("I"), b: ru("B"), label: "R32-9" },
    { a: w("J"), b: ru("A"), label: "R32-10" },
    { a: w("K"), b: ru("D"), label: "R32-11" },
    { a: w("L"), b: ru("C"), label: "R32-12" },
    { a: ru("E"), b: ru("L"), label: "R32-13" },
    { a: ru("F"), b: ru("K"), label: "R32-14" },
    { a: ru("G"), b: ru("J"), label: "R32-15" },
    { a: ru("H"), b: ru("I"), label: "R32-16" },
  ];

  const r32: KnockoutPrediction[] = r32Matchups.map((m) =>
    predictMatch(m.a, m.b, "R32", m.label)
  );

  // ─── Step 3: R16 ───────────────────────────────────────────────
  const r16: KnockoutPrediction[] = [];
  for (let i = 0; i < r32.length; i += 2) {
    r16.push(
      predictMatch(
        r32[i].winner,
        r32[i + 1].winner,
        "R16",
        `R16-${r16.length + 1}`
      )
    );
  }

  // ─── Step 4: QF ────────────────────────────────────────────────
  const qf: KnockoutPrediction[] = [];
  for (let i = 0; i < r16.length; i += 2) {
    qf.push(
      predictMatch(
        r16[i].winner,
        r16[i + 1].winner,
        "QF",
        `QF-${qf.length + 1}`
      )
    );
  }

  // ─── Step 5: SF ────────────────────────────────────────────────
  const sf: KnockoutPrediction[] = [];
  for (let i = 0; i < qf.length; i += 2) {
    sf.push(
      predictMatch(
        qf[i].winner,
        qf[i + 1].winner,
        "SF",
        `SF-${sf.length + 1}`
      )
    );
  }

  // ─── Step 6: Third place & Final ───────────────────────────────
  const sfLosers = sf.map((m) => (m.winner === m.teamA ? m.teamB : m.teamA));
  const third = predictMatch(sfLosers[0], sfLosers[1], "THIRD", "3rd Place");
  const final = predictMatch(sf[0].winner, sf[1].winner, "FINAL", "Final");

  return {
    groupStandings,
    bestThirds,
    knockout: { r32, r16, qf, sf, third, final },
    champion: final.winner,
    runnerUp: final.winner === final.teamA ? final.teamB : final.teamA,
    thirdPlace: third.winner,
  };
}
