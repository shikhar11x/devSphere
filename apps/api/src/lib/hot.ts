/**
 * Reddit-style "hot" rank: votes count logarithmically, and newer posts get a steady time bonus,
 * so a fresh post with a few votes can outrank an old post with many.
 */
export function hotScore(score: number, createdAt: Date) {
  const order = Math.log10(Math.max(Math.abs(score), 1));
  const sign = score > 0 ? 1 : score < 0 ? -1 : 0;
  const seconds = createdAt.getTime() / 1000 - 1_700_000_000;
  return Math.round((sign * order + seconds / 45_000) * 1e7) / 1e7;
}