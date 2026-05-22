export function weightedMovingAverage(previous: number, next: number, alpha = 0.7): number {
  return alpha * next + (1 - alpha) * previous;
}
