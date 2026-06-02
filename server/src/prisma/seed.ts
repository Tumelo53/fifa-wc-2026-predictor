import { PrismaClient, Stage } from "@prisma/client";

const prisma = new PrismaClient();

const teams = [
  // Group A
  { name: "Morocco", fifaRanking: 14, eloRating: 1753, group: "A", continent: "Africa", code: "ma" },
  { name: "Peru", fifaRanking: 32, eloRating: 1638, group: "A", continent: "South America", code: "pe" },
  { name: "Canada", fifaRanking: 43, eloRating: 1601, group: "A", continent: "North America", code: "ca" },
  { name: "Panama", fifaRanking: 47, eloRating: 1573, group: "A", continent: "North America", code: "pa" },
  // Group B
  { name: "Portugal", fifaRanking: 6, eloRating: 1891, group: "B", continent: "Europe", code: "pt" },
  { name: "Ecuador", fifaRanking: 28, eloRating: 1663, group: "B", continent: "South America", code: "ec" },
  { name: "Paraguay", fifaRanking: 50, eloRating: 1555, group: "B", continent: "South America", code: "py" },
  { name: "Saudi Arabia", fifaRanking: 56, eloRating: 1530, group: "B", continent: "Asia", code: "sa" },
  // Group C
  { name: "France", fifaRanking: 2, eloRating: 1984, group: "C", continent: "Europe", code: "fr" },
  { name: "Colombia", fifaRanking: 12, eloRating: 1771, group: "C", continent: "South America", code: "co" },
  { name: "Uzbekistan", fifaRanking: 65, eloRating: 1497, group: "C", continent: "Asia", code: "uz" },
  { name: "New Zealand", fifaRanking: 93, eloRating: 1378, group: "C", continent: "Oceania", code: "nz" },
  // Group D
  { name: "Argentina", fifaRanking: 1, eloRating: 2061, group: "D", continent: "South America", code: "ar" },
  { name: "Ukraine", fifaRanking: 22, eloRating: 1714, group: "D", continent: "Europe", code: "ua" },
  { name: "Egypt", fifaRanking: 35, eloRating: 1626, group: "D", continent: "Africa", code: "eg" },
  { name: "Trinidad and Tobago", fifaRanking: 101, eloRating: 1340, group: "D", continent: "North America", code: "tt" },
  // Group E
  { name: "Spain", fifaRanking: 3, eloRating: 1945, group: "E", continent: "Europe", code: "es" },
  { name: "Australia", fifaRanking: 24, eloRating: 1697, group: "E", continent: "Asia", code: "au" },
  { name: "Bolivia", fifaRanking: 60, eloRating: 1508, group: "E", continent: "South America", code: "bo" },
  { name: "Honduras", fifaRanking: 73, eloRating: 1459, group: "E", continent: "North America", code: "hn" },
  // Group F
  { name: "England", fifaRanking: 5, eloRating: 1903, group: "F", continent: "Europe", code: "gb-eng" },
  { name: "Senegal", fifaRanking: 21, eloRating: 1717, group: "F", continent: "Africa", code: "sn" },
  { name: "Poland", fifaRanking: 25, eloRating: 1690, group: "F", continent: "Europe", code: "pl" },
  { name: "Slovenia", fifaRanking: 52, eloRating: 1545, group: "F", continent: "Europe", code: "si" },
  // Group G
  { name: "Germany", fifaRanking: 8, eloRating: 1872, group: "G", continent: "Europe", code: "de" },
  { name: "Uruguay", fifaRanking: 11, eloRating: 1781, group: "G", continent: "South America", code: "uy" },
  { name: "Mexico", fifaRanking: 15, eloRating: 1748, group: "G", continent: "North America", code: "mx" },
  { name: "FIFA Invitee G4", fifaRanking: 100, eloRating: 1350, group: "G", continent: "TBD", code: "un" },
  // Group H
  { name: "Netherlands", fifaRanking: 4, eloRating: 1924, group: "H", continent: "Europe", code: "nl" },
  { name: "Japan", fifaRanking: 16, eloRating: 1746, group: "H", continent: "Asia", code: "jp" },
  { name: "Iran", fifaRanking: 20, eloRating: 1721, group: "H", continent: "Asia", code: "ir" },
  { name: "Costa Rica", fifaRanking: 67, eloRating: 1491, group: "H", continent: "North America", code: "cr" },
  // Group I
  { name: "Brazil", fifaRanking: 7, eloRating: 1882, group: "I", continent: "South America", code: "br" },
  { name: "Italy", fifaRanking: 9, eloRating: 1850, group: "I", continent: "Europe", code: "it" },
  { name: "Albania", fifaRanking: 55, eloRating: 1532, group: "I", continent: "Europe", code: "al" },
  { name: "Indonesia", fifaRanking: 91, eloRating: 1385, group: "I", continent: "Asia", code: "id" },
  // Group J
  { name: "Belgium", fifaRanking: 10, eloRating: 1821, group: "J", continent: "Europe", code: "be" },
  { name: "South Korea", fifaRanking: 23, eloRating: 1710, group: "J", continent: "Asia", code: "kr" },
  { name: "Chile", fifaRanking: 33, eloRating: 1632, group: "J", continent: "South America", code: "cl" },
  { name: "Nigeria", fifaRanking: 36, eloRating: 1620, group: "J", continent: "Africa", code: "ng" },
  // Group K
  { name: "Croatia", fifaRanking: 13, eloRating: 1762, group: "K", continent: "Europe", code: "hr" },
  { name: "Serbia", fifaRanking: 30, eloRating: 1652, group: "K", continent: "Europe", code: "rs" },
  { name: "Cameroon", fifaRanking: 44, eloRating: 1598, group: "K", continent: "Africa", code: "cm" },
  { name: "Bahrain", fifaRanking: 80, eloRating: 1437, group: "K", continent: "Asia", code: "bh" },
  // Group L
  { name: "USA", fifaRanking: 17, eloRating: 1740, group: "L", continent: "North America", code: "us" },
  { name: "Denmark", fifaRanking: 18, eloRating: 1735, group: "L", continent: "Europe", code: "dk" },
  { name: "Wales", fifaRanking: 27, eloRating: 1670, group: "L", continent: "Europe", code: "gb-wls" },
  { name: "Tunisia", fifaRanking: 40, eloRating: 1610, group: "L", continent: "Africa", code: "tn" },
];

const venues = [
  "New York/New Jersey", "Los Angeles", "Dallas", "San Francisco",
  "Miami", "Houston", "Atlanta", "Philadelphia",
  "Seattle", "Kansas City", "Boston", "Mexico City",
  "Guadalajara", "Monterrey", "Toronto", "Vancouver",
];

function randomVenue(): string {
  return venues[Math.floor(Math.random() * venues.length)];
}

async function main() {
  console.log("Clearing existing data...");
  await prisma.prediction.deleteMany();
  await prisma.simulationResult.deleteMany();
  await prisma.match.deleteMany();
  await prisma.user.deleteMany();
  await prisma.team.deleteMany();

  console.log("Seeding teams...");
  const createdTeams: Record<string, string> = {};
  for (const t of teams) {
    const team = await prisma.team.create({
      data: {
        name: t.name,
        fifaRanking: t.fifaRanking,
        eloRating: t.eloRating,
        group: t.group,
        flagUrl: `https://flagcdn.com/${t.code}.svg`,
        continent: t.continent,
      },
    });
    createdTeams[t.name] = team.id;
  }

  console.log("Seeding group stage matches...");
  const groups = [...new Set(teams.map((t) => t.group))];
  let matchDay = new Date("2026-06-11T18:00:00Z");

  for (const group of groups) {
    const groupTeams = teams.filter((t) => t.group === group);
    const pairs: [number, number][] = [
      [0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2],
    ];
    for (const [i, j] of pairs) {
      await prisma.match.create({
        data: {
          stage: Stage.GROUP,
          groupName: group,
          teamAId: createdTeams[groupTeams[i].name],
          teamBId: createdTeams[groupTeams[j].name],
          matchDate: new Date(matchDay),
          venueCity: randomVenue(),
        },
      });
      matchDay = new Date(matchDay.getTime() + 4 * 60 * 60 * 1000);
    }
  }

  console.log("Seeding knockout stage placeholder matches...");
  const knockoutStages: { stage: Stage; count: number; startDate: string }[] = [
    { stage: Stage.R32, count: 16, startDate: "2026-07-01T18:00:00Z" },
    { stage: Stage.R16, count: 8, startDate: "2026-07-05T18:00:00Z" },
    { stage: Stage.QF, count: 4, startDate: "2026-07-09T18:00:00Z" },
    { stage: Stage.SF, count: 2, startDate: "2026-07-13T18:00:00Z" },
    { stage: Stage.THIRD, count: 1, startDate: "2026-07-18T18:00:00Z" },
    { stage: Stage.FINAL, count: 1, startDate: "2026-07-19T20:00:00Z" },
  ];

  const teamIds = Object.values(createdTeams);
  for (const ks of knockoutStages) {
    let koDate = new Date(ks.startDate);
    for (let i = 0; i < ks.count; i++) {
      await prisma.match.create({
        data: {
          stage: ks.stage,
          teamAId: teamIds[0],
          teamBId: teamIds[1],
          matchDate: new Date(koDate),
          venueCity: randomVenue(),
        },
      });
      koDate = new Date(koDate.getTime() + 24 * 60 * 60 * 1000);
    }
  }

  console.log("Seed complete!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
