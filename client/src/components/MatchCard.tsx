import type { Match } from "../types";
import { TeamFlag } from "./TeamFlag";

interface MatchCardProps {
  match: Match;
  scoreA: number | null;
  scoreB: number | null;
  onScoreChange: (matchId: string, scoreA: number, scoreB: number) => void;
  readOnly?: boolean;
}

export function MatchCard({ match, scoreA, scoreB, onScoreChange, readOnly }: MatchCardProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 hover:shadow-md transition-shadow">
      <div className="text-xs text-slate text-center mb-3 font-medium">
        {new Date(match.matchDate).toLocaleDateString("en-GB", {
          weekday: "short",
          day: "numeric",
          month: "short",
        })}{" "}
        &middot; {match.venueCity}
      </div>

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
                onChange={(e) =>
                  onScoreChange(match.id, Number(e.target.value), scoreB ?? 0)
                }
                className="w-10 h-10 text-center text-lg font-bold border-2 border-gray-200 rounded-lg focus:border-gold focus:outline-none"
              />
              <span className="text-gray-300 font-bold">–</span>
              <input
                type="number"
                min="0"
                max="20"
                value={scoreB ?? ""}
                onChange={(e) =>
                  onScoreChange(match.id, scoreA ?? 0, Number(e.target.value))
                }
                className="w-10 h-10 text-center text-lg font-bold border-2 border-gray-200 rounded-lg focus:border-gold focus:outline-none"
              />
            </>
          )}
        </div>

        <div className="flex items-center gap-2 flex-1">
          <TeamFlag flagUrl={match.teamB.flagUrl} name={match.teamB.name} />
          <span className="text-sm font-semibold truncate">
            {match.teamB.name}
          </span>
        </div>
      </div>
    </div>
  );
}
