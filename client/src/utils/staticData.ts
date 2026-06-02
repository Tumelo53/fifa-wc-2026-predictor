import type { Team, Match } from "../types";

let idCounter = 0;
function id() {
  return `static-${++idCounter}`;
}

const teamDefs: { name: string; fifaRanking: number; eloRating: number; group: string; continent: string; code: string }[] = [
  // Group A
  { name: "Mexico", fifaRanking: 15, eloRating: 1748, group: "A", continent: "North America", code: "mx" },
  { name: "South Africa", fifaRanking: 62, eloRating: 1489, group: "A", continent: "Africa", code: "za" },
  { name: "Korea Republic", fifaRanking: 23, eloRating: 1710, group: "A", continent: "Asia", code: "kr" },
  { name: "Czech Republic", fifaRanking: 37, eloRating: 1615, group: "A", continent: "Europe", code: "cz" },
  // Group B
  { name: "Canada", fifaRanking: 43, eloRating: 1601, group: "B", continent: "North America", code: "ca" },
  { name: "Bosnia and Herzegovina", fifaRanking: 58, eloRating: 1520, group: "B", continent: "Europe", code: "ba" },
  { name: "Qatar", fifaRanking: 45, eloRating: 1580, group: "B", continent: "Asia", code: "qa" },
  { name: "Switzerland", fifaRanking: 19, eloRating: 1725, group: "B", continent: "Europe", code: "ch" },
  // Group C
  { name: "Brazil", fifaRanking: 7, eloRating: 1882, group: "C", continent: "South America", code: "br" },
  { name: "Morocco", fifaRanking: 14, eloRating: 1753, group: "C", continent: "Africa", code: "ma" },
  { name: "Haiti", fifaRanking: 90, eloRating: 1390, group: "C", continent: "North America", code: "ht" },
  { name: "Scotland", fifaRanking: 42, eloRating: 1605, group: "C", continent: "Europe", code: "gb-sct" },
  // Group D
  { name: "USA", fifaRanking: 17, eloRating: 1740, group: "D", continent: "North America", code: "us" },
  { name: "Paraguay", fifaRanking: 50, eloRating: 1555, group: "D", continent: "South America", code: "py" },
  { name: "Australia", fifaRanking: 24, eloRating: 1697, group: "D", continent: "Asia", code: "au" },
  { name: "Turkey", fifaRanking: 29, eloRating: 1660, group: "D", continent: "Europe", code: "tr" },
  // Group E
  { name: "Germany", fifaRanking: 8, eloRating: 1872, group: "E", continent: "Europe", code: "de" },
  { name: "Curacao", fifaRanking: 85, eloRating: 1420, group: "E", continent: "North America", code: "cw" },
  { name: "Cote d'Ivoire", fifaRanking: 39, eloRating: 1612, group: "E", continent: "Africa", code: "ci" },
  { name: "Ecuador", fifaRanking: 28, eloRating: 1663, group: "E", continent: "South America", code: "ec" },
  // Group F
  { name: "Netherlands", fifaRanking: 4, eloRating: 1924, group: "F", continent: "Europe", code: "nl" },
  { name: "Japan", fifaRanking: 16, eloRating: 1746, group: "F", continent: "Asia", code: "jp" },
  { name: "Sweden", fifaRanking: 34, eloRating: 1630, group: "F", continent: "Europe", code: "se" },
  { name: "Tunisia", fifaRanking: 40, eloRating: 1610, group: "F", continent: "Africa", code: "tn" },
  // Group G
  { name: "Belgium", fifaRanking: 10, eloRating: 1821, group: "G", continent: "Europe", code: "be" },
  { name: "Egypt", fifaRanking: 35, eloRating: 1626, group: "G", continent: "Africa", code: "eg" },
  { name: "Iran", fifaRanking: 20, eloRating: 1721, group: "G", continent: "Asia", code: "ir" },
  { name: "New Zealand", fifaRanking: 93, eloRating: 1378, group: "G", continent: "Oceania", code: "nz" },
  // Group H
  { name: "Spain", fifaRanking: 3, eloRating: 1945, group: "H", continent: "Europe", code: "es" },
  { name: "Cape Verde", fifaRanking: 72, eloRating: 1462, group: "H", continent: "Africa", code: "cv" },
  { name: "Saudi Arabia", fifaRanking: 56, eloRating: 1530, group: "H", continent: "Asia", code: "sa" },
  { name: "Uruguay", fifaRanking: 11, eloRating: 1781, group: "H", continent: "South America", code: "uy" },
  // Group I
  { name: "France", fifaRanking: 2, eloRating: 1984, group: "I", continent: "Europe", code: "fr" },
  { name: "Senegal", fifaRanking: 21, eloRating: 1717, group: "I", continent: "Africa", code: "sn" },
  { name: "Iraq", fifaRanking: 55, eloRating: 1535, group: "I", continent: "Asia", code: "iq" },
  { name: "Norway", fifaRanking: 46, eloRating: 1575, group: "I", continent: "Europe", code: "no" },
  // Group J
  { name: "Argentina", fifaRanking: 1, eloRating: 2061, group: "J", continent: "South America", code: "ar" },
  { name: "Algeria", fifaRanking: 38, eloRating: 1613, group: "J", continent: "Africa", code: "dz" },
  { name: "Austria", fifaRanking: 26, eloRating: 1680, group: "J", continent: "Europe", code: "at" },
  { name: "Jordan", fifaRanking: 68, eloRating: 1488, group: "J", continent: "Asia", code: "jo" },
  // Group K
  { name: "Portugal", fifaRanking: 6, eloRating: 1891, group: "K", continent: "Europe", code: "pt" },
  { name: "DR Congo", fifaRanking: 54, eloRating: 1540, group: "K", continent: "Africa", code: "cd" },
  { name: "Uzbekistan", fifaRanking: 65, eloRating: 1497, group: "K", continent: "Asia", code: "uz" },
  { name: "Colombia", fifaRanking: 12, eloRating: 1771, group: "K", continent: "South America", code: "co" },
  // Group L
  { name: "England", fifaRanking: 5, eloRating: 1903, group: "L", continent: "Europe", code: "gb-eng" },
  { name: "Croatia", fifaRanking: 13, eloRating: 1762, group: "L", continent: "Europe", code: "hr" },
  { name: "Ghana", fifaRanking: 61, eloRating: 1495, group: "L", continent: "Africa", code: "gh" },
  { name: "Panama", fifaRanking: 47, eloRating: 1573, group: "L", continent: "North America", code: "pa" },
];

const venues = [
  "New York/New Jersey", "Los Angeles", "Dallas", "San Francisco",
  "Miami", "Houston", "Atlanta", "Philadelphia",
  "Seattle", "Kansas City", "Boston", "Mexico City",
  "Guadalajara", "Monterrey", "Toronto", "Vancouver",
];

function buildTeams(): Team[] {
  return teamDefs.map((t) => ({
    id: `team-${t.code}`,
    name: t.name,
    fifaRanking: t.fifaRanking,
    eloRating: t.eloRating,
    group: t.group,
    flagUrl: `https://flagcdn.com/${t.code}.svg`,
    continent: t.continent,
  }));
}

function buildMatches(teams: Team[]): Match[] {
  const matches: Match[] = [];
  const groups = [...new Set(teams.map((t) => t.group))];
  let matchDay = new Date("2026-06-11T18:00:00Z");
  let venueIdx = 0;

  for (const group of groups) {
    const groupTeams = teams.filter((t) => t.group === group);
    const pairs: [number, number][] = [
      [0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2],
    ];

    for (const [i, j] of pairs) {
      const teamA = groupTeams[i];
      const teamB = groupTeams[j];
      matches.push({
        id: id(),
        stage: "GROUP",
        groupName: group,
        teamAId: teamA.id,
        teamBId: teamB.id,
        matchDate: new Date(matchDay).toISOString(),
        venueCity: venues[venueIdx % venues.length],
        teamA,
        teamB,
      });
      matchDay = new Date(matchDay.getTime() + 4 * 60 * 60 * 1000);
      venueIdx++;
    }
  }

  return matches;
}

export const staticTeams = buildTeams();
export const staticMatches = buildMatches(staticTeams);
