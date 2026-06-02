import { useState, useMemo } from "react";
import { useTournamentData } from "../hooks/useTournamentData";
import { generateMatchPredictions, type AIPrediction } from "../utils/matchPredictions";
import { predictFullTournament, type KnockoutPrediction } from "../utils/tournamentPredictor";
import { TeamFlag } from "../components/TeamFlag";
import type { Match } from "../types";

const GROUPS = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

type ViewTab = "groups" | "knockout";

function ConfidenceBadge({ level }: { level: "High" | "Medium" | "Low" }) {
  const styles = {
    High: "bg-green-100 text-green-800",
    Medium: "bg-yellow-100 text-yellow-800",
    Low: "bg-red-100 text-red-800",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${styles[level]}`}>
      {level}
    </span>
  );
}

function ProbabilityBar({ probA, drawProb, probB }: { probA: number; drawProb: number; probB: number }) {
  return (
    <div className="flex h-2 rounded-full overflow-hidden w-full">
      <div className="bg-navy transition-all" style={{ width: `${probA * 100}%` }} />
      <div className="bg-gray-300 transition-all" style={{ width: `${drawProb * 100}%` }} />
      <div className="bg-gold transition-all" style={{ width: `${probB * 100}%` }} />
    </div>
  );
}

function MatchPredictionCard({ match, prediction }: { match: Match; prediction: AIPrediction }) {
  const winner =
    prediction.scoreA > prediction.scoreB ? "A"
      : prediction.scoreB > prediction.scoreA ? "B"
        : "draw";

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-slate font-medium">
          {new Date(match.matchDate).toLocaleDateString("en-GB", {
            weekday: "short", day: "numeric", month: "short",
          })}
          {" · "}{match.venueCity}
        </span>
        <ConfidenceBadge level={prediction.confidence} />
      </div>

      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-1 justify-end">
          <span className={`text-sm font-semibold text-right truncate ${winner === "A" ? "text-navy" : "text-slate"}`}>
            {match.teamA.name}
          </span>
          <TeamFlag flagUrl={match.teamA.flagUrl} name={match.teamA.name} />
        </div>
        <div className="flex items-center gap-2 mx-3">
          <span className={`text-2xl font-bold w-8 text-center ${winner === "A" ? "text-navy" : "text-slate"}`}>
            {prediction.scoreA}
          </span>
          <span className="text-gray-300 font-bold">–</span>
          <span className={`text-2xl font-bold w-8 text-center ${winner === "B" ? "text-navy" : "text-slate"}`}>
            {prediction.scoreB}
          </span>
        </div>
        <div className="flex items-center gap-2 flex-1">
          <TeamFlag flagUrl={match.teamB.flagUrl} name={match.teamB.name} />
          <span className={`text-sm font-semibold truncate ${winner === "B" ? "text-navy" : "text-slate"}`}>
            {match.teamB.name}
          </span>
        </div>
      </div>

      <ProbabilityBar probA={prediction.winProbA} drawProb={prediction.drawProb} probB={prediction.winProbB} />
      <div className="flex justify-between mt-1.5 text-[11px] font-semibold">
        <span className="text-navy">{(prediction.winProbA * 100).toFixed(0)}%</span>
        <span className="text-gray-400">Draw {(prediction.drawProb * 100).toFixed(0)}%</span>
        <span className="text-gold-dark">{(prediction.winProbB * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}

// ─── Knockout Match Card ─────────────────────────────────────────────

function KnockoutMatchCard({ prediction }: { prediction: KnockoutPrediction }) {
  const isWinnerA = prediction.winner.id === prediction.teamA.id;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs font-bold text-navy uppercase tracking-wider">
          {prediction.matchLabel}
        </span>
        <span className="text-[10px] font-semibold text-slate">
          {isWinnerA
            ? `${prediction.teamA.name} advances`
            : `${prediction.teamB.name} advances`}
        </span>
      </div>

      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2 flex-1 justify-end">
          <span className={`text-sm font-semibold text-right truncate ${isWinnerA ? "text-navy" : "text-slate/60"}`}>
            {prediction.teamA.name}
          </span>
          <div className={`${!isWinnerA ? "opacity-40 grayscale" : ""}`}>
            <TeamFlag flagUrl={prediction.teamA.flagUrl} name={prediction.teamA.name} />
          </div>
        </div>

        <div className="flex items-center gap-2 mx-3">
          <span className={`text-2xl font-bold w-8 text-center ${isWinnerA ? "text-navy" : "text-slate/60"}`}>
            {prediction.scoreA}
          </span>
          <span className="text-gray-300 font-bold">–</span>
          <span className={`text-2xl font-bold w-8 text-center ${!isWinnerA ? "text-navy" : "text-slate/60"}`}>
            {prediction.scoreB}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-1">
          <div className={`${isWinnerA ? "opacity-40 grayscale" : ""}`}>
            <TeamFlag flagUrl={prediction.teamB.flagUrl} name={prediction.teamB.name} />
          </div>
          <span className={`text-sm font-semibold truncate ${!isWinnerA ? "text-navy" : "text-slate/60"}`}>
            {prediction.teamB.name}
          </span>
        </div>
      </div>

      {/* Win probability bar (no draw in knockout) */}
      <div className="flex h-2 rounded-full overflow-hidden w-full">
        <div className="bg-navy transition-all" style={{ width: `${prediction.winProbA * 100}%` }} />
        <div className="bg-gold transition-all" style={{ width: `${prediction.winProbB * 100}%` }} />
      </div>
      <div className="flex justify-between mt-1.5 text-[11px] font-semibold">
        <span className="text-navy">{(prediction.winProbA * 100).toFixed(0)}%</span>
        <span className="text-gold-dark">{(prediction.winProbB * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
}

// ─── Stage Section ───────────────────────────────────────────────────

function StageSection({ title, subtitle, matches }: { title: string; subtitle?: string; matches: KnockoutPrediction[] }) {
  return (
    <div className="mb-10">
      <div className="flex items-center gap-3 mb-4">
        <h2 className="font-heading text-xl font-bold">{title}</h2>
        {subtitle && <span className="text-sm text-slate">{subtitle}</span>}
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-3">
        {matches.map((m) => (
          <KnockoutMatchCard key={m.matchLabel} prediction={m} />
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ───────────────────────────────────────────────────────

export function AIPredictions() {
  const { teams, matches, loading } = useTournamentData();
  const [view, setView] = useState<ViewTab>("groups");
  const [selectedGroup, setSelectedGroup] = useState<string | "ALL">("ALL");

  const groupMatches = useMemo(
    () => matches.filter((m) => m.stage === "GROUP"),
    [matches]
  );

  const filteredMatches = useMemo(
    () => selectedGroup === "ALL" ? groupMatches : groupMatches.filter((m) => m.groupName === selectedGroup),
    [groupMatches, selectedGroup]
  );

  const predictions = useMemo(
    () => generateMatchPredictions(groupMatches),
    [groupMatches]
  );

  const tournament = useMemo(() => {
    if (teams.length === 0 || matches.length === 0) return null;
    return predictFullTournament(teams, matches);
  }, [teams, matches]);

  const stats = useMemo(() => {
    let homeWins = 0, draws = 0, awayWins = 0, totalGoals = 0;
    for (const pred of predictions.values()) {
      totalGoals += pred.scoreA + pred.scoreB;
      if (pred.scoreA > pred.scoreB) homeWins++;
      else if (pred.scoreA === pred.scoreB) draws++;
      else awayWins++;
    }
    return {
      totalMatches: predictions.size,
      homeWins, draws, awayWins,
      avgGoals: predictions.size > 0 ? (totalGoals / predictions.size).toFixed(1) : "0",
    };
  }, [predictions]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-navy border-t-gold rounded-full animate-spin" />
        <p className="text-slate">Generating predictions...</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold mb-2">AI Match Predictions</h1>
      <p className="text-slate mb-6">
        Game-by-game predictions powered by Dixon-Coles model with real FIFA rankings (June 2026).
      </p>

      {/* Champion Banner */}
      {tournament && (
        <div className="bg-navy rounded-2xl p-6 mb-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-gold/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative flex flex-col sm:flex-row items-center gap-6">
            <div className="text-center sm:text-left flex-1">
              <p className="text-gold text-xs font-bold uppercase tracking-widest mb-1">
                AI Predicted Champion
              </p>
              <div className="flex items-center gap-3 justify-center sm:justify-start">
                <img
                  src={tournament.champion.flagUrl}
                  alt={tournament.champion.name}
                  className="w-16 h-11 object-cover rounded shadow-lg"
                />
                <h2 className="font-heading text-3xl sm:text-4xl font-bold">
                  {tournament.champion.name}
                </h2>
              </div>
            </div>
            <div className="flex gap-6 text-center">
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Runner-up</p>
                <div className="flex items-center gap-2 mt-1">
                  <img src={tournament.runnerUp.flagUrl} alt={tournament.runnerUp.name} className="w-8 h-6 object-cover rounded" />
                  <span className="font-semibold">{tournament.runnerUp.name}</span>
                </div>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Third</p>
                <div className="flex items-center gap-2 mt-1">
                  <img src={tournament.thirdPlace.flagUrl} alt={tournament.thirdPlace.name} className="w-8 h-6 object-cover rounded" />
                  <span className="font-semibold">{tournament.thirdPlace.name}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Final Score */}
          <div className="mt-4 pt-4 border-t border-white/10 text-center">
            <p className="text-xs text-gray-400 uppercase tracking-wider mb-2">The Final</p>
            <div className="flex items-center justify-center gap-4">
              <div className="flex items-center gap-2">
                <img src={tournament.knockout.final.teamA.flagUrl} alt="" className="w-8 h-6 rounded" />
                <span className={`font-bold ${tournament.knockout.final.winner.id === tournament.knockout.final.teamA.id ? "text-gold" : "text-gray-400"}`}>
                  {tournament.knockout.final.teamA.name}
                </span>
              </div>
              <div className="text-2xl font-heading font-bold">
                <span className={tournament.knockout.final.winner.id === tournament.knockout.final.teamA.id ? "text-gold" : "text-white"}>
                  {tournament.knockout.final.scoreA}
                </span>
                <span className="text-gray-500 mx-1">–</span>
                <span className={tournament.knockout.final.winner.id === tournament.knockout.final.teamB.id ? "text-gold" : "text-white"}>
                  {tournament.knockout.final.scoreB}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-bold ${tournament.knockout.final.winner.id === tournament.knockout.final.teamB.id ? "text-gold" : "text-gray-400"}`}>
                  {tournament.knockout.final.teamB.name}
                </span>
                <img src={tournament.knockout.final.teamB.flagUrl} alt="" className="w-8 h-6 rounded" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Toggle */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setView("groups")}
          className={`px-5 py-2 rounded-lg font-semibold text-sm transition-colors ${
            view === "groups" ? "bg-navy text-white" : "bg-white text-navy border border-gray-200 hover:bg-gray-50"
          }`}
        >
          Group Stage ({stats.totalMatches} matches)
        </button>
        <button
          onClick={() => setView("knockout")}
          className={`px-5 py-2 rounded-lg font-semibold text-sm transition-colors ${
            view === "knockout" ? "bg-navy text-white" : "bg-white text-navy border border-gray-200 hover:bg-gray-50"
          }`}
        >
          Knockout Stage (32 matches)
        </button>
      </div>

      {/* ─── GROUP STAGE VIEW ─────────────────────────────────────── */}
      {view === "groups" && (
        <>
          {/* Stats Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
            {[
              { label: "Matches", value: stats.totalMatches },
              { label: "Team A Wins", value: stats.homeWins },
              { label: "Draws", value: stats.draws },
              { label: "Team B Wins", value: stats.awayWins },
              { label: "Avg Goals", value: stats.avgGoals },
            ].map((s) => (
              <div key={s.label} className="bg-white rounded-lg border border-gray-100 p-3 text-center">
                <div className="text-xl font-heading font-bold text-navy">{s.value}</div>
                <div className="text-xs text-slate font-medium uppercase tracking-wider">{s.label}</div>
              </div>
            ))}
          </div>

          {/* Group Filter */}
          <div className="flex flex-wrap gap-2 mb-6">
            <button
              onClick={() => setSelectedGroup("ALL")}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                selectedGroup === "ALL" ? "bg-navy text-white" : "bg-white text-navy border border-gray-200 hover:bg-gray-50"
              }`}
            >
              All Groups
            </button>
            {GROUPS.map((group) => (
              <button
                key={group}
                onClick={() => setSelectedGroup(group)}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors ${
                  selectedGroup === group ? "bg-navy text-white" : "bg-white text-navy border border-gray-200 hover:bg-gray-50"
                }`}
              >
                {group}
              </button>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mb-6 text-xs text-slate">
            <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-navy" /> Team A Win</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-gray-300" /> Draw</span>
            <span className="flex items-center gap-1.5"><span className="w-3 h-2 rounded-sm bg-gold" /> Team B Win</span>
          </div>

          {/* Match Cards */}
          {selectedGroup === "ALL" ? (
            GROUPS.map((group) => {
              const gMatches = filteredMatches.filter((m) => m.groupName === group);
              if (gMatches.length === 0) return null;
              return (
                <div key={group} className="mb-8">
                  <h2 className="font-heading text-lg font-bold mb-3 flex items-center gap-2">
                    <span className="bg-navy text-white text-xs font-bold px-2.5 py-1 rounded">GROUP {group}</span>
                  </h2>
                  <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {gMatches.map((match) => {
                      const pred = predictions.get(match.id);
                      if (!pred) return null;
                      return <MatchPredictionCard key={match.id} match={match} prediction={pred} />;
                    })}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
              {filteredMatches.map((match) => {
                const pred = predictions.get(match.id);
                if (!pred) return null;
                return <MatchPredictionCard key={match.id} match={match} prediction={pred} />;
              })}
            </div>
          )}
        </>
      )}

      {/* ─── KNOCKOUT VIEW ────────────────────────────────────────── */}
      {view === "knockout" && tournament && (
        <>
          <StageSection
            title="Round of 32"
            subtitle="Group winners vs best 3rd-place teams, runners-up cross over"
            matches={tournament.knockout.r32}
          />

          <StageSection
            title="Round of 16"
            subtitle="R32 winners paired"
            matches={tournament.knockout.r16}
          />

          <StageSection
            title="Quarter-Finals"
            matches={tournament.knockout.qf}
          />

          <StageSection
            title="Semi-Finals"
            matches={tournament.knockout.sf}
          />

          <div className="grid md:grid-cols-2 gap-6 mb-10">
            <div>
              <h2 className="font-heading text-xl font-bold mb-4">Third-Place Match</h2>
              <KnockoutMatchCard prediction={tournament.knockout.third} />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold mb-4 flex items-center gap-2">
                Final <span className="text-gold">★</span>
              </h2>
              <div className="ring-2 ring-gold rounded-xl">
                <KnockoutMatchCard prediction={tournament.knockout.final} />
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
