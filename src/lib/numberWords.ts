/** Small deterministic number-word table so the parser accepts spoken words,
 * not only digits, across English, Hindi/Hinglish and basic Gujarati. */
const WORDS: Record<string, number> = {
  zero: 0, ek: 1, one: 1, do: 2, two: 2, teen: 3, three: 3, char: 4, chaar: 4, four: 4,
  paanch: 5, panch: 5, five: 5, che: 6, chhe: 6, six: 6, saat: 7, sat: 7, seven: 7,
  aath: 8, eight: 8, nau: 9, nine: 9, dus: 10, das: 10, ten: 10,
  gyarah: 11, eleven: 11, barah: 12, twelve: 12, terah: 13, thirteen: 13,
  chaudah: 14, fourteen: 14, pandrah: 15, fifteen: 15, solah: 16, sixteen: 16,
  satrah: 17, seventeen: 17, atharah: 18, eighteen: 18, unnees: 19, nineteen: 19,
  bees: 20, twenty: 20, tees: 30, thirty: 30, chalis: 40, chaalis: 40, forty: 40,
  pachas: 50, pachaas: 50, fifty: 50, saath: 60, sixty: 60, sattar: 70, seventy: 70,
  assi: 80, eighty: 80, nabbe: 90, ninety: 90, sau: 100, hundred: 100,
  // Gujarati (romanized, basic set) — be/trann overlap safely with no Hindi word above.
  be: 2, trann: 3,
};

const GUJARATI_DIGITS = "૦૧૨૩૪૫૬૭૮૯";
const MULTIPLIERS: Record<string, number> = {
  sau: 100, hundred: 100, hazaar: 1000, hazar: 1000, thousand: 1000,
  lakh: 100000, lac: 100000,
};

/** Gujarati digits are one UTF-16 unit each, so normalizing them keeps the
 * character offsets used by the parser intact. */
function normalizeDigits(text: string): string {
  return text.replace(/[૦-૯]/g, (d) => String(GUJARATI_DIGITS.indexOf(d)));
}

export function wordToNumber(word: string): number | null {
  const w = normalizeDigits(word.trim().toLowerCase());
  if (/^\d+(\.\d+)?$/.test(w)) return parseFloat(w);
  return w in WORDS ? WORDS[w] : null;
}

/** "paanch sau" / "5 hazaar" are spoken as two tokens but mean one number. */
function withMultiplier(normalized: string, value: number, index: number, length: number) {
  const next = normalized.slice(index + length).match(/^\s+([a-zA-Z]+)/);
  const mult = next ? MULTIPLIERS[next[1].toLowerCase()] : undefined;
  return mult ? { value: value * mult, length: length + next![0].length } : { value, length };
}

/** Finds the first number (digit, number-word, or word + multiplier) in a
 * clause, returning value + matched span for downstream item extraction. */
export function extractFirstNumber(text: string): { value: number; index: number; length: number } | null {
  const normalized = normalizeDigits(text);
  const digitMatch = normalized.match(/\d+(\.\d+)?/);
  if (digitMatch && digitMatch.index !== undefined) {
    const scaled = withMultiplier(normalized, parseFloat(digitMatch[0]), digitMatch.index, digitMatch[0].length);
    return { value: scaled.value, index: digitMatch.index, length: scaled.length };
  }
  const tokens = normalized.split(/\s+/);
  let cursor = 0;
  for (const token of tokens) {
    const clean = token.replace(/[^a-zA-Z]/g, "");
    const n = wordToNumber(clean);
    if (n !== null) {
      const index = normalized.indexOf(token, cursor);
      const scaled = withMultiplier(normalized, n, index, token.length);
      return { value: scaled.value, index, length: scaled.length };
    }
    cursor += token.length + 1;
  }
  return null;
}
