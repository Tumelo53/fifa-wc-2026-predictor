import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Prediction } from "../types";

export interface PredictionInput {
  matchId: string;
  predictedWinner?: string; // teamId or "draw"
  scoreA?: number;
  scoreB?: number;
}

interface PredictionState {
  predictions: Record<string, PredictionInput>;
  savedPredictions: Prediction[];
  setPrediction: (matchId: string, input: Omit<PredictionInput, "matchId">) => void;
  setWinnerPick: (
    matchId: string,
    pick: { winner: string; scoreA: number; scoreB: number }
  ) => void;
  bulkSetPredictions: (inputs: PredictionInput[]) => void;
  setSavedPredictions: (predictions: Prediction[]) => void;
  getPrediction: (matchId: string) => PredictionInput | undefined;
  clearPredictions: () => void;
}

export const usePredictionStore = create<PredictionState>()(
  persist(
    (set, get) => ({
      predictions: {},
      savedPredictions: [],
      setPrediction: (matchId, input) =>
        set((state) => ({
          predictions: {
            ...state.predictions,
            [matchId]: { matchId, ...input },
          },
        })),
      setWinnerPick: (matchId, { winner, scoreA, scoreB }) =>
        set((state) => ({
          predictions: {
            ...state.predictions,
            [matchId]: { matchId, predictedWinner: winner, scoreA, scoreB },
          },
        })),
      bulkSetPredictions: (inputs) =>
        set((state) => {
          const next = { ...state.predictions };
          for (const input of inputs) {
            next[input.matchId] = { ...input };
          }
          return { predictions: next };
        }),
      setSavedPredictions: (savedPredictions) => set({ savedPredictions }),
      getPrediction: (matchId) => get().predictions[matchId],
      clearPredictions: () => set({ predictions: {} }),
    }),
    { name: "fifa-predictions" }
  )
);
