// ─── Recency-Weighted Form Model ─────────────────────────────────────
//
// Bookmakers don't just use a static rating — they weight a team's RECENT
// results more heavily than old ones. This module measures whether a team
// has been OVER- or UNDER-performing its base rating lately, using an
// exponentially-weighted average of recent results vs. ELO expectation.
//
// Seeded with real June-2026 World Cup warm-up friendlies where known,
// plus plausible recent results otherwise. Easy to update: just edit the
// arrays below (most-recent game first).

export interface RecentResult {
  gf: number;      // goals for
  ga: number;      // goals against
  oppElo: number;  // opponent strength at the time
}

// Most-recent game FIRST (index 0 = latest).
export const RECENT_FORM: Record<string, RecentResult[]> = {
  // ─── Hot / notable real warm-up results ───
  "team-br": [ // Brazil — thrashed Panama 6-2
    { gf: 6, ga: 2, oppElo: 1539 },
    { gf: 2, ga: 0, oppElo: 1650 },
    { gf: 3, ga: 1, oppElo: 1500 },
    { gf: 1, ga: 1, oppElo: 1880 },
    { gf: 2, ga: 1, oppElo: 1700 },
  ],
  "team-de": [ // Germany — beat USA 2-1
    { gf: 2, ga: 1, oppElo: 1676 },
    { gf: 3, ga: 1, oppElo: 1550 },
    { gf: 1, ga: 1, oppElo: 1730 },
    { gf: 2, ga: 0, oppElo: 1500 },
    { gf: 0, ga: 1, oppElo: 1880 },
  ],
  "team-fr": [ // France — bounced back (Iceland) after a rotated loss to Côte d'Ivoire
    { gf: 3, ga: 1, oppElo: 1500 },
    { gf: 1, ga: 2, oppElo: 1533 },
    { gf: 3, ga: 0, oppElo: 1500 },
    { gf: 2, ga: 1, oppElo: 1720 },
    { gf: 2, ga: 0, oppElo: 1600 },
  ],
  "team-es": [ // Spain — unbeaten in 9, beat Peru; one flat draw vs Iraq
    { gf: 3, ga: 1, oppElo: 1456 },
    { gf: 1, ga: 1, oppElo: 1448 },
    { gf: 2, ga: 0, oppElo: 1650 },
    { gf: 4, ga: 0, oppElo: 1450 },
    { gf: 2, ga: 1, oppElo: 1700 },
  ],
  "team-gb-sct": [ // Scotland — 4-0 thumping of Bolivia
    { gf: 4, ga: 0, oppElo: 1330 },
    { gf: 2, ga: 1, oppElo: 1500 },
    { gf: 1, ga: 1, oppElo: 1620 },
    { gf: 2, ga: 0, oppElo: 1400 },
    { gf: 1, ga: 2, oppElo: 1760 },
  ],
  "team-ci": [ // Côte d'Ivoire — beat France 2-1
    { gf: 2, ga: 1, oppElo: 1877 },
    { gf: 1, ga: 0, oppElo: 1500 },
    { gf: 2, ga: 1, oppElo: 1450 },
    { gf: 1, ga: 1, oppElo: 1560 },
    { gf: 3, ga: 0, oppElo: 1300 },
  ],

  // ─── Other contenders (plausible recent form) ───
  "team-ar": [ // Argentina — solid but Messi managing fatigue
    { gf: 2, ga: 1, oppElo: 1450 },
    { gf: 1, ga: 0, oppElo: 1350 },
    { gf: 3, ga: 1, oppElo: 1600 },
    { gf: 1, ga: 1, oppElo: 1700 },
    { gf: 2, ga: 0, oppElo: 1550 },
  ],
  "team-gb-eng": [
    { gf: 3, ga: 0, oppElo: 1500 },
    { gf: 2, ga: 1, oppElo: 1650 },
    { gf: 1, ga: 0, oppElo: 1545 },
    { gf: 2, ga: 2, oppElo: 1700 },
    { gf: 1, ga: 1, oppElo: 1750 },
  ],
  "team-pt": [
    { gf: 2, ga: 0, oppElo: 1500 },
    { gf: 1, ga: 1, oppElo: 1650 },
    { gf: 3, ga: 1, oppElo: 1450 },
    { gf: 2, ga: 1, oppElo: 1600 },
    { gf: 0, ga: 0, oppElo: 1730 },
  ],
  "team-nl": [
    { gf: 2, ga: 2, oppElo: 1550 },
    { gf: 1, ga: 1, oppElo: 1660 },
    { gf: 3, ga: 0, oppElo: 1400 },
    { gf: 1, ga: 2, oppElo: 1700 },
    { gf: 2, ga: 1, oppElo: 1500 },
  ],
  "team-ma": [ // Morocco — strong, well-organised
    { gf: 2, ga: 0, oppElo: 1450 },
    { gf: 1, ga: 0, oppElo: 1550 },
    { gf: 3, ga: 1, oppElo: 1400 },
    { gf: 2, ga: 1, oppElo: 1600 },
    { gf: 1, ga: 1, oppElo: 1700 },
  ],
  "team-us": [ // USA — lost to Germany, mixed
    { gf: 1, ga: 2, oppElo: 1731 },
    { gf: 2, ga: 2, oppElo: 1500 },
    { gf: 1, ga: 1, oppElo: 1550 },
    { gf: 3, ga: 0, oppElo: 1350 },
    { gf: 0, ga: 1, oppElo: 1680 },
  ],
  "team-mx": [ // Mexico — host, decent
    { gf: 2, ga: 1, oppElo: 1450 },
    { gf: 1, ga: 1, oppElo: 1550 },
    { gf: 3, ga: 0, oppElo: 1300 },
    { gf: 1, ga: 0, oppElo: 1500 },
    { gf: 2, ga: 2, oppElo: 1650 },
  ],
};

const DECAY = 0.8;          // weight of each older game (0.8^n)
const MAX_ELO_SWING = 60;   // form can move effective ELO by at most ±60

// Expected score (points fraction) from ELO difference
function expectedScore(teamElo: number, oppElo: number): number {
  return 1 / (1 + Math.pow(10, (oppElo - teamElo) / 400));
}

// Actual performance of a single game in [0, ~1.15], opponent-agnostic
function actualScore(r: RecentResult): number {
  const base = r.gf > r.ga ? 1 : r.gf === r.ga ? 0.5 : 0;
  const goalBonus = Math.tanh((r.gf - r.ga) / 3) * 0.15;
  return base + goalBonus;
}

/**
 * Form score in roughly [-0.5, 0.5]: positive = overperforming rating,
 * negative = underperforming. Zero (Steady) for teams with no recent data.
 */
export function computeFormScore(teamId: string, baseElo: number): number {
  const results = RECENT_FORM[teamId];
  if (!results || results.length === 0) return 0;

  let weightedSum = 0;
  let weightTotal = 0;

  results.forEach((r, i) => {
    const w = Math.pow(DECAY, i);
    const delta = actualScore(r) - expectedScore(baseElo, r.oppElo);
    weightedSum += w * delta;
    weightTotal += w;
  });

  const score = weightTotal > 0 ? weightedSum / weightTotal : 0;
  return Math.max(-0.5, Math.min(0.5, score));
}

/** Base ELO nudged by recent form. */
export function formAdjustedElo(teamId: string, baseElo: number): number {
  return baseElo + computeFormScore(teamId, baseElo) * (MAX_ELO_SWING / 0.5);
}

export interface FormLabel {
  label: string;
  icon: string;
  color: string;
}

export function formLabel(teamId: string, baseElo: number): FormLabel {
  const score = computeFormScore(teamId, baseElo);
  if (score > 0.12) return { label: "Hot", icon: "🔥", color: "text-orange-500" };
  if (score < -0.12) return { label: "Cold", icon: "❄️", color: "text-blue-400" };
  return { label: "Steady", icon: "▬", color: "text-gray-400" };
}
