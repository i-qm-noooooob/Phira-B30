import { describe, expect, it } from "vitest";
import { buildCommunityPool, playRating, type CommunityPlay } from "./community-rating";

const play = (chartId: string, accuracy: number, constant: number, score = Math.round(accuracy * 10_000)): CommunityPlay => ({
  chartId, chartName: chartId, accuracy, constant, score, fullCombo: accuracy >= 100
});

describe("community rating", () => {
  it("uses the community accuracy formula", () => {
    expect(playRating(100, 16)).toBe(16);
    expect(playRating(69.99, 16)).toBe(0);
    expect(playRating(100, 0)).toBe(0);
  });

  it("selects P3 separately and B27 from the overall top 27", () => {
    const plays = [
      play("phi-1", 100, 15, 1_000_000),
      play("phi-2", 100, 14, 1_000_000),
      play("phi-3", 100, 13, 1_000_000),
      ...Array.from({ length: 30 }, (_, i) => play(`normal-${i}`, 99, 18 - i * 0.1))
    ];
    const pool = buildCommunityPool(plays);
    expect(pool.p3.filter(Boolean)).toHaveLength(3);
    expect(pool.b27).toHaveLength(27);
    expect(pool.entries).toHaveLength(30);
    expect(pool.communityRks).toBeGreaterThan(0);
  });

  it("counts missing rating slots as zero", () => {
    const pool = buildCommunityPool([play("one", 100, 12, 1_000_000)]);
    expect(pool.communityRks).toBe(0.8);
  });
});
