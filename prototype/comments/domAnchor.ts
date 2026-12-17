// Helpers that tie a comment pin to a DOM element: build a selector, find the element again,
// and decide whether the anchor is currently visible.

export const UI_ATTR = 'data-cm-ui';

/** true when the node belongs to the comment layer itself (toolbar, pins, popovers, highlight) */
export const isCommentUi = (n: Element | null): boolean => !!n && !!n.closest?.(`[${UI_ATTR}]`);

// ids made by React / antd / radix change between renders, so they cannot be used as a stable handle
const UNSTABLE_ID = /^(rc[-_]|:r|«|react-aria|radix|headlessui)/i;

/**
 * Portals that antd appends to <body> (drawers, modals, dropdowns) pile up and reorder as they open and
 * close, so "nth child of body" is useless for them. Use their "ant-*" class instead; the rest of the path
 * (nth-child inside the portal) still tells elements apart.
 */
function antClassSegment(el: Element): string | null {
  const tag = el.tagName.toLowerCase();
  for (const cls of Array.from(el.classList)) {
    if (!cls.startsWith('ant-') || /(-open|-active|-hover|-hidden|-selected|-focused|-checked|-motion|-enter|-leave|-appear)/.test(cls)) continue;
    return `${tag}.${CSS.escape(cls)}`;
  }
  return null;
}

/** antd wraps some portals in a plain <div> under <body>: describe such a wrapper by the "ant-*" child it holds */
function portalSegment(el: Element): string | null {
  const own = antClassSegment(el);
  if (own) return own;
  for (const child of Array.from(el.children)) {
    const inner = antClassSegment(child);
    if (inner) return `${el.tagName.toLowerCase()}:has(>${inner})`;
  }
  return null;
}

export function buildSelector(el: Element): string {
  const parts: string[] = [];
  let cur: Element | null = el;
  while (cur && cur !== document.documentElement) {
    if (cur === document.body) { parts.unshift('body'); break; }
    if (cur.id && !UNSTABLE_ID.test(cur.id) && document.querySelectorAll(`#${CSS.escape(cur.id)}`).length === 1) {
      parts.unshift(`#${CSS.escape(cur.id)}`);
      break;
    }
    const parent: Element | null = cur.parentElement;
    if (!parent) break;
    // portals appended to <body> (drawers, modals) change order as they open, so prefer their class
    const seg = parent === document.body ? portalSegment(cur) : null;
    if (seg) {
      parts.unshift(seg);
    } else {
      const idx = Array.prototype.indexOf.call(parent.children, cur) + 1;
      parts.unshift(`${cur.tagName.toLowerCase()}:nth-child(${idx})`);
    }
    cur = parent;
  }
  return parts.join('>');
}

export function resolveSelector(selector: string): Element | null {
  try {
    const el = document.querySelector(selector);
    return el && !isCommentUi(el) ? el : null;
  } catch {
    return null;
  }
}

export const elementText = (el: Element): string =>
  ((el as HTMLElement).innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);

/** Pixel position (viewport coordinates) of a pin attached to `el` at relative offset (relX, relY). */
export function anchorPoint(el: Element, relX: number, relY: number): { x: number; y: number; visible: boolean } {
  if (!el.isConnected) return { x: 0, y: 0, visible: false };
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return { x: 0, y: 0, visible: false };
  const x = r.left + relX * r.width;
  const y = r.top + relY * r.height;
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return { x, y, visible: false };
  // Something else on top (a drawer mask, a modal) or the point clipped by a scroll container: hide the pin.
  const hit = document.elementFromPoint(x, y);
  const visible = !hit || isCommentUi(hit) || el.contains(hit) || hit.contains(el);
  return { x, y, visible };
}
