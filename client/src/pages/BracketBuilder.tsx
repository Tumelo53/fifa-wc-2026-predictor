import { useMemo, useState } from "react";
import { useTournamentData } from "../hooks/useTournamentData";
import { predictFullTournament } from "../utils/tournamentPredictor";
import {
  buildBracket,
  resolveSlot,
  pickWinner,
  getChampion,
  ROUND_NAMES,
  type BracketMatch,
  type WinnerMap,
  type RoundIndex,
  type SlotResolution,
} from "../utils/interactiveBracket";
import { TeamFlag } from "../components/TeamFlag";
import type { Team } from "../types";

const ROUNDS: RoundIndex[] = [0, 1, 2, 3, 4];

export function BracketBuilder() {
  const { teams, matches, loading } = useTournamentData();
  const [winners, setWinners] = useState<WinnerMap>({});

  const teamById = useMemo(() => new Map(teams.map((t) => [t.id, t])), [teams]);

  const prediction = useMemo(() => {
    if (teams.length === 0 || matches.length === 0) return null;
    return predictFullTournament(teams, matches);
  }, [teams, matches]);

  const bracket = useMemo(() => {
    if (!prediction) return [];
    return buildBracket(
      prediction.knockout.r32.map((m) => ({ teamA: m.teamA, teamB: m.teamB }))
    );
  }, [prediction]);

  const champion = getChampion(winners, teamById);

  function handlePick(matchId: string, teamId: string) {
    setWinners((w) => pickWinner(bracket, w, matchId, teamId, teamById));
  }

  function fillWithAI() {
    if (!prediction) return;
    const w: WinnerMap = {};
    prediction.knockout.r32.forEach((m, i) => (w[`r32-${i}`] = m.winner.id));
    prediction.knockout.r16.forEach((m, i) => (w[`r16-${i}`] = m.winner.id));
    prediction.knockout.qf.forEach((m, i) => (w[`qf-${i}`] = m.winner.id));
    prediction.knockout.sf.forEach((m, i) => (w[`sf-${i}`] = m.winner.id));
    w["final-0"] = prediction.knockout.final.winner.id;
    setWinners(w);
  }

  function reset() {
    setWinners({});
  }

  if (loading || !prediction) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-navy border-t-gold rounded-full animate-spin" />
        <p className="text-slate">Building bracket...</p>
      </div>
    );
  }

  const decidedCount = Object.keys(winners).length;

  return (
    <div className="max-w-[1400px] mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-2">
        <div>
          <h1 className="font-heading text-3xl font-bold">Bracket Builder</h1>
          <p className="text-slate mt-1">
            Tap a team to send them through. Each next match shows the two teams
            that could meet there.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={fillWithAI}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold bg-gold text-navy hover:bg-gold-dark transition-colors"
          >
            ✨ Fill with AI
          </button>
          <button
            onClick={reset}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold border border-navy text-navy hover:bg-navy hover:text-white transition-colors"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Champion banner */}
      {champion ? (
        <div className="bg-navy rounded-2xl p-5 mb-6 text-white flex items-center justify-center gap-4">
          <span className="text-gold text-xs font-bold uppercase tracking-widest">
            Your Champion
          </span>
          <img src={champion.flagUrl} alt="" className="w-12 h-8 object-cover rounded shadow" />
          <span className="font-heading text-2xl font-bold">{champion.name}</span>
          <span className="text-2xl">🏆</span>
        </div>
      ) : (
        <div className="bg-white border border-gray-100 rounded-xl px-4 py-2.5 mb-6 text-sm text-slate">
          {decidedCount} of 31 matches decided — pick winners through to the Final to crown a champion.
        </div>
      )}

      {/* Bracket — horizontally scrollable columns */}
      <div className="overflow-x-auto pb-4">
        <div className="flex gap-5 min-w-max" style={{ minHeight: "1180px" }}>
          {ROUNDS.map((round) => (
            <div key={round} className="flex flex-col min-w-[230px]">
              <div className="text-center mb-3 sticky top-0">
                <span className="inline-block bg-navy text-white text-xs font-bold uppercase tracking-wider px-3 py-1 rounded">
                  {ROUND_NAMES[round]}
                </span>
              </div>
              <div className="flex flex-col justify-around flex-1 gap-2">
                {bracket
                  .filter((m) => m.round === round)
                  .map((m) => (
                    <MatchNode
                      key={m.id}
                      match={m}
                      bracket={bracket}
                      winners={winners}
                      teamById={teamById}
                      onPick={handlePick}
                    />
                  ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Single match node ───────────────────────────────────────────────

function MatchNode({
  match,
  bracket,
  winners,
  teamById,
  onPick,
}: {
  match: BracketMatch;
  bracket: BracketMatch[];
  winners: WinnerMap;
  teamById: Map<string, Team>;
  onPick: (matchId: string, teamId: string) => void;
}) {
  const slotA = resolveSlot(bracket, match.id, "A", winners, teamById);
  const slotB = resolveSlot(bracket, match.id, "B", winners, teamById);
  const winnerId = winners[match.id];

  const isFinal = match.round === 4;

  return (
    <div
      className={`bg-white rounded-lg border shadow-sm overflow-hidden ${
        isFinal ? "border-gold ring-2 ring-gold/30" : "border-gray-200"
      }`}
    >
      <div className="px-2 py-1 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
        <span className="text-[10px] font-bold text-slate uppercase tracking-wider">
          {match.label}
        </span>
        {isFinal && <span className="text-xs">🏆</span>}
      </div>
      <Slot
        resolution={slotA}
        isWinner={!!winnerId && winnerId === slotTeamId(slotA)}
        dimmed={!!winnerId && winnerId !== slotTeamId(slotA)}
        onPick={(teamId) => onPick(match.id, teamId)}
      />
      <div className="h-px bg-gray-100" />
      <Slot
        resolution={slotB}
        isWinner={!!winnerId && winnerId === slotTeamId(slotB)}
        dimmed={!!winnerId && winnerId !== slotTeamId(slotB)}
        onPick={(teamId) => onPick(match.id, teamId)}
      />
    </div>
  );
}

function slotTeamId(res: SlotResolution): string | null {
  return res.kind === "team" ? res.team.id : null;
}

// ─── A single clickable slot ─────────────────────────────────────────

function Slot({
  resolution,
  isWinner,
  dimmed,
  onPick,
}: {
  resolution: SlotResolution;
  isWinner: boolean;
  dimmed: boolean;
  onPick: (teamId: string) => void;
}) {
  if (resolution.kind === "team") {
    const t = resolution.team;
    return (
      <button
        onClick={() => onPick(t.id)}
        className={`w-full flex items-center gap-2 px-2.5 py-2 text-left transition-colors ${
          isWinner
            ? "bg-gold/15"
            : dimmed
              ? "opacity-40 hover:opacity-100 hover:bg-gray-50"
              : "hover:bg-gray-50"
        }`}
      >
        <TeamFlag flagUrl={t.flagUrl} name={t.name} size="sm" />
        <span className={`text-sm truncate ${isWinner ? "font-bold text-navy" : "font-medium"}`}>
          {t.name}
        </span>
        {isWinner && <span className="ml-auto text-gold-dark text-xs font-bold">✓</span>}
      </button>
    );
  }

  if (resolution.kind === "pair") {
    const [x, y] = resolution.candidates;
    return (
      <div className="px-2.5 py-2 flex items-center gap-1.5 text-xs text-slate">
        <div className="flex items-center gap-1">
          <TeamFlag flagUrl={x.flagUrl} name={x.name} size="sm" />
          <span className="truncate max-w-[60px]">{x.name}</span>
        </div>
        <span className="text-gray-300 font-bold">or</span>
        <div className="flex items-center gap-1">
          <TeamFlag flagUrl={y.flagUrl} name={y.name} size="sm" />
          <span className="truncate max-w-[60px]">{y.name}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="px-2.5 py-2 text-xs text-gray-400 italic">
      Winner of {resolution.fromLabel}
    </div>
  );
}
