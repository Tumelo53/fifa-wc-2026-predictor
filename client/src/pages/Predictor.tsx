import { useState, useMemo } from "react";
import { useTournamentData } from "../hooks/useTournamentData";
import { usePredictionStore } from "../store/predictionStore";
import { calculateGroupStandings } from "../utils/standings";
import { MatchCard } from "../components/MatchCard";
import { GroupTable } from "../components/GroupTable";

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

export function Predictor() {
  const { teams, matches, loading } = useTournamentData();
  const { predictions, setPrediction } = usePredictionStore();
  const [selectedGroup, setSelectedGroup] = useState("A");
  const [activeTab, setActiveTab] = useState<"matches" | "standings">("matches");

  const groupMatches = useMemo(
    () =>
      matches.filter(
        (m) => m.stage === "GROUP" && m.groupName === selectedGroup
      ),
    [matches, selectedGroup]
  );

  const groupTeams = useMemo(
    () => teams.filter((t) => t.group === selectedGroup),
    [teams, selectedGroup]
  );

  const predMap = useMemo(() => {
    const map = new Map<string, { scoreA: number; scoreB: number }>();
    for (const [matchId, pred] of Object.entries(predictions)) {
      if (pred.scoreA !== undefined && pred.scoreB !== undefined) {
        map.set(matchId, { scoreA: pred.scoreA!, scoreB: pred.scoreB! });
      }
    }
    return map;
  }, [predictions]);

  const standings = useMemo(
    () => calculateGroupStandings(groupTeams, groupMatches, predMap),
    [groupTeams, groupMatches, predMap]
  );

  function handleScoreChange(matchId: string, scoreA: number, scoreB: number) {
    setPrediction(matchId, { scoreA, scoreB });
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-lg text-slate">Loading tournament data...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold mb-2">Match Predictor</h1>
      <p className="text-slate mb-6">
        Enter your score predictions for each match. Standings update automatically.
      </p>

      {/* Group Selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {GROUPS.map((group) => (
          <button
            key={group}
            onClick={() => setSelectedGroup(group)}
            className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
              selectedGroup === group
                ? "bg-navy text-white"
                : "bg-white text-navy border border-gray-200 hover:bg-gray-50"
            }`}
          >
            Group {group}
          </button>
        ))}
      </div>

      {/* Mobile Tabs */}
      <div className="flex gap-2 mb-6 lg:hidden">
        <button
          onClick={() => setActiveTab("matches")}
          className={`flex-1 py-2 rounded-lg font-semibold text-sm ${
            activeTab === "matches"
              ? "bg-navy text-white"
              : "bg-white text-navy border border-gray-200"
          }`}
        >
          Matches
        </button>
        <button
          onClick={() => setActiveTab("standings")}
          className={`flex-1 py-2 rounded-lg font-semibold text-sm ${
            activeTab === "standings"
              ? "bg-navy text-white"
              : "bg-white text-navy border border-gray-200"
          }`}
        >
          Standings
        </button>
      </div>

      {/* Desktop: Two columns / Mobile: Tabbed */}
      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className={`${activeTab !== "matches" ? "hidden lg:block" : ""}`}>
          <div className="space-y-3">
            {groupMatches.map((match) => {
              const pred = predictions[match.id];
              return (
                <MatchCard
                  key={match.id}
                  match={match}
                  scoreA={pred?.scoreA ?? null}
                  scoreB={pred?.scoreB ?? null}
                  onScoreChange={handleScoreChange}
                />
              );
            })}
            {groupMatches.length === 0 && (
              <div className="text-center py-12 text-slate">
                No matches found for Group {selectedGroup}
              </div>
            )}
          </div>
        </div>

        <div className={`${activeTab !== "standings" ? "hidden lg:block" : ""}`}>
          <div className="lg:sticky lg:top-20">
            <GroupTable group={selectedGroup} standings={standings} />
          </div>
        </div>
      </div>
    </div>
  );
}
