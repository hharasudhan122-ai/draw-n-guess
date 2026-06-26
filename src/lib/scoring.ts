/**
 * Points for guesser: 100% for first correct guess, decreasing for later.
 * Points for drawer: average of guessers' points.
 */
export function calcGuesserPoints(
  rank: number, // 1 = first to guess
  totalPlayers: number,
  drawTimeSeconds: number,
  elapsedMs: number
): number {
  const timeRatio = Math.max(0, 1 - elapsedMs / (drawTimeSeconds * 1000));
  const basePoints = Math.round(100 + timeRatio * 200); // 100-300 range
  const rankPenalty = (rank - 1) * 20;
  return Math.max(50, basePoints - rankPenalty);
}

export function calcDrawerPoints(guessCount: number, totalGuessers: number): number {
  if (totalGuessers === 0) return 0;
  return Math.round((guessCount / totalGuessers) * 100);
}
