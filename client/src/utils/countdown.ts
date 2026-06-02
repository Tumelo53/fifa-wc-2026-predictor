export interface CountdownValues {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  total: number;
}

const TOURNAMENT_START = new Date("2026-06-11T00:00:00Z").getTime();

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
