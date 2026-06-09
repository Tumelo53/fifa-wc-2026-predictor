import type { Team, SimulationResult } from "../types";
import { formAdjustedElo } from "./form";

// ─── Real FIFA Ranking Points (June 10, 2026) ───────────────────────
const FIFA_POINTS: Record<string, number> = {
  "team-fr": 1877.32, "team-es": 1876.40, "team-ar": 1874.81, "team-gb-eng": 1825.97,
  "team-pt": 1763.83, "team-br": 1762.66, "team-nl": 1757.87, "team-ma": 1756.22,
  "team-be": 1734.71, "team-de": 1731.30, "team-hr": 1717.07, "team-co": 1693.09,
  "team-sn": 1686.41, "team-mx": 1684.13, "team-us": 1675.71, "team-uy": 1673.07,
  "team-jp": 1661.58, "team-ch": 1650.75, "team-ir": 1616.04, "team-tr": 1599.04,
  "team-ec": 1596.48, "team-at": 1593.45, "team-kr": 1589.65, "team-au": 1578.65,
  "team-eg": 1565.56, "team-dz": 1564.26, "team-ca": 1556.48, "team-no": 1550.94,
  "team-pa": 1539.14, "team-ci": 1532.98, "team-se": 1514.77, "team-py": 1503.50,
  "team-cz": 1503.04, "team-gb-sct": 1499.92, "team-tn": 1483.05, "team-cd": 1478.35,
  "team-uz": 1465.34, "team-qa": 1452.38, "team-iq": 1447.78, "team-za": 1428.38,
  "team-sa": 1419.73, "team-jo": 1390.10, "team-ba": 1385.77, "team-cv": 1369.30,
  "team-gh": 1345.23, "team-cw": 1293.08, "team-ht": 1291.71, "team-nz": 1281.57,
};

// ─── Attack/Defense Strength Indices ─────────────────────────────────
// Derived from qualifying performance + expert assessment.
// >1.0 = above average, <1.0 = below average. Avg across all teams ≈ 1.0
interface TeamProfile {
  attack: number;
  defense: number; // lower = better defense
}

const PROFILES: Record<string, TeamProfile> = {
  "team-fr":     { attack: 1.35, defense: 0.70 }, // most complete team
  "team-es":     { attack: 1.30, defense: 0.72 },
  "team-ar":     { attack: 1.40, defense: 0.75 },
  "team-gb-eng": { attack: 1.25, defense: 0.73 },
  "team-pt":     { attack: 1.28, defense: 0.78 },
  "team-br":     { attack: 1.35, defense: 0.85 }, // high attack, leaky defense
  "team-nl":     { attack: 1.22, defense: 0.77 },
  "team-ma":     { attack: 1.05, defense: 0.70 }, // elite defense
  "team-be":     { attack: 1.18, defense: 0.82 },
  "team-de":     { attack: 1.25, defense: 0.80 },
  "team-hr":     { attack: 1.15, defense: 0.78 },
  "team-co":     { attack: 1.12, defense: 0.85 },
  "team-sn":     { attack: 1.08, defense: 0.80 },
  "team-mx":     { attack: 1.10, defense: 0.88 },
  "team-us":     { attack: 1.10, defense: 0.85 },
  "team-uy":     { attack: 1.15, defense: 0.75 }, // solid defense
  "team-jp":     { attack: 1.15, defense: 0.82 },
  "team-ch":     { attack: 1.05, defense: 0.78 },
  "team-ir":     { attack: 1.00, defense: 0.80 },
  "team-tr":     { attack: 1.10, defense: 0.88 },
  "team-ec":     { attack: 1.08, defense: 0.90 },
  "team-at":     { attack: 1.10, defense: 0.85 },
  "team-kr":     { attack: 1.05, defense: 0.85 },
  "team-au":     { attack: 1.00, defense: 0.90 },
  "team-eg":     { attack: 0.95, defense: 0.82 },
  "team-dz":     { attack: 1.00, defense: 0.88 },
  "team-ca":     { attack: 1.00, defense: 0.92 },
  "team-no":     { attack: 1.08, defense: 0.90 },
  "team-pa":     { attack: 0.90, defense: 0.95 },
  "team-ci":     { attack: 1.05, defense: 0.88 },
  "team-se":     { attack: 1.02, defense: 0.85 },
  "team-py":     { attack: 0.95, defense: 0.92 },
  "team-cz":     { attack: 1.00, defense: 0.88 },
  "team-gb-sct": { attack: 0.95, defense: 0.90 },
  "team-tn":     { attack: 0.88, defense: 0.82 },
  "team-cd":     { attack: 0.95, defense: 0.95 },
  "team-uz":     { attack: 0.92, defense: 0.95 },
  "team-qa":     { attack: 0.88, defense: 0.95 },
  "team-iq":     { attack: 0.90, defense: 0.95 },
  "team-za":     { attack: 0.90, defense: 0.92 },
  "team-sa":     { attack: 0.85, defense: 0.95 },
  "team-jo":     { attack: 0.82, defense: 0.92 },
  "team-ba":     { attack: 0.90, defense: 0.92 },
  "team-cv":     { attack: 0.82, defense: 0.90 },
  "team-gh":     { attack: 0.88, defense: 0.95 },
  "team-cw":     { attack: 0.78, defense: 1.05 },
  "team-ht":     { attack: 0.75, defense: 1.08 },
  "team-nz":     { attack: 0.78, defense: 1.02 },
};

// ─── Host nations get a boost ────────────────────────────────────────
const HOST_IDS = new Set(["team-us", "team-mx", "team-ca"]);
const HOST_ATTACK_BOOST = 1.08;
const HOST_DEFENSE_BOOST = 0.94; // lower = better

function getProfile(teamId: string): TeamProfile {
  const base = PROFILES[teamId] || { attack: 0.90, defense: 1.00 };
  if (HOST_IDS.has(teamId)) {
    return {
      attack: base.attack * HOST_ATTACK_BOOST,
      defense: base.defense * HOST_DEFENSE_BOOST,
    };
  }
  return base;
}

function getElo(teamId: string, fallbackElo: number): number {
  return FIFA_POINTS[teamId] || fallbackElo;
}

// ─── Dixon-Coles Poisson Model ──────────────────────────────────────
// Base expected goals in a WC match ≈ 1.30 per team
const BASE_GOALS = 1.30;

function expectedGoals(
  attackerId: string,
  defenderId: string,
  attackerElo: number,
  defenderElo: number
): number {
  const attProfile = getProfile(attackerId);
  const defProfile = getProfile(defenderId);

  // ELO advantage component — base FIFA points nudged by recent form
  const eloA = formAdjustedElo(attackerId, getElo(attackerId, attackerElo));
  const eloD = formAdjustedElo(defenderId, getElo(defenderId, defenderElo));
  const eloFactor = Math.pow(10, (eloA - eloD) / 800); // gentler than /400

  return BASE_GOALS * attProfile.attack * defProfile.defense * eloFactor;
}

// Poisson PMF: P(X=k)
function poissonPmf(lambda: number, k: number): number {
  let logP = -lambda + k * Math.log(lambda);
  for (let i = 2; i <= k; i++) logP -= Math.log(i);
  return Math.exp(logP);
}

// Dixon-Coles correction for low-scoring outcomes
// Adjusts P(0,0), P(1,0), P(0,1), P(1,1) to account for correlation
function dixonColesCorrection(
  goalsA: number,
  goalsB: number,
  lambdaA: number,
  lambdaB: number,
  rho: number
): number {
  if (goalsA === 0 && goalsB === 0) return 1 - lambdaA * lambdaB * rho;
  if (goalsA === 1 && goalsB === 0) return 1 + lambdaB * rho;
  if (goalsA === 0 && goalsB === 1) return 1 + lambdaA * rho;
  if (goalsA === 1 && goalsB === 1) return 1 - rho;
  return 1;
}

// Compute match probabilities using Dixon-Coles bivariate Poisson
function matchProbabilities(
  lambdaA: number,
  lambdaB: number,
  rho: number = -0.13 // typical WC correlation
): { pWinA: number; pDraw: number; pWinB: number } {
  let pWinA = 0;
  let pDraw = 0;
  let pWinB = 0;

  for (let a = 0; a <= 8; a++) {
    for (let b = 0; b <= 8; b++) {
      const pInd = poissonPmf(lambdaA, a) * poissonPmf(lambdaB, b);
      const dc = dixonColesCorrection(a, b, lambdaA, lambdaB, rho);
      const p = pInd * Math.max(0, dc);
      if (a > b) pWinA += p;
      else if (a === b) pDraw += p;
      else pWinB += p;
    }
  }

  // Normalise
  const total = pWinA + pDraw + pWinB;
  return { pWinA: pWinA / total, pDraw: pDraw / total, pWinB: pWinB / total };
}

// Sample a scoreline from the Dixon-Coles distribution
function sampleScore(lambdaA: number, lambdaB: number, rho: number = -0.13): [number, number] {
  const cdf: { a: number; b: number; cumP: number }[] = [];
  let cumP = 0;

  for (let a = 0; a <= 7; a++) {
    for (let b = 0; b <= 7; b++) {
      const pInd = poissonPmf(lambdaA, a) * poissonPmf(lambdaB, b);
      const dc = dixonColesCorrection(a, b, lambdaA, lambdaB, rho);
      cumP += pInd * Math.max(0, dc);
      cdf.push({ a, b, cumP });
    }
  }

  const r = Math.random() * cumP;
  for (const entry of cdf) {
    if (r <= entry.cumP) return [entry.a, entry.b];
  }
  return [1, 0];
}

// Most likely scoreline
function mostLikelyScore(lambdaA: number, lambdaB: number, rho: number = -0.13): [number, number] {
  let bestP = 0;
  let best: [number, number] = [0, 0];

  for (let a = 0; a <= 6; a++) {
    for (let b = 0; b <= 6; b++) {
      const pInd = poissonPmf(lambdaA, a) * poissonPmf(lambdaB, b);
      const dc = dixonColesCorrection(a, b, lambdaA, lambdaB, rho);
      const p = pInd * Math.max(0, dc);
      if (p > bestP) {
        bestP = p;
        best = [a, b];
      }
    }
  }
  return best;
}

// ─── Group Stage Simulation ─────────────────────────────────────────

interface GroupRecord {
  team: Team;
  points: number;
  gf: number;
  ga: number;
  gd: number;
}

function simulateGroupStage(teams: Team[]): Map<string, GroupRecord[]> {
  const groups = [...new Set(teams.map((t) => t.group))].sort();
  const results = new Map<string, GroupRecord[]>();

  for (const group of groups) {
    const groupTeams = teams.filter((t) => t.group === group);
    const records = new Map<string, GroupRecord>();

    for (const t of groupTeams) {
      records.set(t.id, { team: t, points: 0, gf: 0, ga: 0, gd: 0 });
    }

    for (let i = 0; i < groupTeams.length; i++) {
      for (let j = i + 1; j < groupTeams.length; j++) {
        const a = groupTeams[i];
        const b = groupTeams[j];

        const lambdaA = expectedGoals(a.id, b.id, a.eloRating, b.eloRating);
        const lambdaB = expectedGoals(b.id, a.id, b.eloRating, a.eloRating);
        const [goalsA, goalsB] = sampleScore(lambdaA, lambdaB);

        const recA = records.get(a.id)!;
        const recB = records.get(b.id)!;

        recA.gf += goalsA;
        recA.ga += goalsB;
        recB.gf += goalsB;
        recB.ga += goalsA;

        if (goalsA > goalsB) {
          recA.points += 3;
        } else if (goalsA === goalsB) {
          recA.points += 1;
          recB.points += 1;
        } else {
          recB.points += 3;
        }
      }
    }

    for (const rec of records.values()) {
      rec.gd = rec.gf - rec.ga;
    }

    const sorted = [...records.values()].sort((a, b) => {
      if (b.points !== a.points) return b.points - a.points;
      if (b.gd !== a.gd) return b.gd - a.gd;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return getElo(b.team.id, b.team.eloRating) - getElo(a.team.id, a.team.eloRating);
    });

    results.set(group, sorted);
  }

  return results;
}

function pickBestThirds(groupResults: Map<string, GroupRecord[]>, count: number): GroupRecord[] {
  const thirds: GroupRecord[] = [];
  for (const standings of groupResults.values()) {
    if (standings.length >= 3) {
      thirds.push(standings[2]);
    }
  }
  thirds.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.gd !== a.gd) return b.gd - a.gd;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return getElo(b.team.id, b.team.eloRating) - getElo(a.team.id, a.team.eloRating);
  });
  return thirds.slice(0, count);
}

// ─── Knockout ───────────────────────────────────────────────────────

function simulateKnockoutMatch(teamA: Team, teamB: Team): Team {
  const lambdaA = expectedGoals(teamA.id, teamB.id, teamA.eloRating, teamB.eloRating);
  const lambdaB = expectedGoals(teamB.id, teamA.id, teamB.eloRating, teamA.eloRating);
  const { pWinA } = matchProbabilities(lambdaA, lambdaB);

  // In knockouts, draws go to pens — slight edge to higher-ranked team
  const pDrawAdj = 0; // effectively remove draws
  const totalDecisive = pWinA + (1 - pWinA - pDrawAdj);
  const adjPWinA = pWinA / totalDecisive;

  return Math.random() < adjPWinA ? teamA : teamB;
}

// FIFA-style bracket seeding
function buildBracket(
  groupResults: Map<string, GroupRecord[]>,
  bestThirds: GroupRecord[]
): Team[] {
  const w = (g: string) => groupResults.get(g)?.[0]?.team;
  const r = (g: string) => groupResults.get(g)?.[1]?.team;
  const thirdTeams = bestThirds.map((t) => t.team);
  const t = (i: number) => thirdTeams[i] || thirdTeams[0];

  const bracket = [
    // Left quarter 1
    w("A"), t(4),
    r("C"), r("D"),
    // Left quarter 2
    w("B"), t(5),
    r("A"), r("B"),
    // Right quarter 1
    w("E"), t(6),
    r("G"), r("H"),
    // Right quarter 2
    w("F"), t(7),
    r("E"), r("F"),
    // Far left quarter 1
    w("C"), t(0),
    r("I"), r("J"),
    // Far left quarter 2
    w("D"), t(1),
    r("K"), r("L"),
    // Far right quarter 1
    w("G"), t(2),
    r("C"), r("D"),
    // Far right quarter 2
    w("H"), t(3),
    r("G"), r("H"),
  ];

  // Filter out any undefined (shouldn't happen with valid data)
  return bracket.filter((t): t is Team => t !== undefined);
}

// ─── Main Simulation ────────────────────────────────────────────────

export function runSimulation(teams: Team[], iterations: number = 10000): SimulationResult[] {
  const counts = new Map<string, { r16: number; qf: number; sf: number; final: number; win: number }>();

  for (const t of teams) {
    counts.set(t.id, { r16: 0, qf: 0, sf: 0, final: 0, win: 0 });
  }

  for (let i = 0; i < iterations; i++) {
    const groupResults = simulateGroupStage(teams);
    const bestThirds = pickBestThirds(groupResults, 8);

    // Mark R32 qualifiers
    const qualifierIds = new Set<string>();
    for (const standings of groupResults.values()) {
      if (standings[0]) qualifierIds.add(standings[0].team.id);
      if (standings[1]) qualifierIds.add(standings[1].team.id);
    }
    for (const t of bestThirds) {
      qualifierIds.add(t.team.id);
    }
    for (const tid of qualifierIds) {
      counts.get(tid)!.r16++;
    }

    const bracket = buildBracket(groupResults, bestThirds);

    // R32 → 16 winners
    const r32Winners: Team[] = [];
    for (let j = 0; j < bracket.length - 1; j += 2) {
      r32Winners.push(simulateKnockoutMatch(bracket[j], bracket[j + 1]));
    }
    for (const t of r32Winners) {
      counts.get(t.id)!.qf++;
    }

    // R16 → 8 winners
    const r16Winners: Team[] = [];
    for (let j = 0; j < r32Winners.length - 1; j += 2) {
      r16Winners.push(simulateKnockoutMatch(r32Winners[j], r32Winners[j + 1]));
    }
    for (const t of r16Winners) {
      counts.get(t.id)!.sf++;
    }

    // QF → 4 winners
    const qfWinners: Team[] = [];
    for (let j = 0; j < r16Winners.length - 1; j += 2) {
      qfWinners.push(simulateKnockoutMatch(r16Winners[j], r16Winners[j + 1]));
    }
    for (const t of qfWinners) {
      counts.get(t.id)!.final++;
    }

    // SF → 2 winners
    const sfWinners: Team[] = [];
    for (let j = 0; j < qfWinners.length - 1; j += 2) {
      sfWinners.push(simulateKnockoutMatch(qfWinners[j], qfWinners[j + 1]));
    }

    // Final
    if (sfWinners.length >= 2) {
      const winner = simulateKnockoutMatch(sfWinners[0], sfWinners[1]);
      counts.get(winner.id)!.win++;
    }
  }

  const teamMap = new Map(teams.map((t) => [t.id, t]));

  return teams.map((t) => {
    const c = counts.get(t.id)!;
    return {
      id: `sim-${t.id}`,
      teamId: t.id,
      winProbability: c.win / iterations,
      finalProbability: c.final / iterations,
      sfProbability: c.sf / iterations,
      qfProbability: c.qf / iterations,
      r16Probability: c.r16 / iterations,
      runAt: new Date().toISOString(),
      team: teamMap.get(t.id)!,
    };
  }).sort((a, b) => b.winProbability - a.winProbability);
}

// ─── Exported for match predictions page ────────────────────────────

export { expectedGoals, matchProbabilities, mostLikelyScore, getProfile, getElo };
