import { useTournamentData } from "../hooks/useTournamentData";
import { TeamFlag } from "../components/TeamFlag";

function ProbBar({ value, color = "bg-gold" }: { value: number; color?: string }) {
  const pct = (value * 100).toFixed(1);
  return (
    <div className="flex items-center gap-1.5 w-full">
      <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${Math.max(Number(pct), 0.5)}%` }} />
      </div>
      <span className="text-xs font-semibold w-12 text-right tabular-nums">{pct}%</span>
    </div>
  );
}

export function Bracket() {
  const { simulations, loading } = useTournamentData();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-navy border-t-gold rounded-full animate-spin" />
        <p className="text-slate">Running 10,000 simulations...</p>
      </div>
    );
  }

  const top5 = simulations.slice(0, 5);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold mb-2">AI Predictions</h1>
      <p className="text-slate mb-8">
        Based on 10,000 Monte Carlo simulations using ELO ratings.
      </p>

      {/* Top 5 Favourites */}
      {top5.length > 0 && (
        <div className="grid sm:grid-cols-5 gap-4 mb-10">
          {top5.map((sim, i) => (
            <div
              key={sim.id}
              className={`bg-white rounded-xl border shadow-sm p-5 text-center ${
                i === 0 ? "border-gold shadow-md ring-2 ring-gold/20" : "border-gray-100"
              }`}
            >
              {i === 0 && (
                <div className="text-xs font-bold text-gold uppercase tracking-wider mb-2">
                  Favourite
                </div>
              )}
              <img
                src={sim.team.flagUrl}
                alt={sim.team.name}
                className="w-14 h-10 object-cover rounded mx-auto mb-2 shadow"
              />
              <div className="font-heading font-bold text-lg">{sim.team.name}</div>
              <div className="text-2xl font-heading font-bold text-gold mt-1">
                {(sim.winProbability * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-slate">to win it all</div>
            </div>
          ))}
        </div>
      )}

      {/* Full Table */}
      {simulations.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-navy text-white text-xs uppercase tracking-wider">
                  <th className="text-left py-3 px-4 w-10">#</th>
                  <th className="text-left py-3 px-4">Team</th>
                  <th className="text-left py-3 px-3 w-10">Grp</th>
                  <th className="text-left py-3 px-3 min-w-[140px]">R32</th>
                  <th className="text-left py-3 px-3 min-w-[140px]">QF</th>
                  <th className="text-left py-3 px-3 min-w-[140px]">SF</th>
                  <th className="text-left py-3 px-3 min-w-[140px]">Final</th>
                  <th className="text-left py-3 px-3 min-w-[140px]">Winner</th>
                </tr>
              </thead>
              <tbody>
                {simulations.map((sim, i) => (
                  <tr
                    key={sim.id}
                    className={`border-b border-gray-50 hover:bg-gray-50/50 ${
                      i < 3 ? "bg-gold/5" : ""
                    }`}
                  >
                    <td className="py-3 px-4 text-slate font-medium">{i + 1}</td>
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <TeamFlag flagUrl={sim.team.flagUrl} name={sim.team.name} size="sm" />
                        <span className="font-semibold">{sim.team.name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate font-medium">{sim.team.group}</td>
                    <td className="py-3 px-3">
                      <ProbBar value={sim.r16Probability} color="bg-green-400" />
                    </td>
                    <td className="py-3 px-3">
                      <ProbBar value={sim.qfProbability} color="bg-blue-400" />
                    </td>
                    <td className="py-3 px-3">
                      <ProbBar value={sim.sfProbability} color="bg-purple-400" />
                    </td>
                    <td className="py-3 px-3">
                      <ProbBar value={sim.finalProbability} color="bg-orange-400" />
                    </td>
                    <td className="py-3 px-3">
                      <ProbBar value={sim.winProbability} color="bg-gold" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
