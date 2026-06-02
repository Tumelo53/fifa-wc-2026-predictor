import { useMemo } from "react";
import { useTournamentData } from "../hooks/useTournamentData";
import { usePredictionStore } from "../store/predictionStore";
import { calculateGroupStandings } from "../utils/standings";
import { GroupTable } from "../components/GroupTable";

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

export function Groups() {
  const { teams, matches, loading } = useTournamentData();
  const { predictions } = usePredictionStore();

  const groupStandings = useMemo(() => {
    if (!teams.length || !matches.length) return new Map();

    const predMap = new Map<string, { scoreA: number; scoreB: number }>();
    for (const [matchId, pred] of Object.entries(predictions)) {
      if (pred.scoreA !== undefined && pred.scoreB !== undefined) {
        predMap.set(matchId, { scoreA: pred.scoreA!, scoreB: pred.scoreB! });
      }
    }

    const result = new Map();
    for (const group of GROUPS) {
      const groupTeams = teams.filter((t) => t.group === group);
      const groupMatches = matches.filter(
        (m) => m.stage === "GROUP" && m.groupName === group
      );
      result.set(group, calculateGroupStandings(groupTeams, groupMatches, predMap));
    }
    return result;
  }, [teams, matches, predictions]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-slate">Loading groups...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold mb-2">Group Standings</h1>
      <p className="text-slate mb-8">
        Standings update as you enter predictions. Green = qualifies, yellow = possible best 3rd place.
      </p>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
        {GROUPS.map((group) => (
          <GroupTable
            key={group}
            group={group}
            standings={groupStandings.get(group) || []}
          />
        ))}
      </div>
    </div>
  );
}
