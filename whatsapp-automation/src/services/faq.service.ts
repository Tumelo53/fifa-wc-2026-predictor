export interface FaqCandidate {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
}

export interface FaqMatch {
  entry: FaqCandidate;
  score: number;
}

const STOP_WORDS = new Set([
  "a", "an", "and", "are", "at", "be", "can", "do", "does", "for", "から", "how", "i", "in", "is",
  "it", "me", "my", "of", "on", "or", "please", "the", "to", "u", "what", "when", "where", "which",
  "who", "why", "you", "your",
]);

export function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function tokenise(value: string): string[] {
  return normalise(value)
    .split(" ")
    .filter((token) => token.length > 1 && !STOP_WORDS.has(token));
}

/**
 * Cheap keyword match so common questions never cost an API call.
 * An explicit keyword hit outweighs an incidental word shared with the question.
 */
export function matchFaq(entries: FaqCandidate[], question: string): FaqMatch | null {
  const tokens = tokenise(question);
  if (tokens.length === 0) return null;

  const tokenSet = new Set(tokens);
  let best: FaqMatch | null = null;

  for (const entry of entries) {
    let score = 0;

    for (const keyword of entry.keywords) {
      const normalisedKeyword = normalise(keyword);
      if (!normalisedKeyword) continue;
      // Multi-word keywords must appear as a phrase.
      if (normalisedKeyword.includes(" ")) {
        if (normalise(question).includes(normalisedKeyword)) score += 3;
      } else if (tokenSet.has(normalisedKeyword)) {
        score += 3;
      }
    }

    for (const token of tokenise(entry.question)) {
      if (tokenSet.has(token)) score += 1;
    }

    if (score > 0 && (best === null || score > best.score)) {
      best = { entry, score };
    }
  }

  // One incidental shared word is not a match.
  return best && best.score >= 2 ? best : null;
}
