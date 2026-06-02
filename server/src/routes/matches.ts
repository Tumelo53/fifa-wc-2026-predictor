import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
export const matchesRouter = Router();

matchesRouter.get("/", async (req: Request, res: Response) => {
  const { stage, group } = req.query;
  const where: any = {};
  if (stage) where.stage = String(stage).toUpperCase();
  if (group) where.groupName = String(group).toUpperCase();

  const matches = await prisma.match.findMany({
    where,
    include: { teamA: true, teamB: true },
    orderBy: { matchDate: "asc" },
  });
  res.json(matches);
});

matchesRouter.get("/:id", async (req: Request, res: Response) => {
  const match = await prisma.match.findUnique({
    where: { id: String(req.params.id) },
    include: { teamA: true, teamB: true },
  });
  if (!match) {
    res.status(404).json({ error: "Match not found" });
    return;
  }
  res.json(match);
});
