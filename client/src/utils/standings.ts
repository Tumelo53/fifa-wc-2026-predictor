import type { Team, Match, GroupStanding } from "../types";

interface MatchPrediction {
  matchId: string;
  teamAId: string;
  teamBId: string;
  scoreA: number;
  scoreB: number;
}

export function calculateGroupStandings(
  teams: Team[],
  matches: Match[],
  predictions: Map<string, { scoreA: number; scoreB: number }>
): GroupStanding[] {
  const standingMap = new Map<string, GroupStanding>();

  for (const team of teams) {
    standingMap.set(team.id, {
      team,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDifference: 0,
      points: 0,
    });
  }

  const predictedMatches: MatchPrediction[] = [];

  for (const match of matches) {
    const pred = predictions.get(match.id);
    if (!pred) continue;

    predictedMatches.push({
      matchId: match.id,
      teamAId: match.teamAId,
      teamBId: match.teamBId,
      scoreA: pred.scoreA,
      scoreB: pred.scoreB,
    });

    const a = standingMap.get(match.teamAId);
    const b = standingMap.get(match.teamBId);
    if (!a || !b) continue;

    a.played++;
    b.played++;
    a.goalsFor += pred.scoreA;
    a.goalsAgainst += pred.scoreB;
    b.goalsFor += pred.scoreB;
    b.goalsAgainst += pred.scoreA;

    if (pred.scoreA > pred.scoreB) {
      a.won++;
      a.points += 3;
      b.lost++;
    } else if (pred.scoreA < pred.scoreB) {
      b.won++;
      b.points += 3;
      a.lost++;
    } else {
      a.drawn++;
      b.drawn++;
      a.points += 1;
      b.points += 1;
    }
  }

  for (const s of standingMap.values()) {
    s.goalDifference = s.goalsFor - s.goalsAgainst;
  }

  const standings = [...standingMap.values()];
  return sortStandings(standings, predictedMatches);
}

function sortStandings(
  standings: GroupStanding[],
  matches: MatchPrediction[]
): GroupStanding[] {
  return standings.sort((a, b) => {
    // 1. Points
    if (b.points !== a.points) return b.points - a.points;
    // 2. Goal difference
    if (b.goalDifference !== a.goalDifference)
      return b.goalDifference - a.goalDifference;
    // 3. Goals scored
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;

    // 4. Head-to-head points
    const h2h = getHeadToHead(a.team.id, b.team.id, matches);
    if (h2h.pointsA !== h2h.pointsB) return h2h.pointsB - h2h.pointsA;

    // 5. Head-to-head goal difference
    if (h2h.gdA !== h2h.gdB) return h2h.gdB - h2h.gdA;

    // 6. Drawing of lots (random)
    return Math.random() - 0.5;
  });
}

function getHeadToHead(
  teamAId: string,
  teamBId: string,
  matches: MatchPrediction[]
) {
  let pointsA = 0;
  let pointsB = 0;
  let goalsA = 0;
  let goalsB = 0;

  for (const m of matches) {
    if (m.teamAId === teamAId && m.teamBId === teamBId) {
      goalsA += m.scoreA;
      goalsB += m.scoreB;
      if (m.scoreA > m.scoreB) pointsA += 3;
      else if (m.scoreA < m.scoreB) pointsB += 3;
      else {
        pointsA += 1;
        pointsB += 1;
      }
    } else if (m.teamAId === teamBId && m.teamBId === teamAId) {
      goalsA += m.scoreB;
      goalsB += m.scoreA;
      if (m.scoreB > m.scoreA) pointsA += 3;
      else if (m.scoreB < m.scoreA) pointsB += 3;
      else {
        pointsA += 1;
        pointsB += 1;
      }
    }
  }

  return { pointsA, pointsB, gdA: goalsA - goalsB, gdB: goalsB - goalsA };
}

export function getBestThirdPlaceTeams(
  allGroupStandings: Map<string, GroupStanding[]>,
  count: number = 8
): GroupStanding[] {
  const thirdPlaceTeams: (GroupStanding & { fromGroup: string })[] = [];

  for (const [group, standings] of allGroupStandings.entries()) {
    if (standings.length >= 3) {
      thirdPlaceTeams.push({ ...standings[2], fromGroup: group });
    }
  }

  thirdPlaceTeams.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDifference !== a.goalDifference)
      return b.goalDifference - a.goalDifference;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.team.fifaRanking - b.team.fifaRanking;
  });

  return thirdPlaceTeams.slice(0, count);
}
