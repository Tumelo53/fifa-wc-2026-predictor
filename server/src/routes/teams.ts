import { Router, Request, Response } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
export const teamsRouter = Router();

teamsRouter.get("/", async (_req: Request, res: Response) => {
  const teams = await prisma.team.findMany({ orderBy: { fifaRanking: "asc" } });
  res.json(teams);
});

teamsRouter.get("/group/:group", async (req: Request, res: Response) => {
  const teams = await prisma.team.findMany({
    where: { group: String(req.params.group).toUpperCase() },
    orderBy: { fifaRanking: "asc" },
  });
  res.json(teams);
});

teamsRouter.get("/:id", async (req: Request, res: Response) => {
  const team = await prisma.team.findUnique({ where: { id: String(req.params.id) } });
  if (!team) {
    res.status(404).json({ error: "Team not found" });
    return;
  }
  res.json(team);
});
