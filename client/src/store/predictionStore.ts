import { create } from "zustand";
import type { Prediction } from "../types";

interface PredictionInput {
  matchId: string;
  predictedWinner?: string;
  scoreA?: number;
  scoreB?: number;
}

interface PredictionState {
  predictions: Record<string, PredictionInput>;
  savedPredictions: Prediction[];
  setPrediction: (matchId: string, input: Omit<PredictionInput, "matchId">) => void;
  setSavedPredictions: (predictions: Prediction[]) => void;
  getPrediction: (matchId: string) => PredictionInput | undefined;
  clearPredictions: () => void;
}

export const usePredictionStore = create<PredictionState>()((set, get) => ({
  predictions: {},
  savedPredictions: [],
  setPrediction: (matchId, input) =>
    set((state) => ({
      predictions: {
        ...state.predictions,
        [matchId]: { matchId, ...input },
      },
    })),
  setSavedPredictions: (savedPredictions) => set({ savedPredictions }),
  getPrediction: (matchId) => get().predictions[matchId],
  clearPredictions: () => set({ predictions: {} }),
}));
