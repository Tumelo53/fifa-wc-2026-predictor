import type { Match } from "../types";
import { expectedGoals, matchProbabilities, mostLikelyScore, getElo } from "./simulation";

export interface AIPrediction {
  matchId: string;
  scoreA: number;
  scoreB: number;
  winProbA: number;
  winProbB: number;
  drawProb: number;
  confidence: "High" | "Medium" | "Low";
}

function getConfidence(eloA: number, eloB: number): "High" | "Medium" | "Low" {
  const gap = Math.abs(eloA - eloB);
  if (gap > 250) return "High";
  if (gap > 100) return "Medium";
  return "Low";
}

export function generateMatchPredictions(matches: Match[]): Map<string, AIPrediction> {
  const predictions = new Map<string, AIPrediction>();

  for (const match of matches) {
    const { teamA, teamB } = match;

    const lambdaA = expectedGoals(teamA.id, teamB.id, teamA.eloRating, teamB.eloRating);
    const lambdaB = expectedGoals(teamB.id, teamA.id, teamB.eloRating, teamA.eloRating);

    const { pWinA, pDraw, pWinB } = matchProbabilities(lambdaA, lambdaB);
    const [scoreA, scoreB] = mostLikelyScore(lambdaA, lambdaB);

    const eloA = getElo(teamA.id, teamA.eloRating);
    const eloB = getElo(teamB.id, teamB.eloRating);

    predictions.set(match.id, {
      matchId: match.id,
      scoreA,
      scoreB,
      winProbA: pWinA,
      winProbB: pWinB,
      drawProb: pDraw,
      confidence: getConfidence(eloA, eloB),
    });
  }

  return predictions;
}
