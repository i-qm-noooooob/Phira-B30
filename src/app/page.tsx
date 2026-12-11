"use client";

import { FormEvent, useState } from "react";
import { parseUserId, type PhiraUser } from "@/lib/phira";

type CommunitySlot = { chartId: string; chartName: string; rating: number; accuracy: number; constant: number };
type CommunityResult = {
  revision: number; version: string; totalCharts: number; scannedCharts: number;
  communityRks: number; p3: Array<CommunitySlot | null>; b27: CommunitySlot[];
  playsCount: number; offlineManualCount: number;
};

export default function Home() {
  const [query, setQuery] = useState("");
  const [player, setPlayer] = useState<PhiraUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [community, setCommunity] = useState<CommunityResult | null>(null);
  const [communityError, setCommunityError] = useState("");
  const [syncing, setSyncing] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPlayer(null);
    setCommunity(null);
    setCommunityError("");
    const id = parseUserId(query);
    if (!id) {
      setError("Hãy nhập Phira User ID hoặc đường dẫn hồ sơ hợp lệ.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`/api/player/${id}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error === "player_not_found" ? "Không tìm thấy người chơi này." : data.message ?? "Không thể tải hồ sơ Phira.");
      setPlayer(data.player);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  }

  async function calculateCommunity() {
    if (!player) return;
    setSyncing(true);
    setCommunityError("");
    setCommunity(null);
    try {
      const response = await fetch(`/api/player/${player.id}/community`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.message ?? "Không thể đồng bộ Suonasi.");
      setCommunity(data.result);
    } catch (err) {
      setCommunityError(err instanceof Error ? err.message : "Đã xảy ra lỗi khi tính B30.");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <main className="shell">
      <nav className="topbar">
        <a className="brand" href="#"><span className="brand-mark">φ</span> PHIRA<span className="brand-muted">B30</span></a>
        <span className="top-pill"><i /> COMMUNITY RATING</span>
      </nav>

      <section className="hero">
        <div className="eyebrow"><span /> COMMUNITY PROJECT · NOT OFFICIAL RKS</div>
        <h1>Your Phira.<br /><em>Your ranking.</em></h1>
        <p className="hero-copy">Khám phá Community B30, theo dõi thành tích và so sánh rating cùng cộng đồng Phira.</p>
        <form className="search" onSubmit={search}>
          <span className="search-icon">⌕</span>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nhập Phira User ID hoặc link hồ sơ..." aria-label="Phira user ID" />
          <button type="submit" disabled={loading}>{loading ? "ĐANG TÌM..." : "TÌM KIẾM ↗"}</button>
        </form>
        {error && <p className="error">{error}</p>}
        {player && (
          <>
            <div className="player-card">
              <div className="avatar">{player.avatar ? <img src={player.avatar} alt="" /> : player.name.slice(0, 1).toUpperCase()}</div>
              <div className="player-info"><strong>{player.name}</strong><span>PHIRA ID · {player.id}</span></div>
              <div className="official-rks"><small>OFFICIAL RKS</small><b>{Number(player.rks ?? 0).toFixed(2)}</b></div>
              <a href={`https://phira.moe/user/${player.id}`} target="_blank" rel="noreferrer">PROFILE ↗</a>
            </div>
            <button className="calculate-button" onClick={calculateCommunity} disabled={syncing}>
              {syncing ? "ĐANG ĐỒNG BỘ SUONASI..." : "TÍNH COMMUNITY B30 ↗"}
            </button>
          </>
        )}
        {communityError && <p className="error">{communityError}</p>}
      </section>

      {community && (
        <section className="community-result">
          <div className="result-heading">
            <div><span className="section-kicker">SUONASI COMMUNITY DATA</span><h2>Community B30</h2></div>
            <div className="community-score"><small>COMMUNITY RKS</small><strong>{community.communityRks.toFixed(4)}</strong></div>
          </div>
          <div className="sync-meta">
            <span>{community.playsCount} lượt chơi được tính</span>
            <span>{community.offlineManualCount} điểm offline nhập thủ công</span>
            <span>{community.totalCharts.toLocaleString("vi-VN")} charts trong catalog</span>
            <span>Catalog v{community.version || community.revision}</span>
          </div>
          <h3>P3 · Top 3 Phi</h3>
          <div className="play-list">
            {community.p3.map((play, index) => <div className="play-row" key={`p-${index}`}>
              <b className="slot-tag">P{index + 1}</b>
              {play ? <><span className="play-name">{play.chartName}</span><span>{play.accuracy.toFixed(4)}%</span><strong>{play.rating.toFixed(4)}</strong></> : <span className="empty-slot">Chưa có thành tích Phi</span>}
            </div>)}
          </div>
          <h3>B27 · Best 27</h3>
          <div className="play-list">
            {community.b27.map((play, index) => <div className="play-row" key={play.chartId}>
              <b className="slot-tag">B{index + 1}</b><span className="play-name">{play.chartName}</span><span>{play.accuracy.toFixed(4)}%</span><strong>{play.rating.toFixed(4)}</strong>
            </div>)}
            {community.b27.length === 0 && <p className="empty-slot">Chưa có dữ liệu thành tích.</p>}
          </div>
          <p className="result-note">P3 được chọn độc lập với B27; các bài Phi có thể xuất hiện ở cả hai nhóm, đúng cách tính Community của PhiBot. Kết quả không phải RKS chính thức.</p>
        </section>
      )}

      <section className="stats-grid">
        <article className="stat-card featured"><span className="stat-label">COMMUNITY B30</span><strong>P3 <b>+</b> B27</strong><p>3 Phi plays · 27 best plays</p></article>
        <article className="stat-card"><span className="stat-label">RATING SLOTS</span><strong>30</strong><p>Average across 30 slots</p></article>
        <article className="stat-card"><span className="stat-label">CHART SOURCE</span><strong>SUONASI</strong><p>Community constants</p></article>
      </section>

      <section className="how">
        <div><span className="section-kicker">THE FORMULA</span><h2>How Community B30 works</h2><p>Không phải RKS chính thức của Phira. Bảng xếp hạng sử dụng hằng số độ khó do cộng đồng xây dựng.</p></div>
        <div className="formula"><div><small>TOP 3 PHI</small><b>P3</b></div><span>+</span><div><small>BEST 27</small><b>B27</b></div><span>=</span><div><small>AVERAGE</small><b>B30</b></div></div>
      </section>

      <footer><span>PHIRA B30 <i>·</i> COMMUNITY PROJECT</span><span>Made for the Phira community</span></footer>
    </main>
  );
}
