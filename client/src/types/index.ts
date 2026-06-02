export type Stage = "GROUP" | "R32" | "R16" | "QF" | "SF" | "THIRD" | "FINAL";

export interface Team {
  id: string;
  name: string;
  fifaRanking: number;
  eloRating: number;
  group: string;
  flagUrl: string;
  continent: string;
}

export interface Match {
  id: string;
  stage: Stage;
  groupName: string | null;
  teamAId: string;
  teamBId: string;
  matchDate: string;
  venueCity: string;
  teamA: Team;
  teamB: Team;
}

export interface Prediction {
  id: string;
  userId: string;
  matchId: string;
  predictedWinner: string | null;
  scoreA: number | null;
  scoreB: number | null;
  createdAt: string;
  updatedAt: string;
  match?: Match;
}

export interface User {
  id: string;
  email: string;
  shareSlug: string;
}

export interface SimulationResult {
  id: string;
  teamId: string;
  winProbability: number;
  finalProbability: number;
  sfProbability: number;
  r16Probability: number;
  qfProbability: number;
  runAt: string;
  team: Team;
}

export interface GroupStanding {
  team: Team;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDifference: number;
  points: number;
}
