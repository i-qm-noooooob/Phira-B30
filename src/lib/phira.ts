export type PhiraUser = {
  id: number;
  name: string;
  avatar: string | null;
  bio?: string | null;
  exp?: number;
  rks?: number;
};

const PHIRA_API = "https://phira.moe";

export function parseUserId(input: string): number | null {
  const value = input.trim();
  const match = /(?:phira\.moe|phira\.5wyxi\.com)\/user\/(\d+)/i.exec(value);
  const raw = match?.[1] ?? value.replace(/^#/, "");
  if (!/^\d{1,10}$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 && id <= 2_147_483_647 ? id : null;
}

export async function fetchPhiraUser(id: number): Promise<PhiraUser | null> {
  const response = await fetch(`${PHIRA_API}/user/${id}`, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(12_000)
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Phira API returned HTTP ${response.status}`);
  const raw = await response.json() as Record<string, unknown>;
  return {
    id: Number(raw.id ?? id),
    name: String(raw.name ?? `Player #${id}`),
    avatar: typeof raw.avatar === "string" ? raw.avatar : null,
    bio: typeof raw.bio === "string" ? raw.bio : null,
    exp: Number(raw.exp ?? 0),
    rks: Number(raw.rks ?? 0)
  };
}
