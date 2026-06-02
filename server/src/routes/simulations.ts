import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
export const simulationsRouter = Router();

simulationsRouter.get("/latest", async (_req: Request, res: Response) => {
  const results = await prisma.simulationResult.findMany({
    orderBy: { runAt: "desc" },
    distinct: ["teamId"],
    include: { team: true },
  });
  res.json(results.sort((a, b) => b.winProbability - a.winProbability));
});
