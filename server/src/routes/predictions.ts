import { Router, Response } from "express";
import { PrismaClient } from "@prisma/client";
import { authenticate, AuthRequest } from "../middleware/auth";

const prisma = new PrismaClient();
export const predictionsRouter = Router();

predictionsRouter.get("/my", authenticate, async (req: AuthRequest, res: Response) => {
  const predictions = await prisma.prediction.findMany({
    where: { userId: req.userId! },
    include: { match: { include: { teamA: true, teamB: true } } },
    orderBy: { match: { matchDate: "asc" } },
  });
  res.json(predictions);
});

predictionsRouter.post("/", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { matchId, predictedWinner, scoreA, scoreB } = req.body;
    if (!matchId) {
      res.status(400).json({ error: "matchId is required" });
      return;
    }

    const prediction = await prisma.prediction.upsert({
      where: { userId_matchId: { userId: req.userId!, matchId } },
      update: { predictedWinner, scoreA, scoreB },
      create: { userId: req.userId!, matchId, predictedWinner, scoreA, scoreB },
    });
    res.json(prediction);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

predictionsRouter.post("/bulk", authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const { predictions } = req.body as {
      predictions: { matchId: string; predictedWinner?: string; scoreA?: number; scoreB?: number }[];
    };

    const results = await prisma.$transaction(
      predictions.map((p) =>
        prisma.prediction.upsert({
          where: { userId_matchId: { userId: req.userId!, matchId: p.matchId } },
          update: { predictedWinner: p.predictedWinner, scoreA: p.scoreA, scoreB: p.scoreB },
          create: { userId: req.userId!, matchId: p.matchId, predictedWinner: p.predictedWinner, scoreA: p.scoreA, scoreB: p.scoreB },
        })
      )
    );
    res.json(results);
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

predictionsRouter.get("/share/:slug", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { shareSlug: req.params.slug } });
  if (!user) {
    res.status(404).json({ error: "Not found" });
    return;
  }

  const predictions = await prisma.prediction.findMany({
    where: { userId: user.id },
    include: { match: { include: { teamA: true, teamB: true } } },
    orderBy: { match: { matchDate: "asc" } },
  });
  res.json({ email: user.email, predictions });
});
