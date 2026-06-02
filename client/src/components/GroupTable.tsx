import type { GroupStanding } from "../types";
import { TeamFlag } from "./TeamFlag";

interface GroupTableProps {
  group: string;
  standings: GroupStanding[];
}

export function GroupTable({ group, standings }: GroupTableProps) {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="bg-navy text-white px-4 py-2.5">
        <h3 className="font-heading font-bold text-sm tracking-wide">
          GROUP {group}
        </h3>
      </div>
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-100 text-xs text-slate uppercase tracking-wider">
            <th className="text-left py-2 px-3">#</th>
            <th className="text-left py-2 px-3">Team</th>
            <th className="text-center py-2 px-1">P</th>
            <th className="text-center py-2 px-1">W</th>
            <th className="text-center py-2 px-1">D</th>
            <th className="text-center py-2 px-1">L</th>
            <th className="text-center py-2 px-1">GD</th>
            <th className="text-center py-2 px-1 font-bold">Pts</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((s, i) => (
            <tr
              key={s.team.id}
              className={`border-b border-gray-50 ${
                i < 2
                  ? "bg-green-50/50"
                  : i === 2
                    ? "bg-yellow-50/50"
                    : ""
              }`}
            >
              <td className="py-2 px-3 font-medium text-slate">{i + 1}</td>
              <td className="py-2 px-3">
                <div className="flex items-center gap-2">
                  <TeamFlag flagUrl={s.team.flagUrl} name={s.team.name} size="sm" />
                  <span className="font-medium">{s.team.name}</span>
                </div>
              </td>
              <td className="text-center py-2 px-1">{s.played}</td>
              <td className="text-center py-2 px-1">{s.won}</td>
              <td className="text-center py-2 px-1">{s.drawn}</td>
              <td className="text-center py-2 px-1">{s.lost}</td>
              <td className="text-center py-2 px-1">
                {s.goalDifference > 0 ? `+${s.goalDifference}` : s.goalDifference}
              </td>
              <td className="text-center py-2 px-1 font-bold">{s.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-3 py-1.5 text-xs text-slate flex gap-3">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-green-400" /> Advance
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-full bg-yellow-400" /> Possible 3rd
        </span>
      </div>
    </div>
  );
}
