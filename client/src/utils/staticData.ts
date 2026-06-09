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

// ─── Official FIFA World Cup 2026 group-stage fixtures ───────────────
// Real kickoff instants (ESPN schedule). Times are stored as true UTC
// (ET kickoff + 4h, since June US Eastern = EDT = UTC-4) so the UI can
// render them in any timezone. [utcKickoff, group, teamA, teamB, venue]
type Fixture = [string, string, string, string, string];

const FIXTURES: Fixture[] = [
  // ── Matchday 1 ──
  ["2026-06-11T19:00:00Z", "A", "Mexico", "South Africa", "Mexico City"],
  ["2026-06-12T02:00:00Z", "A", "Korea Republic", "Czech Republic", "Guadalajara"],
  ["2026-06-12T19:00:00Z", "B", "Canada", "Bosnia and Herzegovina", "Toronto"],
  ["2026-06-13T01:00:00Z", "D", "USA", "Paraguay", "Inglewood"],
  ["2026-06-13T19:00:00Z", "B", "Qatar", "Switzerland", "Santa Clara"],
  ["2026-06-13T22:00:00Z", "C", "Brazil", "Morocco", "East Rutherford"],
  ["2026-06-14T01:00:00Z", "C", "Haiti", "Scotland", "Foxborough"],
  ["2026-06-14T04:00:00Z", "D", "Australia", "Turkey", "Vancouver"],
  ["2026-06-14T17:00:00Z", "E", "Germany", "Curacao", "Houston"],
  ["2026-06-14T20:00:00Z", "F", "Netherlands", "Japan", "Arlington"],
  ["2026-06-14T23:00:00Z", "E", "Cote d'Ivoire", "Ecuador", "Philadelphia"],
  ["2026-06-15T02:00:00Z", "F", "Sweden", "Tunisia", "Monterrey"],
  ["2026-06-15T17:00:00Z", "H", "Spain", "Cape Verde", "Atlanta"],
  ["2026-06-15T22:00:00Z", "G", "Belgium", "Egypt", "Seattle"],
  ["2026-06-15T22:00:00Z", "H", "Saudi Arabia", "Uruguay", "Miami Gardens"],
  ["2026-06-16T04:00:00Z", "G", "Iran", "New Zealand", "Inglewood"],
  ["2026-06-16T19:00:00Z", "I", "France", "Senegal", "East Rutherford"],
  ["2026-06-16T22:00:00Z", "I", "Iraq", "Norway", "Foxborough"],
  ["2026-06-17T01:00:00Z", "J", "Argentina", "Algeria", "Kansas City"],
  ["2026-06-17T04:00:00Z", "J", "Austria", "Jordan", "Santa Clara"],
  ["2026-06-17T17:00:00Z", "K", "Portugal", "DR Congo", "Houston"],
  ["2026-06-17T20:00:00Z", "L", "England", "Croatia", "Arlington"],
  ["2026-06-17T23:00:00Z", "L", "Ghana", "Panama", "Toronto"],
  ["2026-06-18T02:00:00Z", "K", "Uzbekistan", "Colombia", "Mexico City"],
  // ── Matchday 2 ──
  ["2026-06-18T16:00:00Z", "A", "Czech Republic", "South Africa", "Atlanta"],
  ["2026-06-18T19:00:00Z", "B", "Switzerland", "Bosnia and Herzegovina", "Inglewood"],
  ["2026-06-18T22:00:00Z", "B", "Canada", "Qatar", "Vancouver"],
  ["2026-06-19T03:00:00Z", "A", "Mexico", "Korea Republic", "Guadalajara"],
  ["2026-06-19T19:00:00Z", "D", "USA", "Australia", "Seattle"],
  ["2026-06-19T22:00:00Z", "C", "Scotland", "Morocco", "Foxborough"],
  ["2026-06-20T01:00:00Z", "C", "Brazil", "Haiti", "Philadelphia"],
  ["2026-06-20T04:00:00Z", "D", "Turkey", "Paraguay", "Santa Clara"],
  ["2026-06-20T17:00:00Z", "F", "Netherlands", "Sweden", "Houston"],
  ["2026-06-20T20:00:00Z", "E", "Germany", "Cote d'Ivoire", "Toronto"],
  ["2026-06-21T00:00:00Z", "E", "Ecuador", "Curacao", "Kansas City"],
  ["2026-06-21T04:00:00Z", "F", "Tunisia", "Japan", "Monterrey"],
  ["2026-06-21T16:00:00Z", "H", "Spain", "Saudi Arabia", "Atlanta"],
  ["2026-06-21T19:00:00Z", "G", "Belgium", "Iran", "Inglewood"],
  ["2026-06-21T22:00:00Z", "H", "Uruguay", "Cape Verde", "Miami Gardens"],
  ["2026-06-22T01:00:00Z", "G", "New Zealand", "Egypt", "Vancouver"],
  ["2026-06-22T17:00:00Z", "J", "Argentina", "Austria", "Arlington"],
  ["2026-06-22T21:00:00Z", "I", "France", "Iraq", "Philadelphia"],
  ["2026-06-23T00:00:00Z", "I", "Norway", "Senegal", "East Rutherford"],
  ["2026-06-23T03:00:00Z", "J", "Jordan", "Algeria", "Santa Clara"],
  ["2026-06-23T17:00:00Z", "K", "Portugal", "Uzbekistan", "Houston"],
  ["2026-06-23T20:00:00Z", "L", "England", "Ghana", "Foxborough"],
  ["2026-06-23T23:00:00Z", "L", "Panama", "Croatia", "Toronto"],
  ["2026-06-24T02:00:00Z", "K", "Colombia", "DR Congo", "Guadalajara"],
  // ── Matchday 3 ──
  ["2026-06-24T19:00:00Z", "B", "Switzerland", "Canada", "Vancouver"],
  ["2026-06-24T19:00:00Z", "B", "Bosnia and Herzegovina", "Qatar", "Seattle"],
  ["2026-06-24T22:00:00Z", "C", "Scotland", "Brazil", "Miami Gardens"],
  ["2026-06-24T22:00:00Z", "C", "Morocco", "Haiti", "Atlanta"],
  ["2026-06-25T01:00:00Z", "A", "Czech Republic", "Mexico", "Mexico City"],
  ["2026-06-25T01:00:00Z", "A", "South Africa", "Korea Republic", "Monterrey"],
  ["2026-06-25T20:00:00Z", "E", "Ecuador", "Germany", "East Rutherford"],
  ["2026-06-25T20:00:00Z", "E", "Curacao", "Cote d'Ivoire", "Philadelphia"],
  ["2026-06-25T23:00:00Z", "F", "Japan", "Sweden", "Arlington"],
  ["2026-06-25T23:00:00Z", "F", "Tunisia", "Netherlands", "Kansas City"],
  ["2026-06-26T02:00:00Z", "D", "Turkey", "USA", "Inglewood"],
  ["2026-06-26T02:00:00Z", "D", "Paraguay", "Australia", "Santa Clara"],
  ["2026-06-26T19:00:00Z", "I", "Norway", "France", "Foxborough"],
  ["2026-06-26T19:00:00Z", "I", "Senegal", "Iraq", "Toronto"],
  ["2026-06-27T00:00:00Z", "H", "Cape Verde", "Saudi Arabia", "Houston"],
  ["2026-06-27T00:00:00Z", "H", "Uruguay", "Spain", "Guadalajara"],
  ["2026-06-27T03:00:00Z", "G", "Egypt", "Iran", "Seattle"],
  ["2026-06-27T03:00:00Z", "G", "New Zealand", "Belgium", "Vancouver"],
  ["2026-06-27T21:00:00Z", "L", "Panama", "England", "East Rutherford"],
  ["2026-06-27T21:00:00Z", "L", "Croatia", "Ghana", "Philadelphia"],
  ["2026-06-27T23:30:00Z", "K", "Colombia", "Portugal", "Miami Gardens"],
  ["2026-06-27T23:30:00Z", "K", "DR Congo", "Uzbekistan", "Atlanta"],
  ["2026-06-28T02:00:00Z", "J", "Algeria", "Austria", "Kansas City"],
  ["2026-06-28T02:00:00Z", "J", "Jordan", "Argentina", "Arlington"],
];

function buildMatches(teams: Team[]): Match[] {
  const byName = new Map(teams.map((t) => [t.name, t]));

  return FIXTURES.map(([utcKickoff, group, aName, bName, venue]) => {
    const teamA = byName.get(aName);
    const teamB = byName.get(bName);
    if (!teamA || !teamB) {
      throw new Error(`Fixture team not found: ${aName} vs ${bName}`);
    }
    return {
      id: id(),
      stage: "GROUP" as const,
      groupName: group,
      teamAId: teamA.id,
      teamBId: teamB.id,
      matchDate: utcKickoff,
      venueCity: venue,
      teamA,
      teamB,
    };
  });
}

export const staticTeams = buildTeams();
export const staticMatches = buildMatches(staticTeams);
