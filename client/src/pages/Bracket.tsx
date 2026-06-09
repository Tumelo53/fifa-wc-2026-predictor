import { useMemo } from "react";
import { useTournamentData } from "../hooks/useTournamentData";
import { predictFullTournament, type KnockoutPrediction } from "../utils/tournamentPredictor";
import { TeamFlag } from "../components/TeamFlag";
import { FormBadge } from "../components/FormBadge";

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

function BracketMatchCard({ prediction, highlight }: { prediction: KnockoutPrediction; highlight?: boolean }) {
  const isWinnerA = prediction.winner.id === prediction.teamA.id;

  return (
    <div className={`bg-white rounded-lg border p-3 ${highlight ? "border-gold ring-2 ring-gold/20" : "border-gray-100"}`}>
      <div className="text-[10px] font-bold text-slate uppercase tracking-wider mb-2">
        {prediction.matchLabel}
      </div>

      {/* Team A */}
      <div className={`flex items-center justify-between py-1 ${!isWinnerA ? "opacity-40" : ""}`}>
        <div className="flex items-center gap-2">
          <TeamFlag flagUrl={prediction.teamA.flagUrl} name={prediction.teamA.name} size="sm" />
          <span className={`text-sm ${isWinnerA ? "font-bold text-navy" : "text-slate"}`}>
            {prediction.teamA.name}
          </span>
        </div>
        <span className={`text-sm font-bold ${isWinnerA ? "text-navy" : "text-slate"}`}>
          {prediction.scoreA}
        </span>
      </div>

      {/* Team B */}
      <div className={`flex items-center justify-between py-1 ${isWinnerA ? "opacity-40" : ""}`}>
        <div className="flex items-center gap-2">
          <TeamFlag flagUrl={prediction.teamB.flagUrl} name={prediction.teamB.name} size="sm" />
          <span className={`text-sm ${!isWinnerA ? "font-bold text-navy" : "text-slate"}`}>
            {prediction.teamB.name}
          </span>
        </div>
        <span className={`text-sm font-bold ${!isWinnerA ? "text-navy" : "text-slate"}`}>
          {prediction.scoreB}
        </span>
      </div>
    </div>
  );
}

export function Bracket() {
  const { teams, matches, simulations, loading } = useTournamentData();

  const tournament = useMemo(() => {
    if (teams.length === 0 || matches.length === 0) return null;
    return predictFullTournament(teams, matches);
  }, [teams, matches]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-navy border-t-gold rounded-full animate-spin" />
        <p className="text-slate">Building bracket...</p>
      </div>
    );
  }

  const top10 = simulations.slice(0, 10);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="font-heading text-3xl font-bold mb-2">Tournament Bracket</h1>
      <p className="text-slate mb-8">
        Dixon-Coles model with recency-weighted form &amp; Monte Carlo win probabilities.
      </p>

      {/* ─── Champion Banner ──────────────────────────────────────── */}
      {tournament && (
        <div className="bg-navy rounded-2xl p-6 mb-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-gold/10 rounded-full -translate-y-1/2 translate-x-1/2" />
          <div className="relative flex flex-col sm:flex-row items-center gap-6">
            <div className="text-center sm:text-left flex-1">
              <p className="text-gold text-xs font-bold uppercase tracking-widest mb-1">
                Predicted Champion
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
                  <img src={tournament.runnerUp.flagUrl} alt="" className="w-8 h-6 object-cover rounded" />
                  <span className="font-semibold">{tournament.runnerUp.name}</span>
                </div>
              </div>
              <div>
                <p className="text-gray-400 text-xs uppercase tracking-wider">Third</p>
                <div className="flex items-center gap-2 mt-1">
                  <img src={tournament.thirdPlace.flagUrl} alt="" className="w-8 h-6 object-cover rounded" />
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

      {/* ─── Bracket Visualization ────────────────────────────────── */}
      {tournament && (
        <div className="space-y-8 mb-12">
          {/* Final & Third Place */}
          <div>
            <h2 className="font-heading text-lg font-bold mb-3 flex items-center gap-2">
              Final & Third Place <span className="text-gold">★</span>
            </h2>
            <div className="grid md:grid-cols-2 gap-3">
              <BracketMatchCard prediction={tournament.knockout.final} highlight />
              <BracketMatchCard prediction={tournament.knockout.third} />
            </div>
          </div>

          {/* Semi-Finals */}
          <div>
            <h2 className="font-heading text-lg font-bold mb-3">Semi-Finals</h2>
            <div className="grid md:grid-cols-2 gap-3">
              {tournament.knockout.sf.map((m) => (
                <BracketMatchCard key={m.matchLabel} prediction={m} />
              ))}
            </div>
          </div>

          {/* Quarter-Finals */}
          <div>
            <h2 className="font-heading text-lg font-bold mb-3">Quarter-Finals</h2>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {tournament.knockout.qf.map((m) => (
                <BracketMatchCard key={m.matchLabel} prediction={m} />
              ))}
            </div>
          </div>

          {/* Round of 16 */}
          <div>
            <h2 className="font-heading text-lg font-bold mb-3">Round of 16</h2>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {tournament.knockout.r16.map((m) => (
                <BracketMatchCard key={m.matchLabel} prediction={m} />
              ))}
            </div>
          </div>

          {/* Round of 32 */}
          <div>
            <h2 className="font-heading text-lg font-bold mb-3">Round of 32</h2>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
              {tournament.knockout.r32.map((m) => (
                <BracketMatchCard key={m.matchLabel} prediction={m} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ─── Monte Carlo Probabilities Table ──────────────────────── */}
      {top10.length > 0 && (
        <>
          <h2 className="font-heading text-xl font-bold mb-2">Win Probabilities</h2>
          <p className="text-slate text-sm mb-3">
            Based on 10,000 Monte Carlo simulations. Shows likelihood of reaching each round.
          </p>
          <div className="flex items-center gap-4 mb-4 text-xs text-slate">
            <span className="font-semibold uppercase tracking-wider">Form:</span>
            <span className="flex items-center gap-1"><span className="text-orange-500">🔥</span> Hot</span>
            <span className="flex items-center gap-1"><span className="text-gray-400">▬</span> Steady</span>
            <span className="flex items-center gap-1"><span className="text-blue-400">❄️</span> Cold</span>
            <span className="text-gray-400">— recent results weighted into the model</span>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-navy text-white text-xs uppercase tracking-wider">
                    <th className="text-left py-3 px-4 w-10">#</th>
                    <th className="text-left py-3 px-4">Team</th>
                    <th className="text-left py-3 px-3 w-10">Grp</th>
                    <th className="text-left py-3 px-3 w-20">Form</th>
                    <th className="text-left py-3 px-3 min-w-[130px]">R32</th>
                    <th className="text-left py-3 px-3 min-w-[130px]">QF</th>
                    <th className="text-left py-3 px-3 min-w-[130px]">SF</th>
                    <th className="text-left py-3 px-3 min-w-[130px]">Final</th>
                    <th className="text-left py-3 px-3 min-w-[130px]">Winner</th>
                  </tr>
                </thead>
                <tbody>
                  {simulations.map((sim, i) => (
                    <tr
                      key={sim.id}
                      className={`border-b border-gray-50 hover:bg-gray-50/50 ${i < 3 ? "bg-gold/5" : ""}`}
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
                        <FormBadge teamId={sim.team.id} fallbackElo={sim.team.eloRating} />
                      </td>
                      <td className="py-3 px-3"><ProbBar value={sim.r16Probability} color="bg-green-400" /></td>
                      <td className="py-3 px-3"><ProbBar value={sim.qfProbability} color="bg-blue-400" /></td>
                      <td className="py-3 px-3"><ProbBar value={sim.sfProbability} color="bg-purple-400" /></td>
                      <td className="py-3 px-3"><ProbBar value={sim.finalProbability} color="bg-orange-400" /></td>
                      <td className="py-3 px-3"><ProbBar value={sim.winProbability} color="bg-gold" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
