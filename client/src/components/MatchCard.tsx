import type { Match } from "../types";
import { TeamFlag } from "./TeamFlag";
import { formatMatchDateTimeSAST } from "../utils/datetime";

interface MatchCardProps {
  match: Match;
  mode: "score" | "winner";
  scoreA: number | null;
  scoreB: number | null;
  predictedWinner?: string | null;
  onScoreChange: (matchId: string, scoreA: number, scoreB: number) => void;
  onPick: (matchId: string, winner: string) => void;
  readOnly?: boolean;
}

export function MatchCard({
  match,
  mode,
  scoreA,
  scoreB,
  predictedWinner,
  onScoreChange,
  onPick,
  readOnly,
}: MatchCardProps) {
  const pickedA = predictedWinner === match.teamAId;
  const pickedB = predictedWinner === match.teamBId;
  const pickedDraw = predictedWinner === "draw";

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow">
      <div className="text-xs text-slate text-center mb-3 font-medium">
        {formatMatchDateTimeSAST(match.matchDate)} &middot; {match.venueCity}
      </div>

      {mode === "winner" ? (
        /* ─── Quick Pick: tap a team (or draw) to choose the winner ─── */
        <div className="flex items-stretch gap-2">
          <button
            onClick={() => onPick(match.id, match.teamAId)}
            disabled={readOnly}
            className={`flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg border-2 transition-all ${
              pickedA
                ? "border-gold bg-gold/10 shadow-sm"
                : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
            }`}
          >
            <TeamFlag flagUrl={match.teamA.flagUrl} name={match.teamA.name} size="lg" />
            <span className={`text-xs font-semibold text-center leading-tight ${pickedA ? "text-navy" : "text-slate"}`}>
              {match.teamA.name}
            </span>
            {pickedA && <span className="text-[10px] font-bold text-gold-dark uppercase">Winner</span>}
          </button>

          <button
            onClick={() => onPick(match.id, "draw")}
            disabled={readOnly}
            className={`w-16 flex flex-col items-center justify-center gap-1 py-3 rounded-lg border-2 transition-all ${
              pickedDraw
                ? "border-gold bg-gold/10 shadow-sm"
                : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
            }`}
          >
            <span className={`text-lg font-heading font-bold ${pickedDraw ? "text-navy" : "text-gray-300"}`}>
              ×
            </span>
            <span className={`text-[10px] font-semibold uppercase ${pickedDraw ? "text-navy" : "text-slate"}`}>
              Draw
            </span>
          </button>

          <button
            onClick={() => onPick(match.id, match.teamBId)}
            disabled={readOnly}
            className={`flex-1 flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg border-2 transition-all ${
              pickedB
                ? "border-gold bg-gold/10 shadow-sm"
                : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
            }`}
          >
            <TeamFlag flagUrl={match.teamB.flagUrl} name={match.teamB.name} size="lg" />
            <span className={`text-xs font-semibold text-center leading-tight ${pickedB ? "text-navy" : "text-slate"}`}>
              {match.teamB.name}
            </span>
            {pickedB && <span className="text-[10px] font-bold text-gold-dark uppercase">Winner</span>}
          </button>
        </div>
      ) : (
        /* ─── Exact Score mode ─── */
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 flex-1 justify-end">
            <span className="text-sm font-semibold text-right truncate">
              {match.teamA.name}
            </span>
            <TeamFlag flagUrl={match.teamA.flagUrl} name={match.teamA.name} />
          </div>

          <div className="flex items-center gap-1.5 mx-2">
            {readOnly ? (
              <div className="flex items-center gap-1.5">
                <span className="text-xl font-bold w-8 text-center">{scoreA ?? "-"}</span>
                <span className="text-gray-300">–</span>
                <span className="text-xl font-bold w-8 text-center">{scoreB ?? "-"}</span>
              </div>
            ) : (
              <>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={scoreA ?? ""}
                  onChange={(e) => onScoreChange(match.id, Number(e.target.value), scoreB ?? 0)}
                  className="w-10 h-10 text-center text-lg font-bold border-2 border-gray-200 rounded-lg focus:border-gold focus:outline-none"
                />
                <span className="text-gray-300 font-bold">–</span>
                <input
                  type="number"
                  min="0"
                  max="20"
                  value={scoreB ?? ""}
                  onChange={(e) => onScoreChange(match.id, scoreA ?? 0, Number(e.target.value))}
                  className="w-10 h-10 text-center text-lg font-bold border-2 border-gray-200 rounded-lg focus:border-gold focus:outline-none"
                />
              </>
            )}
          </div>

          <div className="flex items-center gap-2 flex-1">
            <TeamFlag flagUrl={match.teamB.flagUrl} name={match.teamB.name} />
            <span className="text-sm font-semibold truncate">{match.teamB.name}</span>
          </div>
        </div>
      )}
    </div>
  );
}
