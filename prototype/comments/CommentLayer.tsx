import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Bell, Check, Eye, EyeOff, GripVertical, List, MessageSquare, MousePointerClick, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import {
  CommentRole, CommentRow, ROLES, commentBackend,
  createComment, deleteComment, getCommentImage, listAllComments, listComments, setCommentResolved,
} from './commentStore';
import { UI_ATTR, anchorPoint, buildSelector, elementText, isBodyPanelSelector, isCommentUi, packSelector, resolvePin, unpackSelector } from './domAnchor';
import { Step, findStep, playStep, startTrail, trailFor } from './openTrail';
import { captureAround } from './capture';
import { currentPage, getPanelPlaces, goToView, parsePage } from './viewBridge';
import { PinListPanel } from './PinListPanel';

// Comment mode for the shared demo link: anyone can switch it on, pin a comment on any element
// (with a picture of that element and its surroundings), resolve or delete pins, or hide them all.
// Comments live in a shared store (see commentStore.ts) so every visitor of the link sees the same pins.

const Z = 2147483000;
const POPOVER_W = 340;
const BOTTOM_RESERVE = 84; // room for the toolbar
const POLL_MS = 10000;
const MODE_KEY = 'bizx-comment-mode';
const AUTHOR_KEY = 'bizx-comment-author';
const BAR_KEY = 'bizx-comment-toolbar';
const SEEN_KEY = 'bizx-comment-seen'; // ids of comments the visitor has already looked at (for the "new comment" notice)
const TOAST_MS = 9000;
const GOTO_KEY = 'bizx-comment-goto'; // pin to open after a full page load
const STANDALONE = ['/docs', '/design-process'];

const pause = (ms: number) => new Promise<void>(done => window.setTimeout(done, ms));
/** check again and again until `get` returns something or time is up */
async function waitFor<T>(get: () => T, ms: number): Promise<T> {
  const end = performance.now() + ms;
  let value = get();
  while (!value && performance.now() < end) { await pause(100); value = get(); }
  return value;
}

interface Draft {
  el: Element;
  selector: string;
  elText: string;
  relX: number;
  relY: number;
  /** undefined while the picture is being taken, '' when it failed */
  image: string | undefined;
}

const formatTime = (iso: string) => {
  try { return new Date(iso).toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return iso; }
};

const inputCls = 'w-full text-[13px] border border-slate-300 rounded-md px-2.5 py-1.5 outline-none focus:border-[#1f5df9] focus:ring-2 focus:ring-blue-100 bg-white text-slate-800';

// Orange comment-pin: a round bubble whose tail (bottom-left corner) is the point that touches the element.
const PIN = 32;
const PinIcon: React.FC<{ label?: React.ReactNode; resolved?: boolean; active?: boolean; draft?: boolean }> = ({ label, resolved, active, draft }) => {
  const id = resolved ? 'cmg' : 'cmo';
  return (
    <span
      className="relative block"
      style={{
        width: PIN, height: PIN,
        transform: active ? 'scale(1.12)' : undefined, transformOrigin: '2px 30px',
        filter: resolved ? 'drop-shadow(0 3px 4px rgba(71,85,105,.35))' : `drop-shadow(0 ${active ? 5 : 3}px ${active ? 8 : 5}px rgba(249,115,22,${active ? .55 : .42}))`,
        transition: 'transform .12s',
      }}
    >
      <svg width={PIN} height={PIN} viewBox="0 0 32 32" aria-hidden="true" style={{ display: 'block' }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            {resolved
              ? (<><stop offset="0" stopColor="#a8b3c4" /><stop offset="1" stopColor="#7d8aa0" /></>)
              : (<><stop offset="0" stopColor="#ffb25e" /><stop offset="1" stopColor="#f97316" /></>)}
          </linearGradient>
        </defs>
        <path d="M2 30 L2 15 A14 14 0 1 1 16 29 Z" fill={`url(#${id})`} stroke="#fff" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <span className="absolute flex items-center justify-center text-white font-black" style={{ left: 2, top: 1, width: 28, height: 28, fontSize: 13, lineHeight: 1 }}>
        {draft ? <Plus size={15} strokeWidth={3.5} /> : resolved ? <Check size={15} strokeWidth={3.5} /> : label}
      </span>
    </span>
  );
};

export const CommentLayer: React.FC = () => {
  const [modeOn, setModeOn] = useState<boolean>(() => sessionStorage.getItem(MODE_KEY) === '1');
  const [picking, setPicking] = useState(false);
  const [hidePins, setHidePins] = useState(false);
  const [showResolved, setShowResolved] = useState(false);
  const [page, setPage] = useState(currentPage);
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [openId, setOpenId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [images, setImages] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [all, setAll] = useState<CommentRow[]>([]); // every pin on every screen, for the pin list
  const [listOpen, setListOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const keepOpen = useRef<string | null>(null); // pin that stays open across the screen change of a jump
  const jumpRun = useRef(0); // a newer jump cancels the one still running
  const [guest, setGuest] = useState<CommentRow | null>(null); // old pin shown on the screen where it was found
  const [lostId, setLostId] = useState<string | null>(null); // opened pin whose spot no longer exists
  const lostRef = useRef<string | null>(null);
  lostRef.current = lostId;
  useEffect(() => startTrail(), []);

  const saved = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(AUTHOR_KEY) || '{}'); } catch { return {}; }
  }, []);
  const [name, setName] = useState<string>(saved.name ?? '');
  const [role, setRole] = useState<CommentRole | ''>(saved.role ?? '');
  const [text, setText] = useState('');

  // ---- notice for new comments from other people ----
  // Every POLL_MS (also while comment mode is off) the full comment list is fetched; a comment by someone else that
  // the visitor has not looked at yet counts as "new": a red count on the toolbar plus a toast with a "ดู" button.
  // A comment counts as looked at once its pin is opened, or when comment mode is switched on. The very first load
  // only records what already exists, so nobody gets a flood of old comments.
  const seenIds = useRef<Set<string>>(new Set());
  const baselined = useRef(false);
  const notified = useRef<Set<string>>(new Set());
  const nameRef = useRef(name);
  nameRef.current = name;
  const [unread, setUnread] = useState<CommentRow[]>([]);
  const [toast, setToast] = useState<CommentRow[] | null>(null);
  const persistSeen = () => {
    try { localStorage.setItem(SEEN_KEY, JSON.stringify(Array.from(seenIds.current).slice(-1000))); } catch { /* ignore */ }
  };
  const markSeen = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    ids.forEach(id => seenIds.current.add(id));
    persistSeen();
    setUnread(u => u.filter(c => !ids.includes(c.id)));
    setToast(t => { const rest = t ? t.filter(c => !ids.includes(c.id)) : null; return rest && rest.length ? rest : null; });
  }, []);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SEEN_KEY);
      if (raw) { seenIds.current = new Set(JSON.parse(raw)); baselined.current = true; }
    } catch { /* first visit */ }
    let alive = true;
    const check = async () => {
      if (document.hidden) return;
      try {
        const rows = await listAllComments();
        if (!alive) return;
        setAll(rows.filter(r => !pendingDeleted.current.has(r.id)));
        if (!baselined.current) {
          rows.forEach(r => seenIds.current.add(r.id));
          baselined.current = true;
          persistSeen();
          return;
        }
        const me = nameRef.current.trim();
        const fresh = rows.filter(r => !seenIds.current.has(r.id) && !(me && r.author.trim() === me));
        setUnread(fresh);
        const toNotify = fresh.filter(r => !notified.current.has(r.id));
        if (toNotify.length) {
          toNotify.forEach(r => notified.current.add(r.id));
          setToast(t => [...(t ?? []), ...toNotify]);
        }
      } catch { /* the page-level refresh shows load errors */ }
    };
    check();
    const t = window.setInterval(check, POLL_MS);
    return () => { alive = false; window.clearInterval(t); };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [toast]);

  const pendingCreated = useRef(new Map<string, CommentRow>());
  const pendingDeleted = useRef(new Set<string>());
  const pinEls = useRef(new Map<string, HTMLElement>());
  const elCache = useRef(new Map<string, Element>());
  const lastTry = useRef(new Map<string, number>());
  const popRef = useRef<HTMLDivElement>(null);
  const draftPinRef = useRef<HTMLDivElement>(null);
  const hoverBox = useRef<HTMLDivElement>(null);
  const lastPopPos = useRef({ x: 0, y: 0 });
  // how far the user dragged the popover away from its default spot (kept relative to the pin, so it follows scrolling)
  const popOffset = useRef({ dx: 0, dy: 0 });
  const dragging = useRef<{ sx: number; sy: number; dx: number; dy: number } | null>(null);

  // ---- mode on / off ----
  const toggleMode = (on: boolean) => {
    setModeOn(on);
    if (on) markSeen(unread.map(c => c.id));
    sessionStorage.setItem(MODE_KEY, on ? '1' : '0');
    if (!on) { setPicking(false); setDraft(null); setOpenId(null); setError(''); setListOpen(false); setNotice(''); }
  };

  // ---- current screen (URL plus what the app publishes through viewBridge) ----
  useEffect(() => {
    const t = window.setInterval(() => setPage(p => (currentPage() === p ? p : currentPage())), 400);
    return () => window.clearInterval(t);
  }, []);
  useEffect(() => {
    setOpenId(o => (o && o === keepOpen.current ? o : null));
    setGuest(g => (g && g.id === keepOpen.current ? g : null));
    setDraft(null); setPicking(false); setComments([]);
    elCache.current.clear(); lastTry.current.clear();
  }, [page]);

  const hasDraft = !!draft;
  useEffect(() => { popOffset.current = { dx: 0, dy: 0 }; }, [openId, hasDraft]);

  // ---- floating toolbar: draggable, remembered, kept on screen ----
  const [barPos, setBarPos] = useState<{ right: number; bottom: number }>(() => {
    try {
      const p = JSON.parse(localStorage.getItem(BAR_KEY) || '');
      if (typeof p.right === 'number' && typeof p.bottom === 'number') return p;
    } catch { /* default */ }
    return { right: 16, bottom: 16 };
  });
  const [tip, setTip] = useState<'above' | 'below' | null>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const clampBar = useCallback((p: { right: number; bottom: number }) => {
    const w = barRef.current?.offsetWidth ?? 60;
    const h = barRef.current?.offsetHeight ?? 50;
    return {
      right: Math.min(Math.max(8, p.right), Math.max(8, window.innerWidth - w - 8)),
      bottom: Math.min(Math.max(8, p.bottom), Math.max(8, window.innerHeight - h - 8)),
    };
  }, []);
  useEffect(() => {
    const fit = () => setBarPos(p => { const c = clampBar(p); return c.right === p.right && c.bottom === p.bottom ? p : c; });
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [modeOn, error, clampBar]);
  useEffect(() => { localStorage.setItem(BAR_KEY, JSON.stringify(barPos)); }, [barPos]);

  /** drag the toolbar from anywhere on it except its buttons; only the switch turns the mode on or off */
  const startBarDrag = (e: React.PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest('button')) return;
    e.preventDefault();
    setTip(null);
    const start = { x: e.clientX, y: e.clientY, right: barPos.right, bottom: barPos.bottom };
    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - start.x; const dy = ev.clientY - start.y;
      setBarPos(clampBar({ right: start.right - dx, bottom: start.bottom - dy }));
    };
    const up = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  // drag the popover by its header
  const startDrag = (e: React.PointerEvent) => {
    if ((e.target as Element).closest('button')) return;
    e.preventDefault();
    dragging.current = { sx: e.clientX, sy: e.clientY, dx: popOffset.current.dx, dy: popOffset.current.dy };
    const move = (ev: PointerEvent) => {
      const d = dragging.current;
      if (d) popOffset.current = { dx: d.dx + ev.clientX - d.sx, dy: d.dy + ev.clientY - d.sy };
    };
    const up = () => {
      dragging.current = null;
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };

  // ---- load + poll comments ----
  const refresh = useCallback(async () => {
    try {
      const rows = await listComments(page);
      const merged = rows.filter(r => !pendingDeleted.current.has(r.id));
      pendingCreated.current.forEach((r, id) => { if (r.page === page && !merged.some(m => m.id === id)) merged.push(r); });
      setComments(merged);
      setError(e => (e.startsWith('โหลด') ? '' : e));
    } catch (err) {
      console.warn('[comments] load failed', err);
      setError('โหลดคอมเมนต์ไม่สำเร็จ');
    }
  }, [page]);

  useEffect(() => {
    if (!modeOn) return;
    refresh();
    const t = window.setInterval(() => { if (!document.hidden) refresh(); }, POLL_MS);
    return () => window.clearInterval(t);
  }, [modeOn, refresh]);

  // ---- picture of the opened pin (loaded on demand: the list query leaves images out) ----
  useEffect(() => {
    if (!openId || images[openId] !== undefined) return;
    let alive = true;
    getCommentImage(openId).then(img => { if (alive) setImages(m => ({ ...m, [openId]: img })); })
      .catch(() => { if (alive) setImages(m => ({ ...m, [openId]: '' })); });
    return () => { alive = false; };
  }, [openId, images]);

  // ---- pick mode: highlight the element under the cursor, a click selects it ----
  useEffect(() => {
    if (!picking) return;
    document.documentElement.classList.add('cm-picking');
    let hover: Element | null = null;
    const hideBox = () => { if (hoverBox.current) hoverBox.current.style.display = 'none'; };
    const onMove = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t || isCommentUi(t)) { hover = null; hideBox(); return; }
      hover = t;
      const r = t.getBoundingClientRect();
      const b = hoverBox.current;
      if (b) {
        b.style.display = 'block';
        b.style.left = `${r.left}px`; b.style.top = `${r.top}px`;
        b.style.width = `${r.width}px`; b.style.height = `${r.height}px`;
      }
    };
    const swallow = (e: Event) => {
      if (isCommentUi(e.target as Element)) return;
      e.preventDefault(); e.stopPropagation(); (e as any).stopImmediatePropagation?.();
    };
    const onClick = (e: MouseEvent) => {
      const t = e.target as Element | null;
      if (!t || isCommentUi(t)) return;
      swallow(e);
      const r = t.getBoundingClientRect();
      const relX = r.width ? Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) : 0.5;
      const relY = r.height ? Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) : 0.5;
      const d: Draft = { el: t, selector: packSelector(buildSelector(t), trailFor(t)), elText: elementText(t), relX, relY, image: undefined };
      setDraft(d); setOpenId(null); setPicking(false); setText('');
      captureAround(t).then(img => setDraft(cur => (cur && cur.el === t ? { ...cur, image: img } : cur)));
    };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPicking(false); };
    const down = ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart'];
    document.addEventListener('mousemove', onMove, true);
    document.addEventListener('click', onClick, true);
    down.forEach(n => document.addEventListener(n, swallow, true));
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.documentElement.classList.remove('cm-picking');
      document.removeEventListener('mousemove', onMove, true);
      document.removeEventListener('click', onClick, true);
      down.forEach(n => document.removeEventListener(n, swallow, true));
      document.removeEventListener('keydown', onKey, true);
      hideBox();
    };
  }, [picking]);

  // a press anywhere outside the comment layer closes the open comment box; a half-written new comment is kept
  // (an accidental click should not throw the text away) unless it is still empty
  useEffect(() => {
    if (!modeOn || (!openId && !hasDraft)) return;
    const onDown = (e: PointerEvent) => {
      if (isCommentUi(e.target as Element)) return;
      setOpenId(null);
      setConfirmDeleteId(null);
      if (!text.trim()) setDraft(null);
    };
    document.addEventListener('pointerdown', onDown, true);
    return () => document.removeEventListener('pointerdown', onDown, true);
  }, [modeOn, openId, hasDraft, text]);

  useEffect(() => {
    if (!modeOn) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !picking) { setOpenId(null); setDraft(null); } };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [modeOn, picking]);

  // ---- keep pins and popovers glued to their elements (scroll, resize, drawers opening...) ----
  const shown = useMemo(
    () => (guest && !comments.some(c => c.id === guest.id) ? [...comments, guest] : comments),
    [comments, guest],
  );
  const visibleComments = useMemo(
    () => (hidePins ? [] : shown.filter(c => showResolved || !c.resolved || c.id === openId)),
    [shown, hidePins, showResolved, openId],
  );
  const numberOf = useMemo(() => new Map(shown.map((c, i) => [c.id, i + 1])), [shown]);

  const frame = useRef<{ list: CommentRow[]; openId: string | null; draft: Draft | null }>({ list: [], openId: null, draft: null });
  frame.current = { list: visibleComments, openId, draft };

  useEffect(() => {
    if (!modeOn) return;
    let raf = 0;
    const placePopover = (pop: HTMLElement | null, x: number, y: number) => {
      if (!pop) return;
      const h = pop.offsetHeight || 200;
      const { dx, dy } = popOffset.current;
      const baseLeft = x + 22 + POPOVER_W > window.innerWidth - 8 ? x - 22 - POPOVER_W : x + 22;
      const baseTop = y - 40;
      // default spot keeps clear of the toolbar; a dragged spot only has to stay on screen
      const bottomLimit = window.innerHeight - h - (dx === 0 && dy === 0 ? BOTTOM_RESERVE : 8);
      const left = Math.min(Math.max(8, baseLeft + dx), Math.max(8, window.innerWidth - POPOVER_W - 8));
      const top = Math.min(Math.max(8, baseTop + dy), Math.max(8, bottomLimit));
      pop.style.left = `${left}px`;
      pop.style.top = `${top}px`;
    };
    const tick = () => {
      const { list, openId: oid, draft: dr } = frame.current;
      const now = performance.now();
      for (const c of list) {
        const pin = pinEls.current.get(c.id);
        let el = elCache.current.get(c.id);
        if (!el || !el.isConnected) {
          el = undefined;
          if (now - (lastTry.current.get(c.id) ?? 0) > 400) {
            lastTry.current.set(c.id, now);
            const found = resolvePin(c.selector, c.elText);
            if (found) { elCache.current.set(c.id, found); el = found; }
          }
        }
        let vis = false; let px = 0; let py = 0;
        if (el) {
          const p = anchorPoint(el, c.relX, c.relY);
          vis = p.visible; px = p.x; py = p.y;
        }
        if (pin) {
          pin.style.display = vis ? 'flex' : 'none';
          if (vis) pin.style.transform = `translate(${px}px, ${py}px)`;
        }
        if (c.id === oid) {
          if (vis) { lastPopPos.current = { x: px, y: py }; }
          const pop = popRef.current;
          if (pop) {
            const lost = !el && lostRef.current === c.id;
            pop.style.display = vis || lost ? 'block' : 'none';
            if (vis) placePopover(pop, px, py);
            else if (lost) {
              pop.style.left = `${Math.max(8, (window.innerWidth - POPOVER_W) / 2)}px`;
              pop.style.top = `${Math.max(8, (window.innerHeight - BOTTOM_RESERVE - pop.offsetHeight) / 2)}px`;
            }
          }
        }
      }
      if (dr) {
        if (dr.el.isConnected) {
          const p = anchorPoint(dr.el, dr.relX, dr.relY);
          if (draftPinRef.current) {
            draftPinRef.current.style.display = p.visible ? 'flex' : 'none';
            if (p.visible) draftPinRef.current.style.transform = `translate(${p.x}px, ${p.y}px)`;
          }
          if (p.visible) lastPopPos.current = { x: p.x, y: p.y };
        }
        placePopover(popRef.current, lastPopPos.current.x, lastPopPos.current.y);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [modeOn]);

  // ---- actions ----
  const closeDraft = () => { setDraft(null); setText(''); };

  const canPost = !!draft && draft.image !== undefined && name.trim() && role && text.trim();
  const post = async () => {
    if (!draft || !canPost || !role) return;
    const id = crypto.randomUUID();
    const row: CommentRow = {
      id, page, selector: draft.selector, elText: draft.elText, relX: draft.relX, relY: draft.relY,
      author: name.trim(), role, body: text.trim(), resolved: false, createdAt: new Date().toISOString(),
    };
    localStorage.setItem(AUTHOR_KEY, JSON.stringify({ name: name.trim(), role }));
    elCache.current.set(id, draft.el);
    pendingCreated.current.set(id, row);
    setComments(c => [...c, row]);
    setAll(c => [...c, row]);
    setImages(m => ({ ...m, [id]: draft.image ?? '' }));
    const image = draft.image ?? '';
    closeDraft();
    setOpenId(id);
    try {
      await createComment({ ...row, image });
    } catch (err) {
      console.warn('[comments] save failed', err);
      setComments(c => c.filter(x => x.id !== id));
      setAll(c => c.filter(x => x.id !== id));
      setOpenId(o => (o === id ? null : o));
      setError('บันทึกคอมเมนต์ไม่สำเร็จ ลองใหม่อีกครั้ง');
    } finally {
      pendingCreated.current.delete(id);
    }
  };

  const toggleResolved = async (c: CommentRow) => {
    const next = !c.resolved;
    const apply = (resolved: boolean) => (list: CommentRow[]) => list.map(x => (x.id === c.id ? { ...x, resolved } : x));
    setComments(apply(next)); setAll(apply(next)); setGuest(g => (g && g.id === c.id ? { ...g, resolved: next } : g));
    try { await setCommentResolved(c.id, next); } catch {
      setComments(apply(c.resolved)); setAll(apply(c.resolved)); setGuest(g => (g && g.id === c.id ? { ...g, resolved: c.resolved } : g));
      setError('อัปเดตสถานะไม่สำเร็จ');
    }
  };

  const remove = async (c: CommentRow) => {
    if (confirmDeleteId !== c.id) { setConfirmDeleteId(c.id); return; }
    setConfirmDeleteId(null);
    pendingDeleted.current.add(c.id);
    setComments(list => list.filter(x => x.id !== c.id));
    setAll(list => list.filter(x => x.id !== c.id));
    setGuest(null);
    setOpenId(null);
    try { await deleteComment(c.id); } catch {
      setComments(list => [...list, c].sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
      setError('ลบคอมเมนต์ไม่สำเร็จ');
    } finally { pendingDeleted.current.delete(c.id); }
  };

  // ---- jump to a pin: go to its screen, reopen its drawer / modal, scroll to its element, open it ----
  const jump = useCallback(async (c: CommentRow) => {
    const run = ++jumpRun.current;
    const stale = () => run !== jumpRun.current;
    const target = parsePage(c.page);
    const { steps } = unpackSelector<Step>(c.selector);
    const find = () => resolvePin(c.selector, c.elText);
    keepOpen.current = c.id;
    if (window.location.hash !== target.hash && STANDALONE.includes(target.path)) window.location.hash = target.hash;
    await goToView(target.parts);
    await waitFor(() => currentPage() === c.page, 1500);
    let el = await waitFor(find, steps.length ? 500 : 1500);

    // hidden in a drawer / modal / panel: play back the clicks that opened it
    if (!el && steps.length) {
      for (const step of steps) {
        if (stale() || find()) break;
        const at = await waitFor(() => findStep(step), 1500);
        if (!at) break;
        playStep(at, step);
        await pause(200);
      }
      el = await waitFor(find, 1500);
    }

    // older pin from a drawer, saved without the way to it: try the drawers one by one
    if (!el && !steps.length && !target.parts.drawer && isBodyPanelSelector(c.selector)) {
      setNotice('กำลังค้นหาจุดที่ปักหมุด...');
      await goToView({ view: 'DATA_COMPARISON_RULE' });
      await pause(150);
      for (const place of getPanelPlaces()) {
        if (stale()) return;
        await goToView(place);
        el = await waitFor(find, 100);
        if (el) break;
      }
      if (!el) await goToView(target.parts);
    }

    if (stale()) return;
    setNotice('');
    setPage(currentPage());
    if (currentPage() !== c.page) setGuest(c);
    if (el) {
      el.scrollIntoView({ block: 'center', inline: 'nearest' });
      elCache.current.set(c.id, el);
    } else {
      setLostId(c.id); // the page has changed since: show the comment on its own so it can still be closed off
    }
    setOpenId(c.id);
    // the pin may only survive the screen change of this jump, not later ones
    window.setTimeout(() => { if (!stale()) keepOpen.current = null; }, 600);
  }, []);

  /** used by the pin list and the "new comment" toast */
  const goTo = (c: CommentRow) => {
    markSeen([c.id]);
    setToast(null); setListOpen(false); setNotice(''); setHidePins(false); setDraft(null); setPicking(false); setOpenId(null); setGuest(null); setLostId(null);
    toggleMode(true);
    const target = parsePage(c.page);
    const herePath = window.location.pathname.replace(/\/+$/, '') || '/';
    // /docs and /design-process are separate pages: moving to or from them needs a page load
    if (target.path !== herePath && (STANDALONE.includes(target.path) || STANDALONE.includes(herePath))) {
      sessionStorage.setItem(GOTO_KEY, JSON.stringify(c));
      window.location.assign(target.path + target.hash);
      return;
    }
    jump(c);
  };

  useEffect(() => {
    const raw = sessionStorage.getItem(GOTO_KEY);
    if (!raw) return;
    sessionStorage.removeItem(GOTO_KEY);
    try { jump(JSON.parse(raw)); } catch { /* ignore */ }
  }, [jump]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(''), TOAST_MS);
    return () => window.clearTimeout(t);
  }, [notice]);

  // the pin list closes on Escape or a press outside the comment layer, and reloads when opened
  useEffect(() => {
    if (!listOpen) return;
    listAllComments().then(rows => setAll(rows.filter(r => !pendingDeleted.current.has(r.id))))
      .catch(() => setError('โหลดคอมเมนต์ไม่สำเร็จ'));
    const onDown = (e: PointerEvent) => { if (!isCommentUi(e.target as Element)) setListOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setListOpen(false); };
    document.addEventListener('pointerdown', onDown, true);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown, true);
      document.removeEventListener('keydown', onKey);
    };
  }, [listOpen]);

  // the list opens towards the side of the toolbar that has more room; its height is fixed so the tabs and
  // buttons do not move under the pointer when a pin leaves the list
  const barHeight = barRef.current?.offsetHeight ?? 50;
  const roomAbove = window.innerHeight - barPos.bottom - barHeight - 16;
  const roomBelow = barPos.bottom - 16;
  const listStyle: React.CSSProperties = roomAbove >= roomBelow
    ? { bottom: '100%', marginBottom: 8, height: Math.min(520, roomAbove) }
    : { top: '100%', marginTop: 8, height: Math.min(520, roomBelow) };

  const open = shown.filter(c => !c.resolved).length;
  const opened = openId ? shown.find(c => c.id === openId) ?? null : null;
  useEffect(() => { if (openId) markSeen([openId]); }, [openId, markSeen]);

  // ---- render ----
  const toolbarBtn = 'inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-bold border transition-colors whitespace-nowrap';

  const layer = (
    <div data-cm-ui="" style={{ position: 'fixed', inset: 0, zIndex: Z, pointerEvents: 'none', fontFamily: 'inherit' }}>
      <style>{`
        html.cm-picking, html.cm-picking * { cursor: crosshair !important; }
        html.cm-picking [data-cm-ui], html.cm-picking [data-cm-ui] * { cursor: auto !important; }
        html.cm-picking [data-cm-ui] button, html.cm-picking [data-cm-ui] button * { cursor: pointer !important; }
      `}</style>

      {modeOn && picking && (
        <div
          ref={hoverBox}
          data-cm-ui=""
          style={{ position: 'fixed', display: 'none', pointerEvents: 'none', border: '2px solid #1f5df9', background: 'rgba(31,93,249,0.10)', borderRadius: 2, zIndex: Z }}
        />
      )}

      {modeOn && picking && (
        <div data-cm-ui="" className="fixed left-1/2 -translate-x-1/2 top-4 bg-slate-900 text-white text-xs font-bold px-4 py-2 rounded-full shadow-lg pointer-events-none flex items-center gap-2">
          <MousePointerClick size={14} /> คลิกที่ส่วนของหน้าที่ต้องการคอมเมนต์ · กด Esc เพื่อยกเลิก
        </div>
      )}

      {/* pins */}
      {modeOn && visibleComments.map(c => (
        <div
          key={c.id}
          ref={el => { if (el) pinEls.current.set(c.id, el); else pinEls.current.delete(c.id); }}
          data-cm-ui=""
          style={{ position: 'fixed', left: 0, top: 0, display: 'none', pointerEvents: 'auto', marginTop: -30, marginLeft: -2 }}
        >
          <button
            type="button"
            onClick={() => { setOpenId(o => (o === c.id ? null : c.id)); setDraft(null); setConfirmDeleteId(null); }}
            title={`${c.author} (${c.role})`}
            aria-label={`คอมเมนต์ ${numberOf.get(c.id)} โดย ${c.author}`}
            className="block p-0 border-0 bg-transparent"
            style={{ width: PIN, height: PIN, borderRadius: 0, cursor: 'pointer' }}
          >
            <PinIcon label={numberOf.get(c.id)} resolved={c.resolved} active={openId === c.id} />
          </button>
        </div>
      ))}

      {/* draft pin */}
      {modeOn && draft && (
        <div
          ref={draftPinRef}
          data-cm-ui=""
          style={{ position: 'fixed', left: 0, top: 0, display: 'none', pointerEvents: 'none', marginTop: -30, marginLeft: -2 }}
        >
          <PinIcon draft active />
        </div>
      )}

      {/* popover: new comment */}
      {modeOn && draft && (
        <div
          ref={popRef}
          data-cm-ui=""
          className="bg-white rounded-xl border border-slate-200 shadow-2xl p-4 flex flex-col gap-3 text-slate-800"
          style={{ position: 'fixed', width: POPOVER_W, pointerEvents: 'auto', maxHeight: 'calc(100vh - 96px)', overflowY: 'auto' }}
        >
          <div className="flex items-center justify-between select-none touch-none" style={{ cursor: 'grab' }} onPointerDown={startDrag} title="ลากเพื่อย้ายกล่อง">
            <span className="text-sm font-black">คอมเมนต์ใหม่</span>
            <button type="button" onClick={closeDraft} className="text-slate-400 hover:text-slate-700" aria-label="ปิด"><X size={16} /></button>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 overflow-hidden min-h-[64px] flex items-center justify-center">
            {draft.image === undefined ? (
              <span className="text-xs font-medium text-slate-400 py-6">กำลังแคปภาพของส่วนนี้...</span>
            ) : draft.image ? (
              <img src={draft.image} alt="ภาพที่แคปของส่วนที่คอมเมนต์" className="block w-full max-h-[190px] object-contain" />
            ) : (
              <span className="text-xs font-medium text-slate-400 py-6 px-3 text-center">แคปภาพไม่สำเร็จ คอมเมนต์นี้จะบันทึกโดยไม่มีรูป</span>
            )}
          </div>
          <div className="flex gap-2">
            <input className={inputCls} placeholder="ชื่อของคุณ" value={name} onChange={e => setName(e.target.value)} maxLength={60} />
            <select className={`${inputCls} w-[130px] shrink-0`} value={role} onChange={e => setRole(e.target.value as CommentRole)}>
              <option value="" disabled>Role</option>
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
          <textarea
            className={`${inputCls} resize-none`}
            rows={4}
            placeholder="เขียนคอมเมนต์..."
            value={text}
            maxLength={2000}
            autoFocus
            onChange={e => setText(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) post(); }}
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={closeDraft} className={`${toolbarBtn} bg-white border-slate-300 text-slate-600 hover:bg-slate-50`}>ยกเลิก</button>
            <button
              type="button"
              disabled={!canPost}
              onClick={post}
              className={`${toolbarBtn} ${canPost ? 'bg-[#1f5df9] border-[#1f5df9] text-white hover:bg-[#064bf9]' : 'bg-slate-100 border-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              ส่งคอมเมนต์
            </button>
          </div>
        </div>
      )}

      {/* popover: existing comment */}
      {modeOn && !draft && opened && !hidePins && (
        <div
          ref={popRef}
          data-cm-ui=""
          className="bg-white rounded-xl border border-slate-200 shadow-2xl p-4 flex flex-col gap-3 text-slate-800"
          style={{ position: 'fixed', width: POPOVER_W, pointerEvents: 'auto', maxHeight: 'calc(100vh - 96px)', overflowY: 'auto' }}
        >
          <div className="flex items-start justify-between gap-2 select-none touch-none" style={{ cursor: 'grab' }} onPointerDown={startDrag} title="ลากเพื่อย้ายกล่อง">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`w-7 h-7 rounded-full shrink-0 flex items-center justify-center text-[11px] font-black text-white ${opened.resolved ? 'bg-slate-400' : 'bg-[#1f5df9]'}`}>
                {(opened.author.trim()[0] || '?').toUpperCase()}
              </span>
              <div className="flex flex-col min-w-0">
                <span className="text-[13px] font-black truncate">
                  {opened.author}
                  <span className="ml-1.5 align-middle text-[10px] font-black uppercase tracking-wide px-1.5 py-0.5 rounded bg-blue-50 text-[#1f5df9] border border-blue-100">{opened.role}</span>
                </span>
                <span className="text-[11px] font-medium text-slate-400">{formatTime(opened.createdAt)}{opened.resolved ? ' · Resolve แล้ว' : ''}</span>
              </div>
            </div>
            <button type="button" onClick={() => setOpenId(null)} className="text-slate-400 hover:text-slate-700 shrink-0" aria-label="ปิด"><X size={16} /></button>
          </div>
          {lostId === opened.id && (
            <div role="status" className="text-[11px] font-bold leading-snug text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
              ไม่พบจุดที่ปักไว้ หน้านี้อาจถูกแก้ไปแล้ว ดูรูปเดิมด้านล่างเทียบกับปัจจุบัน ถ้าแก้ครบแล้วกด Resolve ได้เลย
            </div>
          )}
          {images[opened.id] === undefined ? (
            <div className="text-xs font-medium text-slate-400 bg-slate-50 border border-slate-200 rounded-lg py-6 text-center">กำลังโหลดรูป...</div>
          ) : images[opened.id] ? (
            <div className="rounded-lg border border-slate-200 bg-slate-50 overflow-hidden">
              <img src={images[opened.id]} alt="ภาพของส่วนที่คอมเมนต์" className="block w-full max-h-[200px] object-contain" />
            </div>
          ) : null}
          <p className="text-[13px] leading-relaxed whitespace-pre-wrap break-words">{opened.body}</p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => remove(opened)}
              className={`${toolbarBtn} ${confirmDeleteId === opened.id ? 'bg-red-500 border-red-500 text-white' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}
            >
              <Trash2 size={13} /> {confirmDeleteId === opened.id ? 'กดอีกครั้งเพื่อลบ' : 'ลบ'}
            </button>
            <button
              type="button"
              onClick={() => toggleResolved(opened)}
              className={`${toolbarBtn} ${opened.resolved ? 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50' : 'bg-emerald-500 border-emerald-500 text-white hover:bg-emerald-600'}`}
            >
              {opened.resolved ? <><RotateCcw size={13} /> เปิดอีกครั้ง</> : <><Check size={13} strokeWidth={3} /> Resolve</>}
            </button>
          </div>
        </div>
      )}

      {/* toolbar */}
      <div ref={barRef} data-cm-ui="" className="fixed flex flex-col items-end gap-2" style={{ pointerEvents: 'auto', right: barPos.right, bottom: barPos.bottom }}>
        {toast && toast.length > 0 && (
          <div
            role="status"
            className="w-[300px] bg-white border border-slate-200 shadow-xl rounded-xl p-3 flex items-start gap-3"
          >
            <span className="w-8 h-8 shrink-0 rounded-full bg-orange-50 text-orange-500 flex items-center justify-center">
              <Bell size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-black text-slate-800">
                {toast.length === 1 ? 'มีคอมเมนต์ใหม่' : `มีคอมเมนต์ใหม่ ${toast.length} รายการ`}
              </div>
              <div className="text-[11px] font-medium text-slate-500 truncate">
                {toast[toast.length - 1].author} ({toast[toast.length - 1].role}): {toast[toast.length - 1].body}
              </div>
              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => goTo(toast[toast.length - 1])}
                  className="h-7 px-3 rounded-md text-[11px] font-bold bg-[#1f5df9] text-white hover:bg-[#064bf9]"
                >
                  ดู
                </button>
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="h-7 px-3 rounded-md text-[11px] font-bold border border-slate-300 text-slate-600 hover:bg-slate-50"
                >
                  ปิด
                </button>
              </div>
            </div>
            <button type="button" aria-label="ปิดการแจ้งเตือน" onClick={() => setToast(null)} className="text-slate-400 hover:text-slate-600">
              <X size={14} />
            </button>
          </div>
        )}
        {modeOn && (error || notice || commentBackend === 'local') && (
          <div className="max-w-[340px] flex flex-col gap-1">
            {notice && <div role="status" className="text-[11px] font-bold text-slate-700 bg-white border border-slate-300 shadow rounded-md px-2.5 py-1.5">{notice}</div>}
            {error && <div className="text-[11px] font-bold text-red-700 bg-red-50 border border-red-200 rounded-md px-2.5 py-1.5">{error}</div>}
            {commentBackend === 'local' && (
              <div className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5">
                ยังไม่ได้ตั้งค่าที่เก็บกลาง คอมเมนต์จะอยู่ในเบราว์เซอร์เครื่องนี้เท่านั้น
              </div>
            )}
          </div>
        )}
        {!modeOn ? (
          <div
            className="relative"
            onPointerEnter={() => { const t = barRef.current?.getBoundingClientRect().top ?? 999; setTip(t < 120 ? 'below' : 'above'); }}
            onPointerLeave={() => setTip(null)}
          >
            <div
              onPointerDown={startBarDrag}
              className="bg-white border border-slate-200 shadow-xl rounded-full p-1.5 flex items-center gap-2.5 pr-2.5 touch-none select-none"
              style={{ cursor: 'grab' }}
              title="ลากเพื่อย้าย"
            >
              <span className="relative w-9 h-9 rounded-full bg-blue-50 text-[#1f5df9] flex items-center justify-center">
                <MessageSquare size={18} />
                {unread.length > 0 && (
                  <span
                    className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-black flex items-center justify-center border-2 border-white pointer-events-none"
                    aria-label={`คอมเมนต์ใหม่ ${unread.length}`}
                  >
                    {unread.length > 9 ? '9+' : unread.length}
                  </span>
                )}
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={false}
                aria-label="เปิด Comment mode"
                onClick={() => toggleMode(true)}
                className="relative inline-block w-9 h-5 rounded-full bg-slate-300 transition-colors cursor-pointer"
              >
                <span className="absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-all" />
              </button>
            </div>
            {tip && (
              <div
                role="tooltip"
                className={`absolute right-0 w-[260px] bg-slate-900 text-white rounded-lg px-3 py-2 shadow-xl pointer-events-none ${tip === 'above' ? 'bottom-full mb-2' : 'top-full mt-2'}`}
              >
                <div className="text-xs font-black mb-1">Comment mode</div>
                <div className="text-[11px] font-medium leading-snug text-slate-200">แจ้งปัญหา (issue) หรือข้อเสนอแนะให้ Designer รับทราบ เปิดแล้วคลิกส่วนของหน้าที่ต้องการเพื่อปักคอมเมนต์ และดูคอมเมนต์ที่ทีมฝากไว้</div>
                <div className="text-[10px] font-medium text-slate-400 mt-1.5">กดสวิตช์เพื่อเปิด · ลากส่วนอื่นเพื่อย้ายตำแหน่ง</div>
              </div>
            )}
          </div>
        ) : (
        <div className="relative">
        {listOpen && (
          <PinListPanel
            rows={all}
            unreadIds={unread.map(c => c.id)}
            showResolved={showResolved}
            onShowResolved={setShowResolved}
            onPick={goTo}
            onToggleResolved={toggleResolved}
            onClose={() => setListOpen(false)}
            style={listStyle}
          />
        )}
        <div
          onPointerDown={startBarDrag}
          className="bg-white border border-slate-200 shadow-xl rounded-xl p-2 flex items-center gap-2 touch-none select-none"
          style={{ cursor: 'grab' }}
          title="ลากเพื่อย้ายแถบนี้"
        >
          <span className="h-8 w-5 -ml-1 flex items-center justify-center text-slate-300">
            <GripVertical size={16} />
          </span>
          <span className="inline-flex items-center gap-2 h-8 pl-1.5 pr-2 text-xs font-black text-slate-700">
            <MessageSquare size={15} className="text-[#1f5df9]" />
            Comment mode
            <button
              type="button"
              role="switch"
              aria-checked={modeOn}
              aria-label="ปิด Comment mode"
              onClick={() => toggleMode(false)}
              className="relative inline-block w-9 h-5 rounded-full transition-colors bg-[#1f5df9] cursor-pointer"
            >
              <span className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all left-[18px]" />
            </button>
          </span>
          {modeOn && (
            <>
              <span className="w-px h-6 bg-slate-200" />
              <button
                type="button"
                onClick={() => { setPicking(p => !p); setDraft(null); setOpenId(null); }}
                className={`${toolbarBtn} ${picking ? 'bg-slate-900 border-slate-900 text-white' : 'bg-[#1f5df9] border-[#1f5df9] text-white hover:bg-[#064bf9]'}`}
              >
                <Plus size={14} strokeWidth={3} /> {picking ? 'กำลังเลือก...' : 'เพิ่มคอมเมนต์'}
              </button>
              <button
                type="button"
                onClick={() => { setHidePins(h => !h); setOpenId(null); }}
                className={`${toolbarBtn} ${hidePins ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                title={hidePins ? 'แสดงหมุดทั้งหมด' : 'ซ่อนหมุดทั้งหมด'}
              >
                {hidePins ? <EyeOff size={14} /> : <Eye size={14} />} {hidePins ? 'หมุดถูกซ่อน' : 'ซ่อนหมุด'}
              </button>
              <button
                type="button"
                onClick={() => { setListOpen(o => !o); setPicking(false); setOpenId(null); }}
                aria-expanded={listOpen}
                className={`${toolbarBtn} ${listOpen ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-50'}`}
                title="ดูรายการหมุดจากทุกหน้า"
              >
                <List size={14} strokeWidth={2.5} /> หมุดทั้งหมด ({all.length})
              </button>
              {unread.length > 0 && (
                <span className="text-[11px] font-black text-white bg-red-500 rounded-full px-2 py-0.5 whitespace-nowrap">ใหม่ {unread.length}</span>
              )}
              <span className="text-[11px] font-bold text-slate-400 pr-1 whitespace-nowrap">เปิดอยู่ {open}</span>
            </>
          )}
        </div>
        </div>
        )}
      </div>
    </div>
  );

  return createPortal(layer, document.body);
};
