export type CommunityPlay = {
  chartId: string;
  chartName: string;
  constant: number;
  accuracy: number;
  score: number;
  fullCombo: boolean;
};

export type CommunitySlot = CommunityPlay & {
  rating: number;
  isPhi: boolean;
  slot: "P" | "B";
};

export type CommunityPool = {
  p3: Array<CommunitySlot | null>;
  b27: CommunitySlot[];
  entries: CommunitySlot[];
  communityRks: number;
};

export function playRating(accuracy: number, constant: number): number {
  if (!Number.isFinite(accuracy) || !Number.isFinite(constant) || constant <= 0) return 0;
  if (accuracy >= 100) return constant;
  if (accuracy < 70) return 0;
  return ((accuracy - 55) / 45) ** 2 * constant;
}

export function buildCommunityPool(plays: CommunityPlay[]): CommunityPool {
  const normalized = plays
    .filter((play) => Number.isFinite(play.constant) && play.constant > 0)
    .map((play) => ({
      ...play,
      accuracy: Math.max(0, Math.min(100, play.accuracy)),
      rating: playRating(play.accuracy, play.constant),
      isPhi: play.accuracy >= 100 || play.score >= 1_000_000,
      slot: "B" as const
    }))
    .sort((a, b) =>
      b.rating - a.rating ||
      b.accuracy - a.accuracy ||
      b.score - a.score ||
      b.constant - a.constant ||
      a.chartId.localeCompare(b.chartId)
    );

  // Phi slots are selected independently from the three highest Phi plays.
  const phi = normalized.filter((play) => play.isPhi).slice(0, 3);
  const best = normalized.slice(0, 27);
  const p3: Array<CommunitySlot | null> = [phi[0] ?? null, phi[1] ?? null, phi[2] ?? null]
    .map((play) => play ? { ...play, slot: "P" as const } : null);
  const b27 = best.map((play) => ({ ...play, slot: "B" as const }));
  const total = [...p3.filter((x): x is CommunitySlot => x !== null), ...b27]
    .reduce((sum, play) => sum + play.rating, 0);

  return {
    p3,
    b27,
    entries: [...p3.filter((x): x is CommunitySlot => x !== null), ...b27],
    communityRks: total / 30
  };
}
