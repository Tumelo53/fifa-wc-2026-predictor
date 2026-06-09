import { useState, useMemo } from "react";
import { useTournamentData } from "../hooks/useTournamentData";
import { usePredictionStore, type PredictionInput } from "../store/predictionStore";
import { calculateGroupStandings } from "../utils/standings";
import { generateMatchPredictions } from "../utils/matchPredictions";
import { MatchCard } from "../components/MatchCard";
import { GroupTable } from "../components/GroupTable";
import type { Match } from "../types";

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

function winnerFromScore(match: Match, scoreA: number, scoreB: number): string {
  if (scoreA > scoreB) return match.teamAId;
  if (scoreB > scoreA) return match.teamBId;
  return "draw";
}

export function Predictor() {
  const { teams, matches, loading } = useTournamentData();
  const { predictions, setPrediction, setWinnerPick, bulkSetPredictions } = usePredictionStore();
  const [selectedGroup, setSelectedGroup] = useState("A");
  const [activeTab, setActiveTab] = useState<"matches" | "standings">("matches");
  const [mode, setMode] = useState<"winner" | "score">("winner");

  const groupMatches = useMemo(
    () => matches.filter((m) => m.stage === "GROUP" && m.groupName === selectedGroup),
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

  const completedCount = groupMatches.filter((m) => predictions[m.id]).length;

  function handleScoreChange(matchId: string, scoreA: number, scoreB: number) {
    const match = groupMatches.find((m) => m.id === matchId);
    if (!match) return;
    setPrediction(matchId, {
      scoreA,
      scoreB,
      predictedWinner: winnerFromScore(match, scoreA, scoreB),
    });
  }

  function handlePick(matchId: string, winner: string) {
    // Nominal scoreline so standings still compute: win 1-0, draw 0-0
    let scoreA = 0;
    let scoreB = 0;
    const match = groupMatches.find((m) => m.id === matchId);
    if (!match) return;
    if (winner === match.teamAId) scoreA = 1;
    else if (winner === match.teamBId) scoreB = 1;
    setWinnerPick(matchId, { winner, scoreA, scoreB });
  }

  function autoFillGroup() {
    const preds = generateMatchPredictions(groupMatches);
    const inputs: PredictionInput[] = groupMatches.map((m) => {
      const p = preds.get(m.id)!;
      return {
        matchId: m.id,
        scoreA: p.scoreA,
        scoreB: p.scoreB,
        predictedWinner: winnerFromScore(m, p.scoreA, p.scoreB),
      };
    });
    bulkSetPredictions(inputs);
  }

  function autoFillAll() {
    const allGroupMatches = matches.filter((m) => m.stage === "GROUP");
    const preds = generateMatchPredictions(allGroupMatches);
    const inputs: PredictionInput[] = allGroupMatches.map((m) => {
      const p = preds.get(m.id)!;
      return {
        matchId: m.id,
        scoreA: p.scoreA,
        scoreB: p.scoreB,
        predictedWinner: winnerFromScore(m, p.scoreA, p.scoreB),
      };
    });
    bulkSetPredictions(inputs);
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
        Pick winners or predict exact scores. Standings update automatically.
      </p>

      {/* Mode Toggle + AI Fill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div className="inline-flex bg-white border border-gray-200 rounded-lg p-1">
          <button
            onClick={() => setMode("winner")}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
              mode === "winner" ? "bg-navy text-white" : "text-navy hover:bg-gray-50"
            }`}
          >
            ⚡ Quick Pick
          </button>
          <button
            onClick={() => setMode("score")}
            className={`px-4 py-1.5 rounded-md text-sm font-semibold transition-colors ${
              mode === "score" ? "bg-navy text-white" : "text-navy hover:bg-gray-50"
            }`}
          >
            # Exact Score
          </button>
        </div>

        <div className="flex gap-2">
          <button
            onClick={autoFillGroup}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-gold text-navy hover:bg-gold-dark transition-colors"
          >
            ✨ Fill Group with AI
          </button>
          <button
            onClick={autoFillAll}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold border border-navy text-navy hover:bg-navy hover:text-white transition-colors"
          >
            Fill All Groups
          </button>
        </div>
      </div>

      {/* Group Selector */}
      <div className="flex flex-wrap gap-2 mb-6">
        {GROUPS.map((group) => {
          const gMatches = matches.filter((m) => m.stage === "GROUP" && m.groupName === group);
          const done = gMatches.length > 0 && gMatches.every((m) => predictions[m.id]);
          return (
            <button
              key={group}
              onClick={() => setSelectedGroup(group)}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors relative ${
                selectedGroup === group
                  ? "bg-navy text-white"
                  : "bg-white text-navy border border-gray-200 hover:bg-gray-50"
              }`}
            >
              Group {group}
              {done && (
                <span className="absolute -top-1 -right-1 w-3 h-3 bg-green-500 rounded-full border-2 border-white" />
              )}
            </button>
          );
        })}
      </div>

      {/* Mobile Tabs */}
      <div className="flex gap-2 mb-6 lg:hidden">
        <button
          onClick={() => setActiveTab("matches")}
          className={`flex-1 py-2 rounded-lg font-semibold text-sm ${
            activeTab === "matches" ? "bg-navy text-white" : "bg-white text-navy border border-gray-200"
          }`}
        >
          Matches
        </button>
        <button
          onClick={() => setActiveTab("standings")}
          className={`flex-1 py-2 rounded-lg font-semibold text-sm ${
            activeTab === "standings" ? "bg-navy text-white" : "bg-white text-navy border border-gray-200"
          }`}
        >
          Standings
        </button>
      </div>

      {/* Two columns desktop / tabbed mobile */}
      <div className="grid lg:grid-cols-[1fr_360px] gap-6">
        <div className={`${activeTab !== "matches" ? "hidden lg:block" : ""}`}>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-lg font-bold">Group {selectedGroup} Matches</h2>
            <span className="text-xs text-slate font-medium">
              {completedCount}/{groupMatches.length} predicted
            </span>
          </div>
          <div className="space-y-3">
            {groupMatches.map((match) => {
              const pred = predictions[match.id];
              return (
                <MatchCard
                  key={match.id}
                  match={match}
                  mode={mode}
                  scoreA={pred?.scoreA ?? null}
                  scoreB={pred?.scoreB ?? null}
                  predictedWinner={pred?.predictedWinner ?? null}
                  onScoreChange={handleScoreChange}
                  onPick={handlePick}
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
