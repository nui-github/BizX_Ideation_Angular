import { buildSelector, elementText, isCommentUi, resolveSelector } from './domAnchor';
import { currentPage } from './viewBridge';

// How to get a hidden drawer / modal / panel back: remember which clicks created which part of the page.
// When a pin is saved, the chain of clicks that made its element appear is stored with it; jumping to the pin
// plays those clicks again. Only clicks that actually built the pinned part are kept, nothing else.

export interface Step {
  /** selector of the clicked element */
  s: string;
  /** its text, to make sure it is still the same element */
  t: string;
  /** value chosen, for a <select> */
  v?: string;
}

interface Recorded extends Step {
  page: string;
  at: number;
  from: Recorded | null;
}

/** commit actions are never played back */
const COMMITS = /^\s*(บันทึก|ลบ|ยืนยัน|ส่ง|อนุมัติ|ตีกลับ|เสร็จสิ้น|ตกลง|save|delete|remove|confirm|submit|send|approve|reject)/i;
const CLICKABLE = 'button, a, [role="button"], [role="tab"], [role="switch"], [role="menuitem"], label, input, tr, li';
const BUILD_WINDOW_MS = 1500;

const bornBy = new WeakMap<Element, Recorded>();
let last: Recorded | null = null;

const originOf = (el: Element | null): Recorded | null => {
  for (let cur = el; cur; cur = cur.parentElement) {
    const step = bornBy.get(cur);
    if (step) return step;
  }
  return null;
};

const record = (el: Element, value?: string) => {
  last = {
    s: buildSelector(el),
    t: value === undefined ? elementText(el) : '',
    ...(value === undefined ? {} : { v: value }),
    page: currentPage(),
    at: performance.now(),
    from: originOf(el),
  };
};

/** start watching; returns the cleanup */
export const startTrail = (): (() => void) => {
  const skip = (t: Element | null) => !t || isCommentUi(t) || document.documentElement.classList.contains('cm-picking');
  const onClick = (e: Event) => {
    const t = e.target as Element | null;
    if (skip(t) || t!.tagName === 'SELECT') return;
    record(t!.closest(CLICKABLE) ?? t!);
  };
  const onChange = (e: Event) => {
    const t = e.target as Element | null;
    if (skip(t) || t!.tagName !== 'SELECT') return;
    record(t!, (t as HTMLSelectElement).value);
  };
  const seen = new MutationObserver(list => {
    if (!last || performance.now() - last.at > BUILD_WINDOW_MS) return;
    list.forEach(m => m.addedNodes.forEach(n => {
      if (n instanceof Element && !isCommentUi(n)) bornBy.set(n, last!);
    }));
  });
  document.addEventListener('click', onClick, true);
  document.addEventListener('change', onChange, true);
  seen.observe(document.body, { childList: true, subtree: true });
  return () => {
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('change', onChange, true);
    seen.disconnect();
  };
};

/** the clicks (on this screen) that made `el` appear, oldest first */
export const trailFor = (el: Element): Step[] => {
  const page = currentPage();
  const steps: Step[] = [];
  for (let step = originOf(el); step && step.page === page && steps.length < 8; step = step.from) {
    if (COMMITS.test(step.t)) break;
    steps.unshift({ s: step.s, t: step.t, ...(step.v === undefined ? {} : { v: step.v }) });
  }
  return steps;
};

export const findStep = (step: Step): Element | null => {
  const el = resolveSelector(step.s);
  if (!el) return null;
  return step.v !== undefined || elementText(el) === step.t ? el : null;
};

export const playStep = (el: Element, step: Step) => {
  if (step.v !== undefined) {
    const setValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!;
    setValue.call(el, step.v);
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return;
  }
  // antd controls react to the mouse-down, plain buttons to the click
  ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click'].forEach(type =>
    el.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true, view: window })));
};
