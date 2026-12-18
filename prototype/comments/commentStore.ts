// Shared store for the demo's comment mode.
//
// Production: Supabase (Postgres + PostgREST), talked to with plain fetch so no SDK is bundled.
// Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (Vercel env or prototype/.env.local); the table is
// created by docs/comments-supabase.sql.
// Without those variables the store falls back to localStorage, so the feature still works on a laptop
// but comments are then visible only in that browser (the toolbar shows a warning).

export const ROLES = ['PO', 'Designer', 'BA', 'QA', 'BD', 'Customer'] as const;
export type CommentRole = (typeof ROLES)[number];

export interface CommentRow {
  id: string;
  /** pathname + hash of the page the pin lives on */
  page: string;
  /** CSS selector of the element the pin is attached to */
  selector: string;
  /** first characters of the element's text, kept to tell the element apart */
  elText: string;
  /** pin position inside the element, 0..1 */
  relX: number;
  relY: number;
  author: string;
  role: CommentRole;
  body: string;
  resolved: boolean;
  createdAt: string;
}

export interface NewComment extends Omit<CommentRow, 'resolved' | 'createdAt'> {
  /** JPEG data URL of the element and its surroundings ('' when capture failed) */
  image: string;
}

const env = ((import.meta as any).env ?? {}) as Record<string, string | undefined>;
const SB_URL = (env.VITE_SUPABASE_URL ?? '').replace(/\/+$/, '');
const SB_KEY = env.VITE_SUPABASE_ANON_KEY ?? '';

export const commentBackend: 'supabase' | 'local' = SB_URL && SB_KEY ? 'supabase' : 'local';

// ---------- Supabase ----------

const TABLE = `${SB_URL}/rest/v1/comments`;
const headers = (extra: Record<string, string> = {}) => ({
  apikey: SB_KEY,
  Authorization: `Bearer ${SB_KEY}`,
  'Content-Type': 'application/json',
  ...extra,
});

async function sb<T>(url: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(url, { ...init, headers: headers(init.headers as Record<string, string>) });
  if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

const LIST_COLUMNS = 'id,page,selector,el_text,rel_x,rel_y,author,role,body,resolved,created_at';

const fromDb = (r: any): CommentRow => ({
  id: r.id,
  page: r.page,
  selector: r.selector,
  elText: r.el_text ?? '',
  relX: r.rel_x,
  relY: r.rel_y,
  author: r.author,
  role: r.role,
  body: r.body,
  resolved: !!r.resolved,
  createdAt: r.created_at,
});

// ---------- localStorage fallback ----------

const LS_KEY = 'bizx-comments-local';
const lsRead = (): (CommentRow & { image?: string })[] => {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); } catch { return []; }
};
const lsWrite = (rows: (CommentRow & { image?: string })[]) => {
  try { localStorage.setItem(LS_KEY, JSON.stringify(rows)); } catch { /* quota: ignore */ }
};

// ---------- public API ----------

export async function listComments(page: string): Promise<CommentRow[]> {
  if (commentBackend === 'local') {
    return lsRead().filter(r => r.page === page).map(({ image: _i, ...r }) => r);
  }
  const rows = await sb<any[]>(`${TABLE}?select=${LIST_COLUMNS}&page=eq.${encodeURIComponent(page)}&order=created_at.asc`);
  return rows.map(fromDb);
}

/** every comment on every page (no pictures) — used for the "new comment" notification */
export async function listAllComments(): Promise<CommentRow[]> {
  if (commentBackend === 'local') {
    return lsRead().map(({ image: _i, ...r }) => r);
  }
  const rows = await sb<any[]>(`${TABLE}?select=${LIST_COLUMNS}&order=created_at.asc&limit=500`);
  return rows.map(fromDb);
}

export async function getCommentImage(id: string): Promise<string> {
  if (commentBackend === 'local') return lsRead().find(r => r.id === id)?.image ?? '';
  const rows = await sb<{ image: string | null }[]>(`${TABLE}?select=image&id=eq.${encodeURIComponent(id)}`);
  return rows[0]?.image ?? '';
}

export async function createComment(c: NewComment): Promise<void> {
  if (commentBackend === 'local') {
    lsWrite([...lsRead(), { ...c, resolved: false, createdAt: new Date().toISOString() }]);
    return;
  }
  await sb(TABLE, {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({
      id: c.id,
      page: c.page,
      selector: c.selector,
      el_text: c.elText,
      rel_x: c.relX,
      rel_y: c.relY,
      author: c.author,
      role: c.role,
      body: c.body,
      image: c.image,
    }),
  });
}

export async function setCommentResolved(id: string, resolved: boolean): Promise<void> {
  if (commentBackend === 'local') {
    lsWrite(lsRead().map(r => (r.id === id ? { ...r, resolved } : r)));
    return;
  }
  await sb(`${TABLE}?id=eq.${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify({ resolved }),
  });
}

export async function deleteComment(id: string): Promise<void> {
  if (commentBackend === 'local') {
    lsWrite(lsRead().filter(r => r.id !== id));
    return;
  }
  await sb(`${TABLE}?id=eq.${encodeURIComponent(id)}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
}
