import { create } from "zustand";
import type { Team, Match, SimulationResult } from "../types";

interface TournamentState {
  teams: Team[];
  matches: Match[];
  simulations: SimulationResult[];
  loading: boolean;
  setTeams: (teams: Team[]) => void;
  setMatches: (matches: Match[]) => void;
  setSimulations: (simulations: SimulationResult[]) => void;
  setLoading: (loading: boolean) => void;
  getGroupTeams: (group: string) => Team[];
  getGroupMatches: (group: string) => Match[];
}

export const useTournamentStore = create<TournamentState>()((set, get) => ({
  teams: [],
  matches: [],
  simulations: [],
  loading: false,
  setTeams: (teams) => set({ teams }),
  setMatches: (matches) => set({ matches }),
  setSimulations: (simulations) => set({ simulations }),
  setLoading: (loading) => set({ loading }),
  getGroupTeams: (group) => get().teams.filter((t) => t.group === group),
  getGroupMatches: (group) =>
    get().matches.filter((m) => m.stage === "GROUP" && m.groupName === group),
}));
