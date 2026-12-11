function phiraAccPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  const percent = value <= 1.0001 ? value * 100 : value;
  return Math.max(0, Math.min(100, percent));
}

const API = (process.env.SUONASI_API_URL?.trim() || "https://suonasios-api.07210700.xyz").replace(/\/+$/, "");
const BOT_ID = process.env.SUONASI_BOT_ID?.trim() || "";
const BOT_SECRET = process.env.SUONASI_BOT_SECRET?.trim() || "";

type Token = { access_token: string; expires_at: string; renewal_token: string; renewal_expires_at: string };
type CatalogChart = { id: string; name?: string; difficulty?: number | null; badge?: string; cover_url?: string | null };
type ScoreRecord = { chart_id?: string; source?: string; source_record_id?: string; score?: number; accuracy?: number; revoked_at?: string | null };
type PhiraRecord = { id: number; chart: number; score: number; accuracy: number; full_combo?: boolean; fullCombo?: boolean };
type Catalog = { revision?: number; version?: string; total?: number; items?: CatalogChart[]; next_cursor?: string | null };

let tokenCache: { token: string; expires: number } | null = null;
let tokenFlight: Promise<string> | null = null;
let catalogCache: { charts: CatalogChart[]; revision: number; version: string; total: number; expiresAt: number } | null = null;
let catalogFlight: Promise<{ charts: CatalogChart[]; revision: number; version: string; total: number }> | null = null;

async function getToken(): Promise<string> {
  if (!BOT_ID || !BOT_SECRET) throw new Error("Suonasi chưa được cấu hình BOT_ID/BOT_SECRET.");
  if (tokenCache && tokenCache.expires - Date.now() > 120_000) return tokenCache.token;
  if (!tokenFlight) {
    tokenFlight = (async () => {
      const response = await fetch(`${API}/api/bot/v1/auth/tokens`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ bot_id: BOT_ID, bot_secret: BOT_SECRET }),
        cache: "no-store",
        signal: AbortSignal.timeout(15_000)
      });
      if (!response.ok) throw new Error(`Suonasi auth HTTP ${response.status}`);
      const grant = await response.json() as Token;
      const expires = Date.parse(grant.expires_at);
      if (!grant.access_token || !Number.isFinite(expires)) throw new Error("Suonasi trả token không hợp lệ.");
      tokenCache = { token: grant.access_token, expires };
      return grant.access_token;
    })().finally(() => { tokenFlight = null; });
  }
  return tokenFlight;
}

async function getJson<T>(path: string): Promise<T> {
  let token = await getToken();
  let response = await fetch(`${API}${path}`, {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(25_000)
  });
  if (response.status === 401) {
    tokenCache = null;
    token = await getToken();
    response = await fetch(`${API}${path}`, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      cache: "no-store",
      signal: AbortSignal.timeout(25_000)
    });
  }
  if (!response.ok) throw new Error(`Suonasi API HTTP ${response.status}`);
  return response.json() as Promise<T>;
}

export type CommunityResult = {
  revision: number;
  version: string;
  totalCharts: number;
  scannedCharts: number;
  communityRks: number;
  p3: Array<{ chartId: string; chartName: string; rating: number; accuracy: number; constant: number } | null>;
  b27: Array<{ chartId: string; chartName: string; rating: number; accuracy: number; constant: number }>;
  playsCount: number;
  offlineManualCount: number;
};

export async function fetchCommunityB30(playerId: number): Promise<CommunityResult> {
  let catalog: CatalogChart[];
  let revision: number;
  let version: string;
  let catalogTotal: number;
  if (catalogCache && catalogCache.expiresAt > Date.now()) {
    ({ charts: catalog, revision, version, total: catalogTotal } = catalogCache);
  } else {
    if (!catalogFlight) {
      catalogFlight = (async () => {
        const charts: CatalogChart[] = [];
        let cursor: string | null = null;
        let nextRevision = 0;
        let nextVersion = "";
        let nextTotal = 0;
        for (let page = 0; page < 40; page++) {
          const params = new URLSearchParams({ limit: "200" });
          if (cursor) params.set("cursor", cursor);
          const result = await getJson<Catalog>(`/api/bot/v1/charts?${params}`);
          nextRevision = Number(result.revision ?? nextRevision);
          nextVersion = String(result.version ?? nextVersion);
          nextTotal = Number(result.total ?? nextTotal);
          charts.push(...(result.items ?? []));
          cursor = result.next_cursor || null;
          if (!cursor) break;
        }
        if (cursor) throw new Error("Danh mục Suonasi vượt quá giới hạn phân trang.");
        const uniqueCharts = [...new Map(charts.filter((chart) => chart.id?.trim()).map((chart) => [chart.id, chart])).values()];
        if (!uniqueCharts.length) throw new Error("Suonasi chưa trả về danh mục chart.");
        return { charts: uniqueCharts, revision: nextRevision, version: nextVersion, total: nextTotal || uniqueCharts.length };
      })().finally(() => { catalogFlight = null; });
    }
    const loaded = await catalogFlight;
    catalogCache = { ...loaded, expiresAt: Date.now() + 15 * 60_000 };
    ({ charts: catalog, revision, version, total: catalogTotal } = loaded);
  }

  const history = await getJson<{ records?: ScoreRecord[] }>(`/api/bot/v1/rks/players/${playerId}/score-history/export`);
  const active = (history.records ?? []).filter((r) => !r.revoked_at);
  const ids = [...new Set(active.filter((r) => r.source === "phira").map((r) => Number(r.source_record_id)).filter((n) => Number.isSafeInteger(n) && n > 0))];
  const records: PhiraRecord[] = [];
  for (let i = 0; i < ids.length; i += 100) {
    const batch = ids.slice(i, i + 100);
    const response = await fetch(`https://phira.moe/record/multi-get?ids=${batch.join(",")}`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(20_000) });
    if (!response.ok) throw new Error(`Phira records API HTTP ${response.status}`);
    const found = await response.json() as PhiraRecord[];
    records.push(...found);
  }
  const recordsByChart = new Map<string, PhiraRecord>();
  for (const record of records) {
    const key = String(record.chart);
    const old = recordsByChart.get(key);
    const recordAcc = phiraAccPercent(record.accuracy);
    const oldAcc = old ? phiraAccPercent(old.accuracy) : -1;
    const recordFc = Boolean(record.fullCombo ?? record.full_combo);
    const oldFc = Boolean(old?.fullCombo ?? old?.full_combo);
    if (!old || recordAcc > oldAcc ||
      (recordAcc === oldAcc && record.score > old.score) ||
      (recordAcc === oldAcc && record.score === old.score && recordFc && !oldFc) ||
      (recordAcc === oldAcc && record.score === old.score && recordFc === oldFc && record.id > old.id)) {
      recordsByChart.set(key, record);
    }
  }
  const manualByChart = new Map<string, { score: number; accuracy: number }>();
  for (const r of active) {
    if (r.source !== "manual" || !r.chart_id) continue;
    const accuracy = phiraAccPercent(Number(r.accuracy ?? 0));
    const score = Math.max(0, Math.min(1_000_000, Math.round(Number(r.score ?? 0))));
    const old = manualByChart.get(r.chart_id);
    if (!old || accuracy > old.accuracy || (accuracy === old.accuracy && score > old.score)) manualByChart.set(r.chart_id, { score, accuracy });
  }

  const plays = catalog.flatMap((chart) => {
    const rawConstant = Number(chart.difficulty);
    if (!Number.isFinite(rawConstant) || rawConstant <= 0) return [];
    const constant = Math.round(rawConstant * 100) / 100;
    const isOnlineChart = /^[1-9]\d{0,9}$/.test(chart.id);
    const online = isOnlineChart ? recordsByChart.get(chart.id) : undefined;
    const manual = isOnlineChart ? undefined : manualByChart.get(chart.id);
    const score = online?.score ?? manual?.score;
    const accuracy = online ? phiraAccPercent(online.accuracy) : manual?.accuracy;
    if (score == null || accuracy == null) return [];
    const rating = accuracy >= 100 ? constant : accuracy < 70 ? 0 : ((accuracy - 55) / 45) ** 2 * constant;
    return [{ chartId: chart.id, chartName: chart.name || `Chart \${chart.id}`, constant, score, accuracy, rating, isPhi: accuracy >= 100 || score >= 1_000_000 }];
  }).sort((a, b) => b.rating - a.rating || b.accuracy - a.accuracy || b.score - a.score || a.chartId.localeCompare(b.chartId));

  const phi = plays.filter((p) => p.isPhi).slice(0, 3);
  const best = plays.slice(0, 27);
  const toSlot = (p: typeof plays[number]) => ({ chartId: p.chartId, chartName: p.chartName, rating: p.rating, accuracy: p.accuracy, constant: p.constant });
  const p3 = [phi[0] ? toSlot(phi[0]) : null, phi[1] ? toSlot(phi[1]) : null, phi[2] ? toSlot(phi[2]) : null];
  const b27 = best.map(toSlot);
  const communityRks = ([...p3.filter((p): p is NonNullable<typeof p> => p !== null), ...b27].reduce((sum, p) => sum + p.rating, 0)) / 30;
  return {
    revision, version, totalCharts: catalogTotal, scannedCharts: catalog.length,
    communityRks, p3, b27, playsCount: plays.length,
    offlineManualCount: plays.filter((p) => !/^[1-9]\d{0,9}$/.test(p.chartId) && manualByChart.has(p.chartId)).length
  };
}
