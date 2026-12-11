"use client";

import { FormEvent, useState } from "react";
import { parseUserId, type PhiraUser } from "@/lib/phira";

export default function Home() {
  const [query, setQuery] = useState("");
  const [player, setPlayer] = useState<PhiraUser | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setPlayer(null);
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
          <div className="player-card">
            <div className="avatar">{player.avatar ? <img src={player.avatar} alt="" /> : player.name.slice(0, 1).toUpperCase()}</div>
            <div className="player-info"><strong>{player.name}</strong><span>PHIRA ID · {player.id}</span></div>
            <div className="official-rks"><small>OFFICIAL RKS</small><b>{Number(player.rks ?? 0).toFixed(2)}</b></div>
            <a href={`https://phira.moe/user/${player.id}`} target="_blank" rel="noreferrer">PROFILE ↗</a>
          </div>
        )}
      </section>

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
