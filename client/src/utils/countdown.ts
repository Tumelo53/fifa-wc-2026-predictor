export interface CountdownValues {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
}

// First match: Mexico vs South Africa, 19:00 UTC (21:00 SAST), 11 June 2026
const TOURNAMENT_START = new Date("2026-06-11T19:00:00Z").getTime();

export function getCountdown(): CountdownValues {
  const now = Date.now();
  const total = Math.max(0, TOURNAMENT_START - now);

  return {
    days: Math.floor(total / (1000 * 60 * 60 * 24)),
    hours: Math.floor((total / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((total / (1000 * 60)) % 60),
    seconds: Math.floor((total / 1000) % 60),
    total,
  };
}
