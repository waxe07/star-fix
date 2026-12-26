/** Finds what "*word" is meant to correct: the most similar word in the last messages of the same person. */

/** How many letters have to be changed, added, dropped or swapped with a neighbour. */
export function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => i ? (j ? 0 : i) : j));
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
const bare = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/**
 * Index of the word that is corrected and how sure it is, 0..1. The word may be typed only in part: then its beginning is compared.
 * now - the word that is lit at the moment: it stays while it fits, so the light does not jump from word to word during typing.
 */
export function match(typed: string, words: string[], now = -1): { index: number; sure: number } | undefined {
  const t = /^\*\s*(\S+)$|^(\S+)\*$/.exec(typed.trim()), want = bare(t?.[1] ?? t?.[2] ?? '');
  if (want.length < 2) return undefined;
  let best: { index: number; sure: number } | undefined;
  words.forEach((w, index) => {
    const have = bare(w);
    if (have.length < 2 || have === want) return;
    const whole = distance(want, have), start = want.length < have.length ? distance(want, have.slice(0, want.length)) + 0.35 : whole, like = 1 - Math.min(whole, start) / Math.max(want.length, 3);
    // Short words like "the" are similar to the beginning of almost anything.
    const sure = like * (have.length < 4 ? 0.8 : 1) + (index === now && like > 0.5 ? 0.1 : 0);
    if (sure > 0.5 && (!best || sure >= best.sure)) best = { index, sure };
  });
  return best;
}
