import { useEffect, useRef } from 'react';
import { appPath } from '../components/shipmentRoute';

// The app switches screens with React state, so the URL alone does not say which screen a pin is on.
// Each screen publishes its part here (useViewPart); a pin stores those parts in its `page` value and the
// pin list uses them to jump back (goToView).
//
// page = pathname + hash [ "~" + "view=...&tab=...&job=...&rule=...&drawer=..." ]
// Only parts that differ from the default screen are written, so older pins (plain "/") still mean the job list.

// order matters: each part belongs to a screen that only exists once the parts before it have rendered
const KEYS = ['view', 'tab', 'job', 'rule', 'drawer'] as const;
export type ViewKey = (typeof KEYS)[number];
export type ViewParts = Partial<Record<ViewKey, string>>;

const DEFAULTS: ViewParts = { view: 'DATA_COMPARISON_JOBS', tab: 'doctype' };

const current: ViewParts = {};
const restorers: Partial<Record<ViewKey, (value: string | null) => void>> = {};

/** publish where this screen is, and say how to go back there (`null` = this screen's default) */
export function useViewPart(key: ViewKey, value: string | null | undefined, restore: (value: string | null) => void) {
  const restoreRef = useRef(restore);
  restoreRef.current = restore;
  useEffect(() => {
    restorers[key] = v => restoreRef.current(v);
    return () => { delete restorers[key]; delete current[key]; };
  }, [key]);
  useEffect(() => {
    if (value) current[key] = value; else delete current[key];
  }, [key, value]);
}

export const currentPage = (): string => {
  const path = appPath() + window.location.hash;
  const parts = KEYS
    .filter(k => current[k] && current[k] !== DEFAULTS[k])
    .map(k => `${k}=${encodeURIComponent(current[k]!)}`);
  return parts.length ? `${path}~${parts.join('&')}` : path;
};

export const parsePage = (page: string): { path: string; hash: string; parts: ViewParts } => {
  const [url, query = ''] = page.split('~');
  const at = url.indexOf('#');
  const parts: ViewParts = {};
  new URLSearchParams(query).forEach((v, k) => { if ((KEYS as readonly string[]).includes(k)) parts[k as ViewKey] = v; });
  return { path: (at < 0 ? url : url.slice(0, at)) || '/', hash: at < 0 ? '' : url.slice(at), parts };
};

/** switch the app to the screen described by `parts` */
export const goToView = async (parts: ViewParts) => {
  for (const key of KEYS) {
    const want = parts[key] ?? null;
    if ((current[key] ?? DEFAULTS[key] ?? null) === (want ?? DEFAULTS[key] ?? null)) continue;
    restorers[key]?.(want);
    await new Promise(done => window.setTimeout(done, 80));
  }
};

// Drawer pins made before drawers were recorded only say "somewhere in a body panel". There are four; their
// places were read from their pictures and are kept here, so the stored pins stay untouched.
const inDrawer = (type: string) => `/~view=DATA_COMPARISON_RULE&rule=rule-import-dec-1&drawer=${encodeURIComponent(`imp1-h1:0:${type}`)}`;
const OLD_PIN_PAGES: Record<string, string> = {
  '544ee682-ccea-4f00-8bd5-acdd17fedf4b': inDrawer('BILINGUAL'),
  '9a8d8688-f4b1-45d3-a471-d6fc2a79dd5a': inDrawer('BILINGUAL'),
  '7d1fac3a-110f-43e4-942b-6f0f58f690b3': inDrawer('BILINGUAL'),
  '0ee6fe52-0bcd-4817-8060-3fd7b4ded43d': inDrawer('CONDITIONAL'),
};
/** where to go for a pin */
export const pinPage = (pin: { id: string; page: string }): string => OLD_PIN_PAGES[pin.id] ?? pin.page;

const VIEW_NAMES: Record<string, string> = {
  DATA_COMPARISON_JOBS: 'รายการงาน (Job)',
  DATA_COMPARISON_WORKFLOW: 'จัดการเวิร์กโฟลว์',
  DATA_COMPARISON_WORKFLOW_BUILDER: 'สร้างเวิร์กโฟลว์',
  DATA_COMPARISON_RULE: 'จัดการกฎเปรียบเทียบ',
  SETTINGS_DOC_TYPE_MASTER: 'ตั้งค่าประเภทเอกสาร',
  SETTINGS_LABEL_SCHEMA: 'ตั้งค่าประเภทเอกสาร',
  SETTINGS_MASTER_DATA: 'ข้อมูลหลัก',
  SETTINGS_JOB_PRESET: 'ชุดค่าเริ่มต้นของงาน',
  SETTINGS_OCR_TUNING_TRACKING: 'OCR Tuning',
  SETTINGS_OCR_TUNING: 'OCR Tuning',
  TRACKING: 'ติดตามเอกสาร',
  UPLOAD: 'อัปโหลดเอกสาร',
  EXTRACTION: 'ผลการอ่านเอกสาร',
  AGENT_LIST: 'Agent',
  AGENT_FORM: 'Agent',
  WORKFLOW_LIST: 'Dataset Builder',
  WORKFLOW_BUILDER: 'Dataset Builder',
};
const TAB_NAMES: Record<string, string> = { dataset: 'Dataset', schema: 'Label Schema' };

const findRule = (id: string): any => {
  try {
    return JSON.parse(localStorage.getItem('bizx_compare_rules_v12') || '[]').find((r: any) => r.id === id);
  } catch { return undefined; }
};
/** "rowId:column" of the open compare-setting drawer */
const drawerName = (ruleId: string | undefined, drawer: string): string => {
  const [rowId, col] = drawer.split(':');
  const rule = ruleId ? findRule(ruleId) : undefined;
  const row = rule?.parts?.flatMap((p: any) => p.rows).find((r: any) => r.id === rowId);
  return row ? `ตั้งค่า ${row.detailTh || row.detail} (${rule.docTypes[Number(col)]})` : 'หน้าต่างตั้งค่า';
};

/** short screen name shown in the pin list */
export const describePage = (page: string): string => {
  const { path, parts } = parsePage(page);
  if (path === '/docs') return 'หน้า Docs';
  if (path === '/design-process') return 'หน้า Design process';
  const view = parts.view
    ?? (path === '/ocr-turning' ? 'SETTINGS_OCR_TUNING_TRACKING' : path === '/doc-type-settings' ? 'SETTINGS_DOC_TYPE_MASTER' : DEFAULTS.view!);
  const names = [VIEW_NAMES[view] ?? view];
  if (parts.tab && TAB_NAMES[parts.tab]) names.push(TAB_NAMES[parts.tab]);
  if (parts.job) names.push(parts.job);
  if (parts.rule) names.push(findRule(parts.rule)?.name ?? parts.rule);
  if (parts.drawer) names.push(drawerName(parts.rule, parts.drawer));
  return names.join(' › ');
};
