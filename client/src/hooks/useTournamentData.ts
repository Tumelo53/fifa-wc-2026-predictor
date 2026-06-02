import { useEffect } from "react";
import { useTournamentStore } from "../store/tournamentStore";
import { api } from "../utils/api";
import { staticTeams, staticMatches } from "../utils/staticData";
import { runSimulation } from "../utils/simulation";
import type { Team, Match, SimulationResult } from "../types";

export function useTournamentData() {
  const { teams, matches, simulations, loading, setTeams, setMatches, setSimulations, setLoading } =
    useTournamentStore();

  useEffect(() => {
    if (teams.length > 0) return;

    let cancelled = false;
    setLoading(true);

    Promise.all([
      api.get<Team[]>("/teams"),
      api.get<Match[]>("/matches"),
      api.get<SimulationResult[]>("/simulations/latest").catch(() => []),
    ])
      .then(([teamsData, matchesData, simData]) => {
        if (cancelled) return;
        setTeams(teamsData);
        setMatches(matchesData);
        if (simData.length > 0) {
          setSimulations(simData);
        } else {
          setSimulations(runSimulation(teamsData, 10000));
        }
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setTeams(staticTeams);
        setMatches(staticMatches);
        setSimulations(runSimulation(staticTeams, 10000));
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [teams.length, setTeams, setMatches, setSimulations, setLoading]);

  return { teams, matches, simulations, loading };
}
