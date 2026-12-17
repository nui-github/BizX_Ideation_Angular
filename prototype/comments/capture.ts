import { toCanvas } from 'html-to-image';
import { UI_ATTR } from './domAnchor';

const PAD = 80;
const MAX_WIDTH = 720;

const isScroller = (el: Element) => {
  const s = getComputedStyle(el);
  return /(auto|scroll)/.test(s.overflowX + s.overflowY);
};

/**
 * Picture of `el` and the area around it, as a JPEG data URL; the element itself is outlined in blue.
 * Returns '' when the browser cannot render it (cross-origin images, very exotic CSS...).
 *
 * The page is rendered with html-to-image from the smallest ancestor that contains the whole region,
 * then cropped. Scrolled containers are rendered in full so the crop lines up with what is on screen.
 */
export async function captureAround(el: Element): Promise<string> {
  try {
    const r = el.getBoundingClientRect();
    const region = {
      l: Math.max(0, r.left - PAD),
      t: Math.max(0, r.top - PAD),
      r: Math.min(window.innerWidth, r.right + PAD),
      b: Math.min(window.innerHeight, r.bottom + PAD),
    };
    const rw = region.r - region.l;
    const rh = region.b - region.t;
    if (rw < 2 || rh < 2) return '';

    // smallest ancestor (or the element itself when it is large) that covers the region
    let root: HTMLElement = el as HTMLElement;
    const covers = (e: Element) => {
      const b = e.getBoundingClientRect();
      return b.left <= region.l + 1 && b.top <= region.t + 1 && b.right >= region.r - 1 && b.bottom >= region.b - 1;
    };
    while (root !== document.body && !covers(root) && root.parentElement) root = root.parentElement;

    const rb = root.getBoundingClientRect();
    const full = isScroller(root) || root === document.body;
    const w = full ? Math.max(root.scrollWidth, root.clientWidth) : Math.ceil(rb.width);
    const h = full ? Math.max(root.scrollHeight, root.clientHeight) : Math.ceil(rb.height);

    const canvas = await toCanvas(root, {
      pixelRatio: 1,
      width: w,
      height: h,
      backgroundColor: '#ffffff',
      filter: (n) => !(n instanceof Element && n.hasAttribute(UI_ATTR)),
      style: full ? { overflow: 'visible', width: `${w}px`, height: `${h}px`, maxHeight: 'none' } : {},
    });

    // region in the coordinates of the rendered canvas
    const offX = region.l - rb.left + (full ? root.scrollLeft : 0);
    const offY = region.t - rb.top + (full ? root.scrollTop : 0);
    const scale = Math.min(1, MAX_WIDTH / rw);
    const out = document.createElement('canvas');
    out.width = Math.round(rw * scale);
    out.height = Math.round(rh * scale);
    const ctx = out.getContext('2d');
    if (!ctx) return '';
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.drawImage(canvas, offX, offY, rw, rh, 0, 0, out.width, out.height);

    // outline the commented element
    const ex = (r.left - region.l) * scale;
    const ey = (r.top - region.t) * scale;
    const ew = r.width * scale;
    const eh = r.height * scale;
    ctx.fillStyle = 'rgba(31,93,249,0.08)';
    ctx.fillRect(ex, ey, ew, eh);
    ctx.strokeStyle = '#1f5df9';
    ctx.lineWidth = 2;
    ctx.strokeRect(ex, ey, ew, eh);

    return out.toDataURL('image/jpeg', 0.72);
  } catch (err) {
    console.warn('[comments] capture failed', err);
    return '';
  }
}
