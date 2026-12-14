import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Drawer, Select, Input, Button, Tooltip, Modal, message } from 'antd';
import { X, Plus, AlertCircle, Upload, Pencil, Trash2, Info } from 'lucide-react';
import type { DocType, Workflow } from '../types';
import type { SchemaLabel, DocTypeSchemaConfig } from './LabelSchemaSettings';
import {
  CANONICAL_NAMES, MISSING_CANONICALS, slotOf, findFieldFor, typeForDataset, RULE_USAGE, QUIRKS, MERGE_BEFORE, MERGE_AFTER, TYPE_NAMES,
  readFor, rowValue, proposeLabels
} from './labelSchemaV2Mock';
import { useDatasets, datasetKeys } from './datasetStore';

// Label schema editor, "v2": a full-screen drawer that follows the sketch artifact
// (https://claude.ai/artifact/WX2eTWsU8EGRHR4s9e5Bsx, "แบบใหม่"). The sample document is on the left and
// the fields the system read from it on the right; picking a field outlines it on the document and
// "แก้" opens a side drawer for that field. It edits the same form state as the v1 drawer (owned by
// LabelSchemaSettings), so both UIs save the same schema.
//
// Prototype-only: there is no OCR. The sample document is drawn from the schema's own fields and the
// values on it come from labelSchemaV2Mock.ts. Saved with the schema: name, description, teams, doc
// types, extraction method, sample file names and per-field name / type / description / central name /
// on-off. Not saved (screen only): the multi-page rules, table quirks, transforms and the "was this
// value right" answers.

type Section = 'Header' | 'Description' | 'Footer';
type Method = 'ai' | 'xml' | 'excel';

// Sample files the editor accepts, and which ways of reading each one allows.
type UploadKind = 'image' | 'pdf' | 'xlsx' | 'xml';
const ACCEPT = '.jpg,.jpeg,.png,.pdf,.xml,.xls,.xlsx';
const kindOfFile = (name: string): UploadKind | null => {
  const e = (name.split('.').pop() || '').toLowerCase();
  if (e === 'jpg' || e === 'jpeg' || e === 'png') return 'image';
  if (e === 'pdf') return 'pdf';
  if (e === 'xml') return 'xml';
  if (e === 'xls' || e === 'xlsx') return 'xlsx';
  return null;
};
const KIND_BADGE: Record<UploadKind, string> = { image: 'IMG', pdf: 'PDF', xlsx: 'XLSX', xml: 'XML' };
/** Images and PDFs are read by the AI only; Excel by the AI or by cells; XML by its paths only. */
const methodsFor = (k?: UploadKind): Method[] => (!k ? ['ai', 'excel', 'xml'] : k === 'xlsx' ? ['ai', 'excel'] : k === 'xml' ? ['xml'] : ['ai']);
const defaultMethodFor = (k: UploadKind): Method => (k === 'xlsx' ? 'excel' : k === 'xml' ? 'xml' : 'ai');
type Tone = 'neutral' | 'ok' | 'bad' | 'warn' | 'blue';

const TONES: Record<Tone, string> = {
  neutral: 'bg-[#f1f2f3] text-[#6b707b] border-[#d9d9d9]',
  ok: 'bg-[#e5fff2] text-[#00994d] border-[#a8e9c8]',
  bad: 'bg-[#fde8e7] text-[#f04542] border-[#f8c4c3]',
  warn: 'bg-[#fef8e6] text-[#c79305] border-[#f9e3a1]',
  blue: 'bg-[#e6edfe] text-[#1f5df9] border-[#cddbfe]'
};
const Tag: React.FC<{ tone?: Tone; children: React.ReactNode; className?: string }> = ({ tone = 'neutral', children, className = '' }) => (
  <span className={`inline-block text-xs leading-5 px-[7px] border rounded-[4px] whitespace-normal ${TONES[tone]} ${className}`}>{children}</span>
);

const SECTION_ORDER: Section[] = ['Header', 'Description', 'Footer'];
const SECTION_TITLE: Record<Section, { th: string; en: string }> = {
  Header: { th: 'หัวเอกสาร', en: 'Header' },
  Description: { th: 'ตารางรายการสินค้า lineItems', en: 'Line-item table (lineItems)' },
  Footer: { th: 'ท้ายเอกสาร', en: 'Footer' }
};
const SECTION_SHORT: Record<Section, { th: string; en: string }> = {
  Header: { th: 'Header · หัวเอกสาร', en: 'Header' },
  Description: { th: 'Description · ตารางรายการสินค้า', en: 'Description (line-item table)' },
  Footer: { th: 'Footer · ท้ายเอกสาร', en: 'Footer' }
};
const METHOD_LABEL: Record<Method, { th: string; en: string }> = {
  ai: { th: 'AI อ่านจากหน้าเอกสาร (PDF, รูป)', en: 'AI reads the page (PDF, image)' },
  excel: { th: 'Excel', en: 'Excel' },
  xml: { th: 'XML', en: 'XML' }
};
const TRANSFORMS = [
  { th: 'ตัดช่องว่าง', en: 'Trim spaces', on: true }, { th: 'ตัวพิมพ์ใหญ่', en: 'Uppercase' }, { th: 'ตัวพิมพ์เล็ก', en: 'Lowercase' },
  { th: 'ทำตัวเลขให้เป็นมาตรฐาน', en: 'Normalize number' }, { th: 'ทำวันที่ให้เป็นมาตรฐาน', en: 'Normalize date' },
  { th: 'ตัดเครื่องหมาย', en: 'Remove punctuation' }, { th: 'ทำรหัสให้เป็นมาตรฐาน', en: 'Normalize code' },
  { th: 'ดึงเฉพาะตัวเลข', en: 'Extract number' }, { th: 'ดึงค่าที่ยอมรับ', en: 'Extract accepted value' }
];

const inputCls = 'font-sans text-sm text-[#010819] bg-white border border-[#d9d9d9] rounded-[6px] px-[11px] py-1 min-h-[32px] max-w-full focus:outline-none focus:border-[#1f5df9] focus:ring-2 focus:ring-[#1f5df9]/15';
const btnCls = 'font-sans text-sm border border-[#d9d9d9] bg-white text-[#010819] px-[15px] min-h-[32px] rounded-[6px] cursor-pointer hover:border-[#1f5df9] hover:text-[#1f5df9]';
const btnSmall = 'font-sans text-[12.5px] border border-[#d9d9d9] bg-white text-[#010819] px-2.5 min-h-[26px] rounded-[6px] cursor-pointer hover:border-[#1f5df9] hover:text-[#1f5df9]';
const iconBtn = 'shrink-0 w-8 h-8 inline-flex items-center justify-center border border-transparent bg-transparent text-[#6b707b] rounded-[6px] cursor-pointer hover:text-[#1f5df9] hover:bg-[#e6edfe]';
const swCls = 'appearance-none w-9 h-5 rounded-full bg-[#bfbfbf] relative cursor-pointer m-0 shrink-0 transition-colors checked:bg-[#1f5df9] after:content-[""] after:absolute after:top-[2px] after:left-[2px] after:w-4 after:h-4 after:rounded-full after:bg-white after:transition-[left] checked:after:left-[18px]';

// An item on the form: a field or a column (sub-field) of a table field.
interface Item { label: SchemaLabel; parent?: SchemaLabel; section: Section }
const keyOf = (it: Item) => (it.parent ? `${it.parent.id}/${it.label.id}` : it.label.id);

const canonOf = (l: SchemaLabel): string | null => (l.canonical !== undefined ? (l.canonical || null) : readFor(l).canon);

export interface LabelSchemaEditorV2Props {
  open: boolean;
  isTh: boolean;
  isEditing: boolean;
  docTypes: DocType[];
  workflows: Pick<Workflow, 'id' | 'name'>[];
  formName: string; setFormName: (v: string) => void;
  formDesc: string; setFormDesc: (v: string) => void;
  formDocTypes: string[];
  formConfigs: DocTypeSchemaConfig[];
  errorMsg: string;
  /** A schema has exactly one document type: set it (replacing the current one, with its fields). */
  onSetDocType: (docTypeId: string) => void;
  onUpdateDocType: (docTypeId: string, updates: Partial<DocTypeSchemaConfig>) => void;
  onPickSampleFile: (docTypeId: string, method: 'xml' | 'excel') => void;
  onAddLabel: (docTypeId: string, section: Section) => void;
  onUpdateLabel: (docTypeId: string, labelId: string, updates: Partial<SchemaLabel>) => void;
  onRemoveLabel: (docTypeId: string, labelId: string) => void;
  onAddSub: (docTypeId: string, parentId: string) => void;
  onUpdateSub: (docTypeId: string, parentId: string, subId: string, updates: Partial<SchemaLabel>) => void;
  onRemoveSub: (docTypeId: string, parentId: string, subId: string) => void;
  onClose: () => void;
  onSave: () => void;
}

/* ------------------------------------------------------------------ sample document */

const Paper: React.FC<{
  items: Item[]; docName: string; picked: string | null; onPick: (key: string) => void; attach: boolean; t: (th: string, en: string) => string;
}> = ({ items, docName, picked, onPick, attach, t }) => {
  const on = (it: Item) => it.label.enabled !== false;
  const header = items.filter(i => i.section === 'Header' && !i.parent && on(i));
  const footer = items.filter(i => i.section === 'Footer' && !i.parent && on(i));
  const columns = items.filter(i => i.section === 'Description' && i.label.type !== 'array' && on(i));
  const hl = (k: string) => (picked === k || (picked || '').startsWith(`${k}/`)
    ? 'outline outline-2 outline-offset-2 outline-[#1f5df9] bg-[#e6edfe] border-b-transparent' : '');
  const hasDesc = columns.some(c => canonOf(c.label) === 'lineItems.description');
  const caption = (it: Item) => readFor(it.label).printed;
  const cell = (it: Item) => {
    const r = readFor(it.label);
    return r.unsure && !it.label.name ? '' : r.value;
  };
  const none = header.length + footer.length + columns.length === 0;

  return (
    <>
      <div className="bg-[#fffef9] border border-[#d9d9d9] rounded-[4px] shadow-[0_2px_10px_rgba(1,8,25,.06)] px-[22px] pt-[22px] pb-[26px] font-mono text-[11.5px] leading-[1.55] text-[#1d2433] flex flex-col gap-3 overflow-x-auto" aria-label={t('เอกสารตัวอย่าง หน้า 1', 'Sample document, page 1')}>
        <div className="text-center text-[15px] font-semibold tracking-[0.12em] uppercase">{docName}</div>
        {none && <div className="py-8 text-center font-sans text-xs text-[#a0a3ac]">{t('ยังไม่มีสคีมา เพิ่มสคีมาทางขวาแล้วจะเห็นตำแหน่งบนเอกสารที่นี่', 'No schemas yet. Add one on the right and it shows here.')}</div>}
        {header.length > 0 && (
          <div className="grid grid-cols-2 gap-x-[18px] gap-y-2.5">
            {header.map(it => (
              <div key={it.label.id}>
                <div className="text-[#6d7480] text-[10.5px] tracking-[.04em]">{caption(it)}</div>
                <button type="button" onClick={() => onPick(keyOf(it))}
                  className={`text-left border-b border-dotted border-[#7f9cf3] rounded-[2px] cursor-pointer font-mono ${hl(keyOf(it))}`}>
                  {cell(it) || '—'}
                </button>
              </div>
            ))}
          </div>
        )}
        {columns.length > 0 && (
          <table className="border-collapse w-full min-w-[420px]">
            <thead>
              <tr>{columns.map(c => (
                <th key={keyOf(c)} className="border border-[#c9ccd2] bg-[#eef0f3] px-[5px] py-[3px] text-left text-[10.5px] font-normal">
                  <button type="button" onClick={() => onPick(keyOf(c))}
                    className={`cursor-pointer font-mono border-b border-dotted border-[#7f9cf3] ${hl(keyOf(c))}`}>{caption(c)}</button>
                </th>))}
              </tr>
            </thead>
            <tbody>
              {[0, 1, 2].map(r => (
                <tr key={r}>{columns.map(c => {
                  const canon = canonOf(c.label);
                  const v = rowValue(c.label, canon, r);
                  const marker = attach && canon === 'lineItems.description' && r === 2;
                  const num = c.label.type === 'number' || c.label.type === 'decimal';
                  return <td key={keyOf(c)} className={`border border-[#c9ccd2] px-[5px] py-[3px] whitespace-nowrap align-top ${num ? 'text-right' : ''} ${marker ? 'bg-[#fef8e6] shadow-[inset_0_0_0_1px_#f9e3a1]' : ''}`}>{v}</td>;
                })}</tr>
              ))}
            </tbody>
          </table>
        )}
        {footer.length > 0 && (
          <div className="grid grid-cols-2 gap-x-[18px] gap-y-2.5">
            {footer.map(it => (
              <div key={it.label.id}>
                <div className="text-[#6d7480] text-[10.5px] tracking-[.04em]">{caption(it)}</div>
                <button type="button" onClick={() => onPick(keyOf(it))}
                  className={`text-left border-b border-dotted border-[#7f9cf3] rounded-[2px] cursor-pointer font-mono ${hl(keyOf(it))}`}>{cell(it) || '—'}</button>
              </div>
            ))}
          </div>
        )}
        <div className="text-right text-[10px] text-[#8a909b]">{t('หน้า 1 / 2', 'Page 1 / 2')}</div>
      </div>

      {hasDesc && (
        <div className="bg-[#fffef9] border border-[#d9d9d9] rounded-[4px] shadow-[0_2px_10px_rgba(1,8,25,.06)] px-[22px] pt-[22px] pb-[26px] font-mono text-[11.5px] leading-[1.55] text-[#1d2433] flex flex-col gap-3 overflow-x-auto" aria-label={t('เอกสารตัวอย่าง หน้า 2', 'Sample document, page 2')}>
          <div className="text-center text-[12.5px] font-semibold tracking-[0.12em] uppercase">ATTACHMENT TO INVOICE NO. INV-2026/0042</div>
          <table className="border-collapse w-full min-w-[420px]">
            <thead><tr><th className="border border-[#c9ccd2] bg-[#eef0f3] px-[5px] py-[3px] text-left text-[10.5px] font-normal">ITEM CODE</th><th className="border border-[#c9ccd2] bg-[#eef0f3] px-[5px] py-[3px] text-left text-[10.5px] font-normal">DESCRIPTION OF GOODS</th></tr></thead>
            <tbody><tr><td className="border border-[#c9ccd2] px-[5px] py-[3px]">CSM-01-0260</td><td className={`border border-[#c9ccd2] px-[5px] py-[3px] ${attach ? 'bg-[#fef8e6] shadow-[inset_0_0_0_1px_#f9e3a1]' : ''}`}>PLATFORM-MINI, GREY, FOLDABLE</td></tr></tbody>
          </table>
          <div className="text-right text-[10px] text-[#8a909b]">{t('หน้า 2 / 2', 'Page 2 / 2')}</div>
        </div>
      )}
    </>
  );
};

/* ------------------------------------------------------------------ main component */

/* ---- table tidy-ups: plain wording + a small before/after picture for each one (non-tech admins) ---- */
type VisCell = string | { v: string; hl?: 'bad' | 'good' };
type VisTable = { cols: [string, string][]; rows: VisCell[][] };
const QUIRK_UI: Record<string, { th: string; en: string; descTh: string; descEn: string; before: VisTable; after: VisTable }> = {
  attach: {
    th: 'ชื่อสินค้าเขียนแค่ "ดูใบแนบ"', en: 'Item name just says "see attachment"',
    descTh: 'ชื่อสินค้าจริงไปอยู่ที่หน้าแนบ ระบบจะเอาชื่อจากหน้าแนบมาใส่ให้ แล้วตัดแถวของหน้าแนบทิ้ง',
    descEn: 'The real item name sits on the attachment page. The system puts that name in and drops the attachment row.',
    before: { cols: [['หน้า', 'Page'], ['รหัส', 'Code'], ['ชื่อสินค้า', 'Item']], rows: [[ '1', '0251', 'PLATFORM-SMALL'], ['1', '0260', { v: 'AS PER ATTACHMENT', hl: 'bad' }], ['2', '0260', 'PLATFORM-MINI, GREY']] },
    after: { cols: [['รหัส', 'Code'], ['ชื่อสินค้า', 'Item']], rows: [['0251', 'PLATFORM-SMALL'], ['0260', { v: 'PLATFORM-MINI, GREY', hl: 'good' }]] }
  },
  cont: {
    th: 'ชื่อสินค้าถูกตัดขาดข้ามหน้า', en: 'Item name cut off at a page break',
    descTh: 'ชื่อสินค้ายาวจนครึ่งหลังไปขึ้นหน้าถัดไปโดยไม่มีรหัส ระบบจะต่อสองครึ่งกลับเป็นแถวเดียว',
    descEn: 'A long item name runs onto the next page with no code. The system joins the two halves back into one row.',
    before: { cols: [['หน้า', 'Page'], ['รหัส', 'Code'], ['ชื่อสินค้า', 'Item']], rows: [['1', '0251', { v: 'PLATFORM-SMALL, WHITE,', hl: 'bad' }], ['2', { v: '(ไม่มี)', hl: 'bad' }, { v: 'FOLDABLE', hl: 'bad' }]] },
    after: { cols: [['รหัส', 'Code'], ['ชื่อสินค้า', 'Item']], rows: [['0251', { v: 'PLATFORM-SMALL, WHITE, FOLDABLE', hl: 'good' }]] }
  },
  carry: {
    th: 'พิมพ์ค่าแค่แถวแรก แถวถัดไปเว้นว่าง', en: 'Value printed once, next rows left blank',
    descTh: 'ช่องที่เว้นว่างไว้ แปลว่าใช้ค่าเดียวกับแถวบน ระบบจะเติมค่าให้ครบทุกแถว',
    descEn: 'A blank cell means "same as the row above". The system fills every row.',
    before: { cols: [['เลขใบกำกับ', 'Invoice no.'], ['สินค้า', 'Item']], rows: [['INV-0042', 'A'], [{ v: '', hl: 'bad' }, 'B'], [{ v: '', hl: 'bad' }, 'C']] },
    after: { cols: [['เลขใบกำกับ', 'Invoice no.'], ['สินค้า', 'Item']], rows: [['INV-0042', 'A'], [{ v: 'INV-0042', hl: 'good' }, 'B'], [{ v: 'INV-0042', hl: 'good' }, 'C']] }
  },
  keyfill: {
    th: 'ชื่อสินค้าอยู่แค่ในหน้าสรุป', en: 'Item name only on a summary page',
    descTh: 'แถวรายกล่องไม่มีชื่อสินค้า ระบบจะหยิบชื่อจากแถวอื่นที่รหัสเดียวกัน แล้วตัดแถวที่มีไว้แค่บอกชื่อทิ้ง',
    descEn: 'Per-carton rows have no item name. The system takes it from the row with the same code and drops the name-only row.',
    before: { cols: [['รหัส', 'Code'], ['ชื่อสินค้า', 'Item'], ['จำนวน', 'Qty']], rows: [['0251', 'PLATFORM-SMALL', '—'], ['0251', { v: '', hl: 'bad' }, '24']] },
    after: { cols: [['รหัส', 'Code'], ['ชื่อสินค้า', 'Item'], ['จำนวน', 'Qty']], rows: [['0251', { v: 'PLATFORM-SMALL', hl: 'good' }, '24']] }
  },
  collapse: {
    th: 'สินค้ารายการเดียว แต่ตารางแตกเป็นหลายบรรทัด', en: 'One item split over several lines',
    descTh: 'รวมทุกแถวของตารางให้เหลือแถวเดียว ใช้กับเอกสารที่มีสินค้าแค่รายการเดียว',
    descEn: 'Merge all table rows into one row, for documents with a single item.',
    before: { cols: [['ลำดับ', 'No.'], ['รหัส', 'Code']], rows: [['33', { v: 'PFY260113W', hl: 'bad' }], ['34', { v: 'PFY260113WA', hl: 'bad' }]] },
    after: { cols: [['ลำดับ', 'No.'], ['รหัส', 'Code']], rows: [[{ v: '33 34', hl: 'good' }, { v: 'PFY260113W PFY260113WA', hl: 'good' }]] }
  },
  itemlines: {
    th: 'สินค้าเดียวพิมพ์สองบรรทัด', en: 'One item printed on two lines',
    descTh: 'บรรทัดที่ไม่มีลำดับที่ ใต้บรรทัดที่มี ในหน้าเดียวกัน คือบรรทัดต่อของสินค้าเดิม ระบบจะรวมเข้าบรรทัดบน',
    descEn: 'A line with no number under one that has it, on the same page, belongs to the same item. The system merges it up.',
    before: { cols: [['ลำดับ', 'No.'], ['สินค้า', 'Item'], ['จำนวน', 'Qty']], rows: [['1', 'CAPS', '80'], [{ v: '', hl: 'bad' }, { v: '', hl: 'bad' }, { v: '611', hl: 'bad' }]] },
    after: { cols: [['ลำดับ', 'No.'], ['สินค้า', 'Item'], ['จำนวน', 'Qty']], rows: [['1', 'CAPS', { v: '691', hl: 'good' }]] }
  },
  last: {
    th: 'ยอดรวมพิมพ์ซ้ำ ให้ใช้ค่าสุดท้าย', en: 'Total printed again: use the last one',
    descTh: 'ปกติระบบใช้ค่าแรกที่เจอ ข้อนี้ให้ใช้ค่าที่อยู่หน้าสุดท้ายแทน เช่น ยอดรวมที่พิมพ์ยกไปทุกหน้า',
    descEn: 'Normally the first value found is used. This uses the one on the last page instead, e.g. a total carried over on every page.',
    before: { cols: [['หน้า', 'Page'], ['ยอดรวม', 'Total']], rows: [['1', { v: '1,230.00 (ยกไป)', hl: 'bad' }], ['3', '2,915.00']] },
    after: { cols: [['ยอดรวมที่ใช้', 'Total used']], rows: [[{ v: '2,915.00', hl: 'good' }]] }
  },
  rowsplit: {
    th: 'ตารางมีแถวหลักและแถวย่อย', en: 'Table has main rows and sub rows',
    descTh: 'เช่น สไตล์หนึ่งแถว ตามด้วยไซซ์หลายแถว ระบบจะจดไว้ว่าแถวไหนเป็นแถวย่อยของแถวไหน',
    descEn: 'E.g. one style row followed by size rows. The system notes which row belongs to which.',
    before: { cols: [['สไตล์', 'Style'], ['ไซซ์', 'Size'], ['จำนวน', 'Qty']], rows: [['STYLE-01', '', '120'], [{ v: '', hl: 'bad' }, 'S', '40']] },
    after: { cols: [['สไตล์', 'Style'], ['ไซซ์', 'Size'], ['จำนวน', 'Qty']], rows: [['STYLE-01', '', '120'], [{ v: '↳ ของ STYLE-01', hl: 'good' }, 'S', '40']] }
  }
};

const QuirkMini: React.FC<{ vis: VisTable; tone: 'before' | 'after'; isTh: boolean; label: string }> = ({ vis, tone, isTh, label }) => (
  <div className={`rounded-[6px] px-2.5 py-2 min-w-0 flex-1 ${tone === 'before' ? 'bg-[#fafafa]' : 'bg-[#f3fbf6]'}`}>
    <div className={`text-[12px] font-semibold mb-1 ${tone === 'before' ? 'text-[#6b707b]' : 'text-[#00994d]'}`}>{label}</div>
    <div className="overflow-x-auto"><table className="w-full border-collapse text-[12px]">
      <thead><tr>{vis.cols.map((c, i) => <th key={i} className="text-left font-medium text-[#6b707b] pr-2 pb-0.5 whitespace-nowrap">{isTh ? c[0] : c[1]}</th>)}</tr></thead>
      <tbody>{vis.rows.map((r, ri) => (
        <tr key={ri}>{r.map((c, ci) => {
          const cell = typeof c === 'string' ? { v: c } : c;
          const hl = 'hl' in cell ? cell.hl : undefined;
          return <td key={ci} className={`pr-2 py-0.5 align-top break-words ${hl === 'bad' ? 'bg-[#fef8e6] shadow-[inset_0_0_0_1px_#f9e3a1] rounded-[2px]' : hl === 'good' ? 'bg-[#e6f7ee] shadow-[inset_0_0_0_1px_#b7e6cc] rounded-[2px]' : ''}`}>{cell.v === '' ? <span className="text-[#b0b4bb] italic">{isTh ? 'ว่าง' : 'blank'}</span> : cell.v}</td>;
        })}</tr>
      ))}</tbody>
    </table></div>
  </div>
);

export const LabelSchemaEditorV2: React.FC<LabelSchemaEditorV2Props> = (p) => {
  const t = (th: string, en: string) => (p.isTh ? th : en);

  const [activeId, setActiveId] = useState<string | undefined>(undefined);
  const [picked, setPicked] = useState<string | null>(null);
  const [count, setCount] = useState(0);
  const bump = () => setCount(c => c + 1);

  // screen-only state (not saved with the schema)
  const [answers, setAnswers] = useState<Record<string, 'ok' | 'wrong' | 'absent' | 'reread' | 'checked'>>({});
  const [missingAns, setMissingAns] = useState<Record<string, 'none' | 'nomatch'>>({});
  const [quirksOn, setQuirksOn] = useState<Record<string, boolean>>(() => Object.fromEntries(QUIRKS.map(q => [q.id, !!q.found])));
  const [split, setSplit] = useState<'none' | 'rule'>('rule');
  // Page-merge rules (screen-only). An empty `field` means the default invoice-number field.
  type MergeOp = 'same' | 'contains' | 'regex' | 'num';
  type MergeRuleRow = { id: number; field: string; op: MergeOp; value: string; ignoreCase: boolean; onMissing: 'join' | 'split' };
  const newMergeRule = (id: number): MergeRuleRow => ({ id, field: '', op: 'same', value: '', ignoreCase: true, onMissing: 'join' });
  const [mergeRules, setMergeRules] = useState<MergeRuleRow[]>(() => [newMergeRule(1)]);
  const [mergeEditId, setMergeEditId] = useState<number | null>(null);
  const mergeSeq = useRef(1);
  const [pdfSamples, setPdfSamples] = useState<Record<string, string>>({});
  // A sample file picked on this screen: its preview, and whether the "read it again" pass is still running.
  const [uploads, setUploads] = useState<Record<string, { url: string; name: string; kind: UploadKind; size: number; at: string; sheets?: string[]; html?: Record<string, string>; text?: string }>>({});
  const [sampleSheet, setSampleSheet] = useState('');
  const [reading, setReading] = useState<Record<string, boolean>>({});
  const [leftView, setLeftView] = useState<'file' | 'mock'>('file');
  const readTimer = useRef<number | undefined>(undefined);
  // Doc types whose schema has been generated ("start creating the schema" was pressed, or it already had fields).
  const [generated, setGenerated] = useState<Record<string, boolean>>({});
  const [datasets] = useDatasets();
  const [advOpen, setAdvOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [addKind, setAddKind] = useState<'read' | 'sum'>('read');
  const [addSection, setAddSection] = useState<Section>('Header');
  const [addName, setAddName] = useState('');
  const [addType, setAddType] = useState('string');
  const [addHint, setAddHint] = useState('');
  const [addSumCol, setAddSumCol] = useState('Quantity');
  const [addSumFilter, setAddSumFilter] = useState('');
  const [addSumOp, setAddSumOp] = useState('equals');
  const [addSumVal, setAddSumVal] = useState('');

  // field editor (side drawer) state
  const [editKey, setEditKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<{ name: string; type: string; hint: string; meaning: string; canon: string; xpath: string; ans: 'ok' | 'wrong' | 'absent' | null; section: Section }>(
    { name: '', type: 'string', hint: '', meaning: '', canon: '', xpath: '', ans: null, section: 'Header' });

  // The field waiting for "are you sure" before it is deleted.
  const [deleteTarget, setDeleteTarget] = useState<Item | null>(null);

  // The Dataset key waiting for "which part of the document" before a field is created for it.
  const [createSlot, setCreateSlot] = useState<{ key: string; column: boolean; type: string } | null>(null);
  const [createSec, setCreateSec] = useState<Section>('Header');

  const pendingAdd = useRef<{ docTypeId: string; section: Section; patch: Partial<SchemaLabel> } | null>(null);

  // Closing the editor clears everything that only lives on screen, so the next schema opens fresh.
  useEffect(() => {
    if (p.open) return;
    setEditKey(null); setPicked(null); setActiveId(undefined); setCount(0);
    (Object.values(uploads) as { url: string }[]).forEach(u => URL.revokeObjectURL(u.url));
    window.clearTimeout(readTimer.current);
    setUploads({}); setReading({}); setLeftView('file'); setGenerated({});
    setAnswers({}); setMissingAns({}); setPdfSamples({}); setAddOpen(false); setAdvOpen(false); setSplit('rule'); setMergeRules([newMergeRule(1)]); setMergeEditId(null); mergeSeq.current = 1;
    setQuirksOn(Object.fromEntries(QUIRKS.map(q => [q.id, !!q.found])));
    pendingAdd.current = null;
  }, [p.open]);

  // Keep the active tab valid: first doc type when opening, a neighbour after one is removed.
  useEffect(() => {
    if (!p.open) return;
    if (!activeId || !p.formConfigs.some(c => c.docTypeId === activeId)) {
      setActiveId(p.formConfigs[0]?.docTypeId);
      setPicked(null);
    }
  }, [p.open, p.formConfigs, activeId]);

  // A field added with "เพิ่ม field" is created empty by the parent; fill in what was typed once it exists.
  useEffect(() => {
    const pend = pendingAdd.current;
    if (!pend) return;
    const cfg = p.formConfigs.find(c => c.docTypeId === pend.docTypeId);
    const created = cfg ? [...cfg.labels].reverse().find(l => (l.section || 'Header') === pend.section && !l.name.trim()) : undefined;
    if (created) {
      pendingAdd.current = null;
      p.onUpdateLabel(pend.docTypeId, created.id, pend.patch);
      setPicked(created.id);
    }
  }, [p.formConfigs]); // eslint-disable-line react-hooks/exhaustive-deps

  const config = p.formConfigs.find(c => c.docTypeId === activeId);
  const docTypeName = (id: string) => p.docTypes.find(d => d.id === id)?.name || id;
  const method: Method = (config?.extractionMethod || 'ai') as Method;

  // Datasets that belong to a document type: by the usual id alias or by name overlap.
  function datasetsFor(docTypeId: string) {
    const name = docTypeName(docTypeId).toLowerCase();
    const alias: Record<string, string[]> = { INV: ['invoice'], PL: ['packing list'], BL: ['bill of lading'], PO: ['po/pi', 'purchase order'], PI: ['po/pi', 'proforma invoice'] };
    const want = alias[docTypeId.toUpperCase()] || [];
    return datasets.filter(d => {
      const dn = d.name.toLowerCase();
      return want.some(w => dn.includes(w)) || dn.includes(name) || name.includes(dn);
    });
  }

  // Default the Dataset to the one that belongs to the document type.
  useEffect(() => {
    if (!p.open || !config || config.datasetDefinitionId) return;
    const first = datasetsFor(config.docTypeId)[0];
    if (first) p.onUpdateDocType(config.docTypeId, { datasetDefinitionId: first.id });
  }, [p.open, config?.docTypeId, config?.datasetDefinitionId, datasets]); // eslint-disable-line react-hooks/exhaustive-deps

  const items: Item[] = useMemo(() => {
    const out: Item[] = [];
    (config?.labels || []).forEach(l => {
      const section = (l.section || 'Header') as Section;
      out.push({ label: l, section });
      (l.subLabels || []).forEach(s => out.push({ label: s, parent: l, section }));
    });
    return out;
  }, [config]);

  const enabledItems = items.filter(i => i.label.enabled !== false && i.label.type !== 'array');
  const mappedCount = enabledItems.filter(i => canonOf(i.label)).length;
  const freshCount = enabledItems.length - mappedCount;
  const unsureCount = enabledItems.filter(i => readFor(i.label).unsure && !answers[keyOf(i)]).length;
  const offCount = items.filter(i => i.label.enabled === false && i.label.type !== 'array').length;

  const have = useMemo(() => {
    const s = new Set<string>();
    enabledItems.forEach(i => { const c = canonOf(i.label); if (c && answers[keyOf(i)] !== 'absent') s.add(c); });
    return s;
  }, [enabledItems, answers]);

  // Central names of the picked Dataset the schema does not cover yet (no Dataset picked: the sketch's three).
  const pickedDs = datasets.find(d => d.id === config?.datasetDefinitionId);
  const slots = useMemo(() => {
    if (!pickedDs) return MISSING_CANONICALS.map(m => ({ key: m.canon, label: p.isTh ? m.th : m.en, column: false, type: 'string' }));
    const k = datasetKeys(pickedDs);
    const typeOf = (key: string, cols: boolean) => ((cols ? pickedDs.lineItems?.columns : pickedDs.fields) || []).find(x => x.key === key)?.type;
    return [
      ...k.header.map(key => ({ key, label: '', column: false, type: typeForDataset(typeOf(key, false)) })),
      ...k.columns.map(key => ({ key: `lineItems.${key}`, label: '', column: true, type: typeForDataset(typeOf(key, true)) })),
    ];
  }, [pickedDs, p.isTh]);
  useEffect(() => { setMissingAns({}); }, [config?.docTypeId, config?.datasetDefinitionId]);
  const coveredSlots = useMemo(() => new Set([...have].map(slotOf)), [have]);
  const missingSlots = slots.filter(s => !have.has(s.key) && !coveredSlots.has(s.key));

  const sampleFile =
    method === 'xml' ? config?.xmlSampleFileName
    : method === 'excel' ? config?.excelSampleFileName
    : (config && (config.sampleFileName || pdfSamples[config.docTypeId])) || undefined;
  const upload = config ? uploads[config.docTypeId] : undefined;
  // A doc type with no fields yet starts with a setup step: pick the Dataset, upload a sample, press "start".
  const needsSetup = !!config && config.labels.length === 0 && !generated[config.docTypeId];
  const setupPending = p.formConfigs.some(c => c.labels.length === 0 && !generated[c.docTypeId]);
  const anyReading = Object.values(reading).some(Boolean);
  const saveBlocked = p.formConfigs.length === 0 || setupPending || anyReading;
  const candidates = config ? datasetsFor(config.docTypeId) : [];
  const datasetName = datasets.find(d => d.id === config?.datasetDefinitionId)?.name;
  const isReading = !!(config && reading[config.docTypeId]);
  const ext = upload ? KIND_BADGE[upload.kind] : method === 'xml' ? 'XML' : method === 'excel' ? 'XLSX' : 'PDF';
  const allowedMethods = methodsFor(upload?.kind);

  // Keep a picked file for preview (before or after the schema is read). Returns false when the type is not accepted.
  const stashUpload = (docTypeId: string, f: File): boolean => {
    const kind = kindOfFile(f.name);
    if (!kind) {
      message.error(t('รองรับเฉพาะไฟล์ jpg, png, pdf, xml, xls และ xlsx', 'Only jpg, png, pdf, xml, xls and xlsx files are accepted'));
      return false;
    }
    const now = new Date();
    setUploads(prev => {
      if (prev[docTypeId]) URL.revokeObjectURL(prev[docTypeId].url);
      return { ...prev, [docTypeId]: { url: URL.createObjectURL(f), name: f.name, kind, size: f.size, at: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}` } };
    });
    setPdfSamples(prev => ({ ...prev, [docTypeId]: f.name }));
    setLeftView('file'); setSampleSheet('');
    // the file decides how it can be read: images and PDFs by AI, Excel by cells (or AI), XML by paths
    p.onUpdateDocType(docTypeId, {
      extractionMethod: defaultMethodFor(kind),
      ...(kind === 'xml' ? { xmlSampleFileName: f.name } : kind === 'xlsx' ? { excelSampleFileName: f.name } : { sampleFileName: f.name }),
    });
    const patch = (extra: object) => setUploads(prev => (prev[docTypeId]?.name === f.name ? { ...prev, [docTypeId]: { ...prev[docTypeId], ...extra } } : prev));
    if (kind === 'xml') {
      f.text().then(txt => patch({ text: txt.slice(0, 30000) })).catch(() => undefined);
    } else if (kind === 'xlsx') {
      import('xlsx').then(async XLSX => {
        const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
        const names = wb.SheetNames.slice(0, 12);
        const html: Record<string, string> = {};
        names.forEach(n => {
          const ws = wb.Sheets[n];
          const r = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
          const cut = { ...ws, '!ref': XLSX.utils.encode_range({ s: r.s, e: { r: Math.min(r.e.r, 59), c: Math.min(r.e.c, 25) } }) };
          html[n] = XLSX.utils.sheet_to_html(cut);
        });
        patch({ sheets: names, html });
        setSampleSheet(names[0] || '');
      }).catch(() => message.error(t('อ่านไฟล์ Excel นี้ไม่ได้', 'This Excel file could not be read')));
    }
    return true;
  };

  // "Read" the sample and rebuild the field list from what it finds.
  // (The prototype does not OCR the file; what is found is guessed from the file name, see proposeLabels.)
  const startRead = (docTypeId: string, fileName: string) => {
    setGenerated(g => ({ ...g, [docTypeId]: true }));
    setReading(r => ({ ...r, [docTypeId]: true }));
    setEditKey(null); setPicked(null); setAddOpen(false);
    window.clearTimeout(readTimer.current);
    readTimer.current = window.setTimeout(() => {
      const labels = proposeLabels(fileName);
      p.onUpdateDocType(docTypeId, { sampleFileName: fileName, labels });
      setAnswers({}); setMissingAns({});
      setReading(r => ({ ...r, [docTypeId]: false }));
      message.success(t(`อ่านไฟล์แล้ว พบ ${labels.length} สคีมา`, `Read the file: found ${labels.length} schemas`));
      bump();
    }, 1800);
  };

  // Changing the sample of a schema that is already generated: preview it and read it again straight away.
  const readNewSample = (docTypeId: string, f: File) => { if (stashUpload(docTypeId, f)) startRead(docTypeId, f.name); };

  const pickSample = () => {
    if (!config) return;
    bump();
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = ACCEPT;
    input.onchange = (e: any) => {
      const f: File | undefined = e.target.files?.[0];
      if (!f) return;
      if (needsSetup) stashUpload(config.docTypeId, f); else readNewSample(config.docTypeId, f);
    };
    input.click();
  };

  const update = (it: Item, upd: Partial<SchemaLabel>) => {
    if (!config) return;
    if (it.parent) p.onUpdateSub(config.docTypeId, it.parent.id, it.label.id, upd);
    else p.onUpdateLabel(config.docTypeId, it.label.id, upd);
  };

  /* ---- field editor ---- */
  const editing = editKey ? items.find(i => keyOf(i) === editKey) : undefined;
  const openEditor = (it: Item) => {
    const r = readFor(it.label);
    setDraft({
      name: it.label.name, type: it.label.type || 'string', hint: it.label.aiPrompt || '', meaning: it.label.friendlyName || '',
      canon: canonOf(it.label) || '', xpath: (method === 'xml' ? it.label.xmlPath : it.label.excelCellRef) || '', ans: null, section: it.section
    });
    void r;
    setEditKey(keyOf(it));
    setPicked(keyOf(it));
  };
  const applyEditor = () => {
    if (!editing) return;
    const upd: Partial<SchemaLabel> = { name: draft.name, type: draft.type, aiPrompt: draft.hint, friendlyName: draft.meaning, canonical: draft.canon };
    if (draft.type === 'array' && !editing.label.subLabels) upd.subLabels = [];
    if (!editing.parent && draft.section !== editing.section) upd.section = draft.section;
    if (method === 'xml') upd.xmlPath = draft.xpath; else if (method === 'excel') upd.excelCellRef = draft.xpath;
    update(editing, upd);
    if (draft.ans) setAnswers(a => ({ ...a, [editKey as string]: draft.ans === 'wrong' ? 'reread' : draft.ans === 'ok' ? 'checked' : 'absent' }));
    bump();
    setEditKey(null);
  };

  /* ---- central names the schema lacks ---- */
  // "Yes, look again": map the Dataset key onto a schema field that reads the same thing, if there is one.
  const lookAgain = (slot: { key: string; column: boolean }) => {
    const free = enabledItems.filter(i => (i.section === 'Description') === slot.column && !(i.label.canonical && slots.some(s => s.key === slotOf(i.label.canonical as string))));
    const id = findFieldFor(slot.key, free.map(i => ({ id: keyOf(i), name: i.label.name })));
    const hit = id ? free.find(i => keyOf(i) === id) : undefined;
    if (hit) {
      update(hit, { canonical: slot.key });
      message.success(t(`ใส่ ${slot.key} ให้สคีมา "${hit.label.name}" แล้ว`, `Mapped ${slot.key} to the schema "${hit.label.name}"`));
    } else setMissingAns(a => ({ ...a, [slot.key]: 'nomatch' }));
    bump();
  };
  // "Create schema with this dataset": add a field for the Dataset key, so it leaves the list.
  const createFromDataset = (slot: { key: string; column: boolean; type: string }, section: Section) => {
    if (!config) return;
    pendingAdd.current = { docTypeId: config.docTypeId, section, patch: { name: slot.key.split('.').pop() || slot.key, type: slot.type, canonical: slot.key, aiPrompt: '' } };
    p.onAddLabel(config.docTypeId, section);
    bump();
  };

  /* ---- add field ---- */
  const submitAdd = () => {
    if (!config) return;
    let patch: Partial<SchemaLabel>;
    if (addKind === 'sum') {
      const fv = addSumFilter ? addSumVal.trim() : '';
      const rows = fv ? `only rows where Unit ${addSumOp === 'equals' ? 'equals' : 'contains'} "${fv}"` : 'all rows';
      patch = { name: `Total ${addSumCol}${fv ? ` (${fv})` : ''}`, type: addSumCol === 'Quantity' ? 'number' : 'decimal', aiPrompt: `Sum of column ${addSumCol} in the line-item table, ${rows}` };
    }
    else patch = { name: addName.trim() || 'New field', type: addType, aiPrompt: addHint.trim() };
    const section: Section = addKind === 'sum' ? 'Footer' : addSection;
    pendingAdd.current = { docTypeId: config.docTypeId, section, patch };
    p.onAddLabel(config.docTypeId, section);
    setAddName(''); setAddHint(''); setAddOpen(false); bump();
  };

  const confirmDelete = () => {
    const it = deleteTarget;
    if (!it || !config) { setDeleteTarget(null); return; }
    if (it.parent) p.onRemoveSub(config.docTypeId, it.parent.id, it.label.id); else p.onRemoveLabel(config.docTypeId, it.label.id);
    if (editKey === keyOf(it)) setEditKey(null);
    if (picked === keyOf(it) || (picked || '').startsWith(`${it.label.id}/`)) setPicked(null);
    setDeleteTarget(null);
    bump();
  };

  const attachOn = !!quirksOn.attach && split === 'rule';
  const paperPick = (k: string) => setPicked(k);

  /* ---- field table ---- */
  const renderRows = (section: Section) => {
    const rows = items.filter(i => i.section === section);
    return rows.map(it => {
      const l = it.label;
      const isArr = l.type === 'array';
      const read = readFor(l);
      const key = keyOf(it);
      const ans = answers[key];
      const off = l.enabled === false;
      const canon = canonOf(l);
      const sel = picked === key;
      const idAttr = `pick-${key.replace('/', '-')}`;
      return (
        <tr key={key} className={sel ? 'bg-[#e6edfe]' : ''}>
          <td className="py-2.5 px-2 border-b border-[#f0f0f0] align-top" style={off ? { opacity: .4 } : undefined}>
            <label htmlFor={idAttr} className={`cursor-pointer flex flex-col ${it.parent ? 'pl-4' : ''}`}>
              <input type="radio" name="v2-pick" id={idAttr} className="absolute opacity-0 pointer-events-none" checked={sel} onChange={() => setPicked(key)} />
              <b className="font-medium">{l.name || t('(ยังไม่ตั้งชื่อ)', '(unnamed)')}</b>
              <span className="text-[12.5px] text-[#6b707b]">{isArr ? t('ตาราง', 'table') : t(`พิมพ์ว่า ${read.printed}`, `printed as ${read.printed}`)}</span>
            </label>
          </td>
          <td className="py-2.5 px-2 border-b border-[#f0f0f0] align-top" style={off ? { opacity: .4 } : undefined}>
            {isArr ? <span className="text-[#6b707b] text-[12.5px]">{t(`${l.subLabels?.length || 0} คอลัมน์`, `${l.subLabels?.length || 0} columns`)}</span> : (
              <>
                <span className="font-mono text-[12.5px]">{ans === 'absent' ? <span className="text-[#6b707b]">{t('ไม่มีในเอกสารนี้', 'not on this document')}</span> : read.value}</span>
                {ans === 'reread' && <> <Tag tone="blue">{t('อ่านตัวอย่างใหม่แล้ว', 'sample re-read')}</Tag></>}
                {ans === 'checked' && <> <Tag tone="ok">{t('ตรวจแล้ว', 'checked')}</Tag></>}
                {!ans && read.unsure && <> <Tag tone="warn">{t('ไม่แน่ใจ ช่วยตรวจ', 'unsure, please check')}</Tag></>}
              </>
            )}
          </td>
          <td className="py-2.5 px-2 border-b border-[#f0f0f0] align-top" style={off ? { opacity: .4 } : undefined}>
            {isArr ? null : canon
              ? <span className="font-mono text-[12.5px]">{canon}</span>
              : <><Tag tone="warn">{t('ยังไม่ได้จับคู่', 'not matched yet')}</Tag><div className="text-[12.5px] text-[#6b707b]">{t('เก็บค่านี้ไว้ได้ แต่กฎเทียบข้อมูลจะยังไม่ใช้', 'The value is kept, but compare rules will not use it yet')}</div></>}
          </td>
          <td className="py-2.5 px-2 border-b border-[#f0f0f0] align-top" style={off ? { opacity: .4 } : undefined}>
            {p.isTh ? TYPE_NAMES[l.type || 'string']?.th : TYPE_NAMES[l.type || 'string']?.en}
          </td>
          {method !== 'ai' && (
            <td className="py-2.5 px-2 border-b border-[#f0f0f0] align-top" style={off ? { opacity: .4 } : undefined}>
              {isArr ? null : (
                <input
                  value={(method === 'xml' ? l.xmlPath : l.excelCellRef) || ''}
                  onChange={e => { update(it, method === 'xml' ? { xmlPath: e.target.value } : { excelCellRef: e.target.value }); bump(); }}
                  placeholder={method === 'xml' ? '/Invoice/Header/InvoiceNo' : 'Sheet1!B4'}
                  aria-label={method === 'xml' ? t('path ใน XML', 'Path in XML') : t('ช่องใน Excel', 'Cell in Excel')}
                  className={`${inputCls} font-mono w-[150px] !min-h-[28px] text-xs`}
                />
              )}
            </td>
          )}
          <td className="py-2.5 px-2 border-b border-[#f0f0f0] align-middle whitespace-nowrap">
            <div className="flex items-center justify-end gap-1">
              {isArr
                ? <span className="w-9 shrink-0" aria-hidden="true" />
                : (
                  <Tooltip title={off ? t('เปิดการอ่านค่านี้', 'Switch on: read this value') : t('ปิดการอ่านค่านี้', 'Switch off: do not read this value')}>
                    <input type="checkbox" className={swCls} checked={!off} aria-label={t(`อ่าน ${l.name}`, `Read ${l.name}`)}
                      onChange={e => { update(it, { enabled: e.target.checked }); bump(); }} />
                  </Tooltip>
                )}
              {isArr && config && (
                <Tooltip title={t('เพิ่มคอลัมน์ย่อย', 'Add a column')}>
                  <button type="button" className={iconBtn} aria-label={t('เพิ่มคอลัมน์ย่อย', 'Add a column')}
                    onClick={() => { p.onAddSub(config.docTypeId, l.id); bump(); }}><Plus size={16} /></button>
                </Tooltip>
              )}
              <Tooltip title={t('แก้ไข', 'Edit')}>
                <button type="button" className={iconBtn} aria-label={t(`แก้ไข ${l.name}`, `Edit ${l.name}`)} onClick={() => openEditor(it)}><Pencil size={16} /></button>
              </Tooltip>
              <Tooltip title={t('ลบ', 'Delete')}>
                <button type="button" className={`${iconBtn} hover:!text-[#f04542] hover:!bg-[#fde8e7]`} aria-label={t(`ลบ ${l.name}`, `Delete ${l.name}`)}
                  onClick={() => setDeleteTarget(it)}><Trash2 size={16} /></button>
              </Tooltip>
            </div>
          </td>
        </tr>
      );
    });
  };

  // Switch the schema's one document type. Fields already read for the old type are dropped, so ask first.
  const changeDocType = (id: string) => {
    if (config && id === config.docTypeId) return;
    const apply = () => {
      (Object.values(uploads) as { url: string }[]).forEach(u => URL.revokeObjectURL(u.url));
      window.clearTimeout(readTimer.current);
      setUploads({}); setReading({}); setGenerated({}); setAnswers({}); setMissingAns({}); setPdfSamples({});
      setEditKey(null); setPicked(null); setAddOpen(false);
      p.onSetDocType(id); bump();
    };
    if (config && config.labels.length > 0) {
      Modal.confirm({
        title: t('เปลี่ยนประเภทเอกสาร?', 'Change the document type?'),
        content: t('สคีมาที่ตั้งไว้ของประเภทเอกสารเดิมจะถูกล้าง ต้องอัปโหลดไฟล์ตัวอย่างและเริ่มสร้างสคีมาใหม่', 'The schemas set for the current document type are cleared; you upload a sample and start the schema again.'),
        okText: t('เปลี่ยน', 'Change'), cancelText: t('ยกเลิก', 'Cancel'), centered: true, zIndex: 2200, onOk: apply,
      });
    } else apply();
  };

  const colSpan = method === 'ai' ? 5 : 6;
  const titleText = p.isEditing ? t('ตั้งค่า Label schema ของคุณ', 'Configure Your Label Schema') : t('สร้างสคีมาใหม่ในระบบ', 'Create New Label Schema');
  const mergeField = enabledItems.find(i => canonOf(i.label) === 'invoiceNo')?.label.name || t('เลขที่ใบกำกับสินค้า', 'Invoice number');

  return (
    <>
      <Drawer
        open={p.open}
        onClose={p.onClose}
        size="100vw"
        placement="right"
        closeIcon={false}
        destroyOnHidden
        title={
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 font-sans">
            <span className="font-semibold text-base text-[#1f5df9]">BizX</span>
            <span className="text-[13px] text-[#6b707b] font-normal">{t('ตั้งค่า', 'Settings')} / Label Schema / <b className="text-[#010819] font-medium">{p.formName || titleText}</b></span>
            <Tag tone="blue">UI v2</Tag>
          </div>
        }
        extra={<button onClick={p.onClose} className="p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 rounded-lg border-none bg-transparent cursor-pointer" aria-label={t('ปิด', 'Close')}><X size={20} /></button>}
        styles={{ body: { padding: 0, background: '#fafafa' } }}
        footer={
          <div className="flex items-center justify-between gap-3 px-2 py-1">
            <span className="text-xs font-semibold text-[#a0a3ac]">{t('ค่าบนเอกสารตัวอย่างเป็นตัวอย่างสมมติ ระบบจริงจะอ่านจากไฟล์ที่อัปโหลด', 'Values on the sample are made up; the real system reads the uploaded file.')}</span>
            <div className="flex gap-3">
              <Button onClick={p.onClose} className="text-slate-500 font-bold px-6 rounded-[4px] border border-slate-200 text-xs uppercase tracking-wider h-[40px]">{t('ยกเลิก', 'Cancel')}</Button>
              <Tooltip title={saveBlocked ? t('เลือก Dataset อัปโหลดไฟล์ตัวอย่าง แล้วกด "เริ่มสร้างสคีมา" ก่อน จึงบันทึกได้', 'Pick a Dataset, upload a sample and press "Start creating the schema" before saving') : ''}><span><Button onClick={p.onSave} disabled={saveBlocked} type="primary" className="bg-[#1f5df9] hover:!bg-[#104BE3] text-white font-black px-6 rounded-[4px] border-none text-xs uppercase tracking-wider h-[40px]">{t('บันทึก Template', 'Save Template')}</Button></span></Tooltip>
            </div>
          </div>
        }
      >
        <div className="w-full px-6 pt-5 pb-14 flex flex-col gap-4 font-sans text-sm leading-[1.6] text-[#010819]">
          <header className="flex flex-col gap-2.5">
            <h1 className="text-xl font-semibold leading-snug m-0">{t('ตั้งค่าแบบฟอร์มเอกสาร: บอกระบบว่าต้องดึงข้อมูลอะไร', 'Document template: tell the system what to pull out')}</h1>
            <p className="text-[#6b707b] max-w-[78ch] m-0">{t('แบบฟอร์มหนึ่งใช้กับเอกสารที่หน้าตาเหมือนกัน ทำตามนี้ แล้วกดบันทึก (ค่าและชื่อบริษัทในหน้านี้เป็นตัวอย่างสมมติ)', 'One template fits documents that look the same. Follow these steps, then save (values and company names here are made up).')}</p>
            <ol className="flex flex-wrap gap-2 list-none p-0 m-0">
              {[t('ตั้งชื่อและเลือกประเภทเอกสาร', 'Name it and pick the document type'), t('อัปโหลดเอกสารตัวอย่าง ระบบเดาว่าต้องดึงข้อมูลอะไร', 'Upload a sample; the system guesses what to pull out'), t('ตรวจสคีมาที่อ่านได้ แก้เฉพาะที่ผิด', 'Check what it read, fix only what is wrong')].map((label, i) => (
                <li key={i} className="flex items-center gap-2 border border-[#f0f0f0] rounded-[6px] bg-white px-3 py-1.5 text-[13px]">
                  <span className="shrink-0 w-5 h-5 rounded-full bg-[#e6edfe] text-[#1f5df9] text-[12px] font-semibold inline-flex items-center justify-center">{i + 1}</span>{label}
                </li>
              ))}
            </ol>
          </header>

          {p.errorMsg && (
            <div className="p-3.5 bg-red-50 text-rose-600 rounded-xl text-xs font-bold flex items-center gap-2 border border-red-100"><AlertCircle size={15} /><span>{p.errorMsg}</span></div>
          )}

          <div className="bg-white border border-[#f0f0f0] rounded-lg p-5 flex flex-col gap-4 min-w-0">
            {/* name / teams / doc types */}
            <div className="flex flex-wrap gap-3 items-start justify-between">
              <div className="flex flex-col gap-1">
                <label className="flex flex-wrap gap-2 items-center">{t('ชื่อแบบฟอร์ม', 'Template name')} <span className="text-rose-500">*</span>
                  <input type="text" value={p.formName} maxLength={200} onChange={e => { p.setFormName(e.target.value); }} onBlur={bump}
                    placeholder={t('เช่น ใบกำกับสินค้าผู้ขาย A', 'e.g. Seller A invoice')} className={`${inputCls} min-w-[260px]`} />
                </label>
                <p className="text-[12.5px] text-[#6b707b] m-0">
                  {config ? t(`ประเภทเอกสาร ${docTypeName(config.docTypeId)} · ${datasetName ? `ข้อมูลกลางจาก Dataset "${datasetName}"` : 'ยังไม่ได้เลือก Dataset'}`, `Document type ${docTypeName(config.docTypeId)} · ${datasetName ? `central names from the Dataset "${datasetName}"` : 'no Dataset picked yet'}`) : t('ยังไม่ได้เลือกประเภทเอกสาร', 'No document type yet')}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[12.5px] text-[#6b707b]">{t('ประเภทเอกสาร', 'Document type')} <span className="text-rose-500">*</span></span>
              <Select
                className="w-72"
                size="middle"
                showSearch
                optionFilterProp="label"
                placeholder={t('เลือกประเภทเอกสาร', 'Select Document Type')}
                value={config?.docTypeId}
                options={p.docTypes.map(d => ({ label: `[${d.id}] ${d.name}`, value: d.id }))}
                onChange={(v: string) => changeDocType(v)}
              />
              <span className="text-[12.5px] text-[#a0a3ac]">{t('แบบฟอร์มหนึ่งใช้ได้กับเอกสารประเภทเดียว', 'One template covers one document type')}</span>
            </div>

            {!config ? (
              <div className="py-14 text-center text-[#a0a3ac] text-[13px]">{t('เลือกประเภทเอกสารด้านบนเพื่อเริ่มกำหนดสคีมา', 'Pick a document type above to start defining schemas.')}</div>
            ) : needsSetup ? (
              <div className="flex flex-col gap-4 border border-[#e5e7eb] rounded-[8px] bg-[#fafafa] px-4 py-4" aria-label={t('เตรียมสร้างสคีมา', 'Set up the schema')}>
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium">{t('1. เลือก Dataset (ชุดข้อมูลกลางที่ใช้เป็นหัวข้อมาตรฐาน)', '1. Pick the Dataset (the standard set of data names to use)')} {candidates.length > 0 && <span className="text-rose-500">*</span>}</span>
                  <Select
                    className="w-80"
                    size="middle"
                    showSearch
                    allowClear={candidates.length === 0}
                    value={config.datasetDefinitionId}
                    placeholder={t('เลือก Dataset', 'Pick a Dataset')}
                    optionFilterProp="label"
                    options={(candidates.length > 1 ? candidates : datasets).map(d => ({ value: d.id, label: d.name }))}
                    disabled={candidates.length === 1}
                    onChange={v => p.onUpdateDocType(config.docTypeId, { datasetDefinitionId: v })}
                  />
                  <span className="text-[12.5px] text-[#6b707b]">
                    {candidates.length === 1 && t(`ตั้งให้ตามประเภทเอกสาร ${docTypeName(config.docTypeId)} แล้ว (มี Dataset ที่เกี่ยวข้องอันเดียว)`, `Set from the document type ${docTypeName(config.docTypeId)} (it has one related Dataset)`)}
                    {candidates.length > 1 && t(`มี ${candidates.length} Dataset ที่เกี่ยวข้องกับ ${docTypeName(config.docTypeId)} เลือกได้ ตั้งตัวแรกไว้ให้ก่อน`, `${candidates.length} Datasets relate to ${docTypeName(config.docTypeId)}; pick one (the first is preset)`)}
                    {candidates.length === 0 && t('ไม่มี Dataset ที่ตรงกับประเภทเอกสารนี้ เลือกเองได้ หรือเว้นไว้เพื่อใช้ชื่อตามที่ระบบอ่านได้', 'No Dataset matches this document type. Pick one, or leave it empty to keep the names as read.')}
                  </span>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium">{t('2. อัปโหลดไฟล์เอกสารตัวอย่าง', '2. Upload a sample document')} <span className="text-rose-500">*</span></span>
                  <div className="flex flex-wrap items-center gap-3 px-3.5 py-3 border border-dashed border-[#d9d9d9] rounded-[6px] bg-white">
                    {upload ? (
                      <>
                        <span className="flex items-center gap-2 font-medium">
                          <span className="text-[10px] font-semibold text-[#f04542] border border-[#f8c4c3] bg-[#fde8e7] rounded-[3px] px-1">{KIND_BADGE[upload.kind]}</span>
                          {upload.name}
                        </span>
                        <span className="text-[#6b707b] text-[12.5px]">{(upload.size / 1024).toFixed(0)} KB</span>
                        <button type="button" className={`${btnSmall} !h-[32px]`} onClick={pickSample}><Upload size={12} className="inline mr-1 -mt-0.5" />{t('เปลี่ยนไฟล์', 'Change file')}</button>
                      </>
                    ) : (
                      <>
                        <button type="button" className={`${btnSmall} !h-[32px]`} onClick={pickSample}><Upload size={12} className="inline mr-1 -mt-0.5" />{t('เลือกไฟล์ตัวอย่าง', 'Choose a sample file')}</button>
                        <span className="text-[12.5px] text-[#6b707b]">{t('รองรับ jpg, png, pdf, xml, xls, xlsx (ต้องมี) ระบบจะอ่านไฟล์นี้เพื่อเสนอสคีมาให้', 'jpg, png, pdf, xml, xls or xlsx (required). The system reads it to propose what to pull out.')}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="primary"
                    disabled={!upload || (candidates.length > 0 && !config.datasetDefinitionId)}
                    onClick={() => upload && startRead(config.docTypeId, upload.name)}
                    className="bg-[#1f5df9] hover:!bg-[#104BE3] text-white font-bold rounded-[4px] border-none text-[13px] h-[32px] px-4"
                  >{t('เริ่มให้ระบบอ่าน', 'Start reading')}</Button>
                  <span className="text-[12.5px] text-[#6b707b]">{t('ปุ่ม "บันทึก" จะกดได้หลังระบบอ่านไฟล์ตัวอย่างแล้ว', 'The "Save" button works once the system has read the sample.')}</span>
                </div>
              </div>
            ) : (
              <>
                {/* sample file */}
                <div className="flex flex-wrap gap-x-6 gap-y-2.5 items-center px-3.5 py-3 border border-dashed border-[#d9d9d9] rounded-[6px]">
                  <span className="flex items-center gap-2 font-medium">
                    <span className="text-[10px] font-semibold text-[#f04542] border border-[#f8c4c3] bg-[#fde8e7] rounded-[3px] px-1">{ext}</span>
                    {(upload ? upload.name : sampleFile) || (method === 'ai' ? 'invoice-northwind-0042.pdf' : method === 'xml' ? 'invoice-northwind-0042.xml' : 'invoice-northwind-0042.xlsx')}
                  </span>
                  <span className="text-[#6b707b] text-[12.5px]">{upload ? t(`${(upload.size / 1024).toFixed(0)} KB · อัปโหลดเมื่อ ${upload.at}`, `${(upload.size / 1024).toFixed(0)} KB · uploaded ${upload.at}`) : t('2 หน้า · อัปโหลดเมื่อ 10:42', '2 pages · uploaded 10:42')}</span>
                  <button type="button" className={btnSmall} onClick={pickSample}><Upload size={12} className="inline mr-1 -mt-0.5" />{t('เปลี่ยนไฟล์ตัวอย่าง', 'Change sample file')}</button>
                  <span className="text-[#6b707b] text-[12.5px]">{upload
                      ? t('เปลี่ยนไฟล์แล้วระบบจะอ่านใหม่ และสร้างสคีมาทางขวาให้ใหม่', 'Changing the file makes the system read it again and rebuild the list on the right.')
                      : t('เอกสารตัวอย่างใช้ตอนตั้งค่าเท่านั้น ระบบเก็บไว้ให้เปิดดูภายหลังได้', 'The sample is only used for setup; it is kept so you can open it later.')}</span>
                </div>

                {/* method */}
                <div className="flex flex-wrap gap-x-4 gap-y-1.5 items-center" role="radiogroup" aria-label={t('ระบบอ่านไฟล์แบบไหน', 'How the system reads the file')}>
                  <span className="text-[12.5px]">{t('ให้ระบบอ่านไฟล์ด้วยวิธี', 'The system reads the file by')}</span>
                  {(['ai', 'excel', 'xml'] as Method[]).map(m => (
                    <label key={m} className={`inline-flex gap-1.5 items-center ${allowedMethods.includes(m) ? 'cursor-pointer' : 'cursor-not-allowed opacity-45'}`} title={allowedMethods.includes(m) ? undefined : t('ไฟล์ตัวอย่างชนิดนี้อ่านด้วยวิธีนี้ไม่ได้', 'This kind of sample file cannot be read this way')}>
                      <input type="radio" name="v2-method" checked={method === m} disabled={!allowedMethods.includes(m)} onChange={() => { p.onUpdateDocType(config.docTypeId, { extractionMethod: m }); bump(); }} />
                      {p.isTh ? METHOD_LABEL[m].th : METHOD_LABEL[m].en}
                    </label>
                  ))}
                </div>
                {method === 'excel' && (
                  <div className="border border-[#cddbfe] bg-[#fbfcff] rounded-[6px] px-3.5 py-2.5 flex flex-col gap-2">
                    <strong>Excel</strong>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 items-center">
                      <label className="flex gap-1.5 items-center">{t('วิธีอ่าน', 'How to read')}
                        <select className={inputCls} value={config.xlsxReadMode || ''} onChange={e => { p.onUpdateDocType(config.docTypeId, { xlsxReadMode: e.target.value }); bump(); }}>
                          <option value="">{t('ค่าเริ่มต้นของระบบ', 'System default')}</option>
                          <option value="markdown">{t('AI อ่านตาราง (markdown)', 'AI reads a table (markdown)')}</option>
                          <option value="cells">{t('อ่านตามช่องที่กำหนด', 'Read the cells I set')}</option>
                          <option value="ocr">{t('OCR เหมือน PDF', 'OCR like a PDF')}</option>
                        </select>
                      </label>
                      <label className="flex gap-1.5 items-center"><input type="checkbox" checked={!!config.xlsxAllSheets} onChange={e => { p.onUpdateDocType(config.docTypeId, { xlsxAllSheets: e.target.checked }); bump(); }} /> {t('อ่านทุก sheet', 'Read every sheet')}</label>
                      <label className="flex gap-1.5 items-center">{t('sheet ตัวอย่าง', 'Sample sheet')}
                        <select className={inputCls} value={sampleSheet || upload?.sheets?.[0] || 'Invoice'} onChange={e => setSampleSheet(e.target.value)}>
                          {(upload?.sheets && upload.sheets.length ? upload.sheets : ['Invoice', 'Packing']).map(n => <option key={n} value={n}>{n}</option>)}
                        </select>
                      </label>
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-2 items-center">
                      <label className="flex gap-1.5 items-center">{t('AI อ่านเฉพาะคอลัมน์', 'Columns the AI reads')}
                        <input className={`${inputCls} w-[280px]`} disabled value={(config.markdownColumns || []).join(', ')} placeholder={t('เช่น ITEM, DESCRIPTION, QTY', 'e.g. ITEM, DESCRIPTION, QTY')} />
                      </label>
                      <label className="flex gap-1.5 items-center">{t('อ่านทีละ', 'Read')}
                        <input className={`${inputCls} w-[100px]`} disabled value={config.markdownRowsPerPart ?? 120} readOnly />
                        {t('แถวต่อรอบ', 'rows per pass')}
                      </label>
                      <Tag>{t('ตอนนี้ตั้งได้ทาง API เท่านั้น', 'Can only be set through the API for now')}</Tag>
                    </div>
                    <p className="text-[12.5px] text-[#6b707b] m-0">
                      {(config.xlsxReadMode || '') === 'cells'
                        ? t('อ่านตามช่องที่กำหนด: ตารางสคีมาด้านล่างได้คอลัมน์ "ช่องใน Excel" กดช่องในตัวอย่างเพื่อเลือก (xlsxRef) ปุ่ม "AI ช่วยหาช่อง" เติมเฉพาะช่องที่ว่าง และตารางสินค้าตั้งคอลัมน์ key, เงื่อนไขหยุดอ่าน (xlsxStopWhen) และส่วนของสคีมา (xlsxPart) ได้ใน drawer', 'Read the cells I set: the schema table below gets an "Excel cell" column; click a cell in the sample to pick it (xlsxRef). "AI find cells" fills only the empty ones, and for the item table the key column, the stop condition (xlsxStopWhen) and the schema part (xlsxPart) are set in the drawer.')
                        : (config.xlsxReadMode || '') === 'markdown'
                          ? t('AI อ่านตาราง (markdown): ส่งตารางให้ AI อ่านเป็น markdown เหมาะกับไฟล์ที่ตารางซับซ้อน ไม่ต้องกำหนดช่อง', 'AI reads a table (markdown): the sheet is sent to the AI as markdown, good for complex tables; no cells to set.')
                          : (config.xlsxReadMode || '') === 'ocr'
                            ? t('OCR เหมือน PDF: แปลงชีตเป็นภาพแล้วอ่านเหมือนเอกสารทั่วไป', 'OCR like a PDF: the sheet is turned into an image and read like any document.')
                            : t('ค่าเริ่มต้นของระบบ: ระบบเลือกวิธีอ่านให้เองตามลักษณะไฟล์', 'System default: the system picks how to read it from the file.')}
                    </p>
                  </div>
                )}
                {method === 'xml' && (
                  <div className="border border-[#cddbfe] bg-[#fbfcff] rounded-[6px] px-3.5 py-2.5 flex flex-col gap-1.5">
                    <strong>XML</strong>
                    <p className="text-[12.5px] text-[#6b707b] m-0">{t('ตารางสคีมาด้านล่างมีคอลัมน์ "path ใน XML" ให้กรอกเส้นทางของแต่ละค่า เส้นทางนี้ยังไม่ได้ออกแบบละเอียด', 'The schema table below has a "Path in XML" column for each value. This path is not designed in detail yet.')}</p>
                  </div>
                )}

                {/* summary */}
                <div className="bg-[#e6edfe] border border-[#cddbfe] rounded-[6px] px-3.5 py-[9px]">
                  {t('ระบบอ่านเอกสารตัวอย่างแล้ว พบข้อมูลที่ดึงได้', 'The system read the sample and found')} <strong>{enabledItems.length + offCount}</strong> {t('สคีมา', 'schemas')}
                  {' '}{t('วิธีตรวจ: กดชื่อสคีมาเพื่อดูว่าอ่านมาจากตรงไหนของเอกสาร ถ้าค่าไม่ถูกกด "แก้" ถ้าไม่ต้องการสคีมาไหนให้ปิดสวิตช์', 'How to check: press a schema to see where it was read; press "Edit" if the value is wrong; switch it off if you do not need it.')}
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="text-[#6b707b]">{t('สรุปผล', 'Summary')}</span>
                  <Tag tone="ok">{t('พร้อมใช้', 'ready')} {mappedCount}</Tag>
                  <Tag tone="warn">{t('ยังไม่ได้จับคู่กับ Dataset', 'not matched to the Dataset')} {freshCount}</Tag>
                  {unsureCount > 0 && <Tag tone="warn">{t('ไม่แน่ใจ', 'unsure')} {unsureCount}</Tag>}
                  <Tag>{t('ปิดอยู่', 'off')} {offCount}</Tag>
                </div>
                {freshCount > 0 && <p className="text-[12.5px] text-[#6b707b] m-0">{t(`สคีมาที่ "ยังไม่ได้จับคู่กับ Dataset" (${freshCount}) ยังบันทึกได้ แต่กฎเทียบข้อมูลจะยังไม่ใช้ค่านั้น ถ้าต้องใช้ ให้กด "แก้" แล้วเลือกข้อมูลกลางที่ตรงกัน`, `Schemas "not matched to the Dataset" (${freshCount}) can still be saved, but compare rules will not use them yet. If you need them, press "Edit" and pick the matching shared item.`)}</p>}

                {/* sample | fields */}
                <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)] gap-5 items-start">
                  <div className="xl:sticky xl:top-3 flex flex-col gap-2 min-w-0">
                    {upload && (
                      <div className="flex items-center gap-1" role="tablist" aria-label={t('มุมมองเอกสาร', 'Document view')}>
                        {([['file', t('ไฟล์ที่อัปโหลด', 'Uploaded file')], ['mock', t('ตัวอย่างจำลอง (ดูตำแหน่งที่อ่าน)', 'Mock view (see where it reads)')]] as const).map(([k, label]) => (
                          <button key={k} type="button" role="tab" aria-selected={leftView === k} onClick={() => setLeftView(k)}
                            className={`h-[28px] px-3 text-[12.5px] rounded-[6px] border cursor-pointer ${leftView === k ? 'bg-[#e6edfe] border-[#1f5df9] text-[#1f5df9] font-medium' : 'bg-white border-[#d9d9d9] text-[#010819]'}`}>{label}</button>
                        ))}
                      </div>
                    )}
                    {upload && leftView === 'file' ? (
                      <div className="relative bg-white border border-[#d9d9d9] rounded-[4px] overflow-hidden min-h-[420px]">
                        {upload.kind === 'image' && <img src={upload.url} alt={upload.name} className="w-full h-auto block" />}
                        {upload.kind === 'pdf' && <iframe title={upload.name} src={`${upload.url}#toolbar=0&navpanes=0`} className="w-full h-[640px] border-0 block" />}
                        {upload.kind === 'xlsx' && (
                          <div className="flex flex-col">
                            {upload.sheets && upload.sheets.length > 1 && (
                              <div className="flex flex-wrap gap-1 p-2 border-b border-[#f0f0f0] bg-[#fafafa]" role="tablist">
                                {upload.sheets.map(n => (
                                  <button key={n} type="button" role="tab" aria-selected={(sampleSheet || upload.sheets![0]) === n} onClick={() => setSampleSheet(n)}
                                    className={`h-[26px] px-2.5 text-[12px] rounded-[4px] border cursor-pointer ${(sampleSheet || upload.sheets![0]) === n ? 'bg-[#e6edfe] border-[#1f5df9] text-[#1f5df9]' : 'bg-white border-[#d9d9d9]'}`}>{n}</button>
                                ))}
                              </div>
                            )}
                            {upload.html
                              ? <div className="overflow-auto max-h-[640px] p-2 text-[12px] font-mono [&_table]:border-collapse [&_td]:border [&_td]:border-[#e5e7eb] [&_td]:px-1.5 [&_td]:py-0.5 [&_td]:whitespace-nowrap" dangerouslySetInnerHTML={{ __html: upload.html[sampleSheet || upload.sheets![0]] || '' }} />
                              : <div className="py-20 text-center text-[#6b707b] text-[13px]">{t('กำลังเปิดไฟล์ Excel ...', 'Opening the Excel file ...')}</div>}
                          </div>
                        )}
                        {upload.kind === 'xml' && (
                          upload.text !== undefined
                            ? <pre className="m-0 p-3 text-[11.5px] leading-[1.5] font-mono whitespace-pre-wrap break-all overflow-auto max-h-[640px]">{upload.text}</pre>
                            : <div className="py-20 text-center text-[#6b707b] text-[13px]">{t('กำลังเปิดไฟล์ XML ...', 'Opening the XML file ...')}</div>
                        )}
                        {isReading && (
                          <div className="absolute inset-0 bg-white/75 flex flex-col items-center justify-center gap-2 text-[13px] text-[#1f5df9]" role="status">
                            <span className="inline-block w-6 h-6 rounded-full border-2 border-[#1f5df9] border-t-transparent animate-spin" aria-hidden="true" />
                            {t('ระบบกำลังอ่านเอกสารและถอดสคีมา ...', 'Reading the document and picking out schemas ...')}
                          </div>
                        )}
                      </div>
                    ) : (
                      <Paper items={items} docName={upload ? upload.name.replace(/\.[^.]+$/, '') : docTypeName(config.docTypeId)} picked={picked} onPick={paperPick} attach={attachOn} t={t} />
                    )}
                  </div>

                  <div className="flex flex-col gap-3 min-w-0">
                    {isReading && <div className="border border-[#cddbfe] bg-[#e6edfe] rounded-[6px] px-3.5 py-2 text-[13px] text-[#1f5df9]" role="status">{t('กำลังอ่านไฟล์ใหม่ แล้วจะสร้างสคีมาชุดใหม่แทนชุดเดิม ...', 'Reading the new file; the schemas below will be replaced ...')}</div>}
                    <div className={`overflow-x-auto transition-opacity ${isReading ? 'opacity-40 pointer-events-none' : ''}`}>
                      <table className="w-full border-collapse min-w-[620px]">
                        <thead>
                          <tr className="bg-[#fafafa]">
                            {[t('ข้อมูลที่ต้องการ', 'Data wanted'), t('ค่าที่ระบบอ่านได้', 'Value read'), t('จับคู่กับ Dataset', 'Matched to the Dataset'), t('รูปแบบข้อมูล', 'Format')].map(h => (
                              <th key={h} scope="col" className="text-left align-top py-2.5 px-2 border-b border-[#f0f0f0] text-[12.5px] font-semibold">{h}</th>))}
                            {method !== 'ai' && <th scope="col" className="text-left align-top py-2.5 px-2 border-b border-[#f0f0f0] text-[12.5px] font-semibold">{method === 'xml' ? t('path ใน XML', 'Path in XML') : t('ช่องใน Excel', 'Excel cell')}</th>}
                            <th scope="col" className="py-2.5 px-2 border-b border-[#f0f0f0]"><span className="sr-only">{t('แก้และเปิดปิด', 'Edit and on/off')}</span></th>
                          </tr>
                        </thead>
                        <tbody>
                          {SECTION_ORDER.map(sec => (
                            <React.Fragment key={sec}>
                              <tr><td colSpan={colSpan} className="bg-[#fafafa] font-semibold text-[13px] text-[#6b707b] px-2 py-[7px] border-b border-[#f0f0f0]">
                                {p.isTh ? SECTION_TITLE[sec].th : SECTION_TITLE[sec].en}
                                {sec === 'Description' && <span className="font-normal"> · {t('แบบฟอร์มหนึ่งมีตารางสินค้าหลักได้ตารางเดียว', 'a template has one main item table')}</span>}
                              </td></tr>
                              {items.filter(i => i.section === sec).length === 0
                                ? <tr><td colSpan={colSpan} className="px-2 py-4 text-center text-[12.5px] text-[#a0a3ac] border-b border-[#f0f0f0]">{t('ยังไม่มีสคีมาในส่วนนี้', 'No schemas in this section yet.')}</td></tr>
                                : renderRows(sec)}
                            </React.Fragment>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    <div>
                      <button type="button" onClick={() => setAddOpen(o => !o)} aria-expanded={addOpen}
                        className={`inline-flex items-center min-h-[32px] px-[15px] rounded-[6px] text-[#1f5df9] font-medium cursor-pointer border ${addOpen ? 'bg-[#e6edfe] border-solid border-[#1f5df9]' : 'bg-white border-dashed border-[#1f5df9]'}`}>
                        <Plus size={13} className="mr-1" /> {t('เพิ่มสคีมา', 'Add schema')}
                      </button>
                      {addOpen && (
                        <div className="mt-2 border border-[#f0f0f0] rounded-[6px] p-3 flex flex-col gap-2 bg-white">
                          <p className="text-[12.5px] text-[#6b707b] m-0">{t('ใช้เมื่อระบบหาข้อมูลบางอย่างไม่เจอ หรืออยากได้ค่าที่คำนวณจากตารางสินค้า เช่น ผลรวมจำนวน', 'Use when the system missed something, or you want a value worked out from the item table, e.g. a total quantity.')}</p>
                          <div className="border border-[#f0f0f0] rounded-[6px] p-2.5 flex flex-col gap-2" style={addKind === 'read' ? { borderColor: '#1f5df9' } : undefined}>
                            <label className="flex gap-2 items-center cursor-pointer"><input type="radio" name="v2-addkind" checked={addKind === 'read'} onChange={() => setAddKind('read')} />{t('อ่านจากเอกสาร (ค่าที่พิมพ์อยู่ในเอกสาร)', 'Read from the document (a value that is printed on it)')}</label>
                            {addKind === 'read' && (
                              <div className="pl-6 flex flex-col gap-2">
                                <div className="flex flex-wrap gap-x-4 gap-y-2 items-center">
                                  <label className="flex gap-1.5 items-center">{t('ชื่อ', 'Name')} <input type="text" value={addName} onChange={e => setAddName(e.target.value)} placeholder={t('เช่น PO Number', 'e.g. PO Number')} className={inputCls} /></label>
                                  <label className="flex gap-1.5 items-center">{t('ชนิด', 'Type')} <select value={addType} onChange={e => setAddType(e.target.value)} className={inputCls}>{Object.entries(TYPE_NAMES).filter(([k]) => k !== 'array').map(([k, v]) => <option key={k} value={k}>{p.isTh ? v.th : v.en}</option>)}</select></label>
                                  <label className="flex gap-1.5 items-center">{t('ส่วน', 'Section')} <select value={addSection} onChange={e => setAddSection(e.target.value as Section)} className={inputCls}><option value="Header">{t('หัวเอกสาร', 'Header')}</option><option value="Description">{t('รายการสินค้า', 'Line items')}</option><option value="Footer">{t('ท้ายเอกสาร', 'Footer')}</option></select></label>
                                </div>
                                <label className="flex gap-1.5 items-center">{t('ค่าอยู่ตรงไหน', 'Where is the value')} <input type="text" value={addHint} onChange={e => setAddHint(e.target.value)} placeholder={t('เช่น ตัวเลขหลังคำว่า PO NO. มุมขวาบน', 'e.g. the number after "PO NO." at the top right')} className={`${inputCls} min-w-[280px]`} /></label>
                              </div>
                            )}
                          </div>
                          <div className="border border-[#f0f0f0] rounded-[6px] p-2.5 flex flex-col gap-2" style={addKind === 'sum' ? { borderColor: '#1f5df9' } : undefined}>
                            <label className="flex gap-2 items-center cursor-pointer"><input type="radio" name="v2-addkind" checked={addKind === 'sum'} onChange={() => setAddKind('sum')} />{t('ผลรวมจากตารางสินค้า (เช่น จำนวนรวมทุกแถว)', 'Total from the item table (e.g. quantity of all rows)')}</label>
                            {addKind === 'sum' && (
                              <div className="pl-6 flex flex-wrap gap-x-4 gap-y-2 items-center">
                                <label className="flex gap-1.5 items-center">{t('รวมคอลัมน์', 'Sum column')} <select value={addSumCol} onChange={e => setAddSumCol(e.target.value)} className={inputCls}><option value="Quantity">{t('จำนวน', 'Quantity')}</option><option value="Line Amount">{t('จำนวนเงิน', 'Amount')}</option></select></label>
                                <label className="flex gap-1.5 items-center">{t('เฉพาะแถวที่', 'Only rows where')} <select value={addSumFilter} onChange={e => setAddSumFilter(e.target.value)} className={inputCls}><option value="">{t('ทุกแถว', 'All rows')}</option><option value="unit">{t('หน่วย', 'Unit')}</option></select></label>
                                <select aria-label={t('วิธีกรอง', 'How to filter')} value={addSumOp} onChange={e => setAddSumOp(e.target.value)} className={inputCls}><option value="equals">{t('เท่ากับ', 'equals')}</option><option value="contains">{t('มีคำ', 'contains')}</option></select>
                                <input type="text" aria-label={t('ค่าที่กรอง', 'Value to filter')} value={addSumVal} onChange={e => setAddSumVal(e.target.value)} placeholder="PCS" className={`${inputCls} w-20`} />
                              </div>
                            )}
                          </div>
                          <div className="flex justify-end gap-2">
                            <button type="button" onClick={() => setAddOpen(false)} className={btnCls}>{t('ยกเลิก', 'Cancel')}</button>
                            <button type="button" onClick={submitAdd} className="min-h-[32px] px-[15px] rounded-[6px] bg-[#1f5df9] hover:bg-[#064bf9] text-white cursor-pointer">{t('เพิ่ม', 'Add')}</button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* missing central names | rule sets */}
                <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
                  <div className="border border-[#f0f0f0] rounded-[6px] px-3.5 py-3 flex flex-col gap-1.5 min-w-0">
                    <span className="inline-flex items-center gap-1.5">
                      <strong>{t(`ข้อมูลที่ระบบยังหาไม่เจอ (${missingSlots.length})`, `Data the system could not find (${missingSlots.length})`)}</strong>
                      <Tooltip title={<div className="flex flex-col gap-1">
                        <span>{t('Dataset ต้องการข้อมูลเหล่านี้ แต่ระบบไม่พบในเอกสารตัวอย่าง ตอบแต่ละข้อได้ 2 แบบ', 'The Dataset wants these, but the system did not find them in the sample. Answer each one:')}</span>
                        <span>• <b>{t('ไม่มีในเอกสารแบบนี้', 'Not on this document')}</b> {t('= เอกสารแบบนี้ไม่มีค่านี้จริง ไม่ต้องทำอะไรต่อ', '= this kind of document really has no such value; nothing more to do')}</span>
                        <span>• <b>{t('มี ให้หาอีกครั้ง', 'It has one, look again')}</b> {t('= ระบบลองหาใหม่ ถ้าเจอในสคีมาที่มีอยู่ จะจับคู่กับ Dataset ให้ ถ้ายังไม่เจอจะขึ้น "ยังหาไม่เจอ" แล้วกด "สร้างสคีมา" เพื่อสร้างเองได้', '= the system tries again; if it matches an existing schema it is linked to the Dataset, if not it shows "still not found" and you can press "Create schema" to add it yourself')}</span>
                      </div>}>
                        <span className="inline-flex text-[#6b707b] hover:text-[#1f5df9] cursor-help" tabIndex={0} aria-label={t('คำอธิบายกล่องนี้', 'About this box')}><Info size={15} /></span>
                      </Tooltip>
                    </span>
                    <p className="text-[12.5px] text-[#6b707b] m-0">{t('Dataset ต้องการข้อมูลเหล่านี้ แต่ระบบไม่พบในเอกสารตัวอย่าง ช่วยบอกหน่อยว่าเอกสารแบบนี้มีค่านี้ไหม', 'The Dataset wants these, but the system did not find them in the sample. Tell it whether this kind of document has each one.')}</p>
                    <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
                      {missingSlots.map(m => {
                        const a = missingAns[m.key];
                        return (
                          <div key={m.key} className="flex flex-wrap gap-2 items-center justify-between border-b border-[#f0f0f0] pb-2">
                            <span>{m.label && <>{m.label} </>}<span className="font-mono text-[12.5px] text-[#6b707b]">{m.key}</span></span>
                            {a === 'none' ? <Tag>{t('เอกสารแบบนี้ไม่มีค่านี้', 'not on this document')}</Tag>
                              : a === 'nomatch'
                                ? <span className="flex flex-wrap gap-2 items-center">
                                    <Tag tone="bad">{t('ยังหาไม่เจอ', 'still not found')}</Tag>
                                    <button type="button" className={btnSmall} onClick={() => lookAgain(m)}>{t('มี ให้หาอีกครั้ง', 'It has one, look again')}</button>
                                    <button type="button" className="font-sans text-[12.5px] border border-[#1f5df9] bg-[#1f5df9] hover:bg-[#064bf9] hover:border-[#064bf9] text-white px-2.5 min-h-[26px] rounded-[6px] cursor-pointer" onClick={() => { setCreateSlot(m); setCreateSec(m.column ? 'Description' : 'Header'); }}>{t('สร้างสคีมา', 'Create schema')}</button>
                                  </span>
                                : <span className="flex gap-2">
                                    <button type="button" className={btnSmall} onClick={() => { setMissingAns(s => ({ ...s, [m.key]: 'none' })); bump(); }}>{t('ไม่มีในเอกสารแบบนี้', 'Not on this document')}</button>
                                    <button type="button" className={btnSmall} onClick={() => lookAgain(m)}>{t('มี ให้หาอีกครั้ง', 'It has one, look again')}</button>
                                  </span>}
                          </div>
                        );
                      })}
                      {!missingSlots.length && <span className="text-[12.5px] text-[#6b707b]">{t('ครบทุกข้อมูลที่ Dataset ต้องการแล้ว', 'Everything the Dataset needs is covered.')}</span>}
                    </div>
                  </div>
                  <div className="border border-[#f0f0f0] rounded-[6px] px-3.5 py-3 flex flex-col gap-1.5 min-w-0">
                    {(() => {
                      const dt = (config?.docTypeId || '').toUpperCase();
                      const usage = RULE_USAGE[dt === 'PI' ? 'PO' : dt] || [];
                      const ok = (canon: string) => have.has(canon) || coveredSlots.has(slotOf(canon));
                      const rows = usage.map(rs => ({ rs, lack: rs.needs.filter(nd => !ok(nd.canon)) }));
                      const docsAll = Array.from(new Set(usage.flatMap(rs => rs.docs))).filter(d => d.toLowerCase() !== docTypeName(config?.docTypeId || '').toLowerCase());
                      const incomplete = rows.filter(r => r.lack.length).length;
                      return (
                        <>
                          <div className="flex flex-wrap gap-2 items-center justify-between">
                            <span className="inline-flex items-center gap-1.5">
                              <strong>{t('กฎเทียบข้อมูลที่ใช้แบบฟอร์มนี้', 'Compare rules that use this template')}</strong>
                              <Tooltip title={t('กฎเทียบข้อมูลจะดึงค่าจากแบบฟอร์มนี้ไปเทียบกับเอกสารอื่น ถ้าแบบฟอร์มยังไม่มีสคีมาที่กฎต้องการ ระบบจะเทียบไม่ได้ และผลเทียบจะขึ้นว่า "ไม่ตรง" กล่องนี้ช่วยดูว่าขาดสคีมาไหน แล้วกด "สร้างสคีมา" เพิ่มให้ครบ', 'Compare rules take values from this template and check them against other documents. If the template lacks a schema a rule needs, the rule cannot compare and the result shows as a mismatch. This box shows what is missing; press "Create schema" to add it.')}>
                                <span className="inline-flex text-[#6b707b] hover:text-[#1f5df9] cursor-help" tabIndex={0} aria-label={t('คำอธิบายกล่องนี้', 'About this box')}><Info size={15} /></span>
                              </Tooltip>
                            </span>
                            {usage.length > 0 && (incomplete
                              ? <Tag tone="bad">{t(`ข้อมูลไม่ครบ ${incomplete} กฎ`, `${incomplete} missing data`)}</Tag>
                              : <Tag tone="ok">{t('ครบทุกกฎ', 'All complete')}</Tag>)}
                          </div>
                          {usage.length === 0 ? (
                            <div className="border border-dashed border-[#d9d9d9] rounded-[6px] bg-[#fafafa] px-3.5 py-4 flex flex-col gap-1 items-start">
                              <span className="font-medium">{t('ยังไม่มีกฎเทียบข้อมูลที่ใช้แบบฟอร์มนี้', 'No compare rule uses this template yet')}</span>
                              <span className="text-[12.5px] text-[#6b707b]">{t('แบบฟอร์มใหม่ยังไม่ถูกเลือกในกฎเทียบข้อมูลใด ๆ จึงยังไม่มีข้อมูลที่ต้องครบ บันทึกแล้วนำไปเลือกในหน้า "กฎเกณฑ์การเปรียบเทียบ" ได้ เมื่อมีกฎใช้แล้ว กลับมาดูกล่องนี้จะบอกว่ากฎต้องใช้ข้อมูลอะไรจากแบบฟอร์มนี้ และยังขาดอะไร', 'A new template is not a document in any compare rule, so no schema has to be there. Save it, then pick it in "Compare rules". Open this box again once a rule uses it: it lists the central names each rule reads from this template and which are missing.')}</span>
                            </div>
                          ) : (
                            <>
                              <p className="text-[12.5px] text-[#6b707b] m-0">
                                {t(`มี ${usage.length} กฎที่ใช้แบบฟอร์มนี้ · เทียบกับ ${docsAll.length} เอกสาร · กฎดึงข้อมูลจากแบบฟอร์มนี้รวม ${usage.reduce((a, r) => a + r.needs.length, 0)} สคีมา`, `Used by ${usage.length} Rule Set${usage.length > 1 ? 's' : ''} · compared with ${docsAll.length} document${docsAll.length > 1 ? 's' : ''} · ${usage.reduce((a, r) => a + r.needs.length, 0)} schemas read from this template`)}
                              </p>
                              <div className="flex flex-col gap-2.5 max-h-[260px] overflow-y-auto pr-1">
                                {rows.map(({ rs, lack }) => {
                                  const got = rs.needs.length - lack.length;
                                  return (
                                    <div key={rs.name} className="border border-[#f0f0f0] rounded-[6px] px-3 py-2.5 flex flex-col gap-1.5">
                                      <div className="flex flex-wrap gap-2 items-center justify-between">
                                        <span className="font-medium">{rs.name}</span>
                                        {lack.length ? <Tag tone="bad">{t(`ขาด ${lack.length} สคีมา`, `Missing ${lack.length}`)}</Tag> : <Tag tone="ok">{t('ข้อมูลครบ', 'Complete')}</Tag>}
                                      </div>
                                      <div className="flex flex-wrap gap-1.5 items-center text-[12.5px] text-[#6b707b]">
                                        <span>{t('เทียบกับ', 'Compared with')}</span>
                                        {rs.docs.filter(d => d.toLowerCase() !== docTypeName(config?.docTypeId || '').toLowerCase()).map(d => <Tag key={d}>{d}</Tag>)}
                                      </div>
                                      <div className="flex gap-2 items-center">
                                        <div className="h-1.5 flex-1 rounded-full bg-[#f0f0f0] overflow-hidden"><div className={`h-full ${lack.length ? 'bg-[#f04542]' : 'bg-[#00b45a]'}`} style={{ width: `${(got / rs.needs.length) * 100}%` }} /></div>
                                        <span className="text-[12.5px] text-[#6b707b] whitespace-nowrap">{t(`มีแล้ว ${got} จาก ${rs.needs.length} สคีมา`, `${got} of ${rs.needs.length} present`)}</span>
                                      </div>
                                      {lack.map(nd => (
                                        <div key={nd.canon} className="flex flex-wrap gap-2 items-center justify-between bg-[#fff6f5] rounded-[4px] px-2 py-1.5">
                                          <span className="min-w-0"><span className="font-mono text-[12.5px]">{nd.canon}</span> <span className="text-[12.5px] text-[#6b707b]">{p.isTh ? nd.th : nd.en} · {t('เทียบกับ', 'vs')} {nd.against.join(', ')}</span></span>
                                          <button type="button" className={btnSmall} onClick={() => { setCreateSlot({ key: nd.canon, column: nd.canon.startsWith('lineItems.'), type: 'string' }); setCreateSec(nd.canon.startsWith('lineItems.') ? 'Description' : 'Header'); }}>{t('สร้างสคีมา', 'Create schema')}</button>
                                        </div>
                                      ))}
                                      {!lack.length && <span className="text-[12.5px] text-[#00994d]">{t('Template นี้มีครบทุกสคีมาที่กฎนี้ใช้เทียบ', 'This template has every schema the rule compares.')}</span>}
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>

                {/* multi-page */}
                {(() => {
                  const quirkCount = QUIRKS.filter(q => quirksOn[q.id] && !(q.id === 'attach' && split === 'none')).length;
                  const setCount = (split === 'rule' ? mergeRules.length : 0) + quirkCount;
                  return (
                <section className="border-t border-[#f0f0f0] pt-4 flex flex-col gap-5" aria-labelledby="v2-pages-title">
                  <div className="flex flex-wrap gap-3 items-center justify-between">
                    <div>
                      <h2 id="v2-pages-title" className="text-base font-semibold m-0">{t('ไฟล์ที่มีหลายหน้า', 'Files with several pages')}</h2>
                      <p className="text-[12.5px] text-[#6b707b] m-0">{t('ระบบอ่านทีละหน้า ถ้าเอกสารแบบนี้ยาวเกิน 1 หน้า ให้ตั้งสองเรื่อง คือ หน้าไหนนับเป็นเอกสารใบเดียวกัน และแถวในตารางที่ต่อกันข้ามหน้าให้จัดอย่างไร', 'The system reads page by page. If this document runs over one page, set two things: which pages are one document, and how table rows that run across pages are tidied.')}</p>
                    </div>
                    <Tag tone={setCount ? 'blue' : undefined}>{setCount ? t(`ตั้งไว้ ${setCount} อย่าง`, `${setCount} set`) : t('ยังไม่ได้ตั้ง', 'Nothing set')}</Tag>
                  </div>

                  <div className="flex flex-col gap-2">
                    <div>
                      <strong>{t('1. หน้าไหนนับเป็นเอกสารใบเดียวกัน', '1. Which pages are one document')}</strong>
                      <p className="text-[12.5px] text-[#6b707b] m-0">{t('ใช้เมื่อไฟล์เดียวมีหลายหน้าของเอกสารใบเดียว เช่น ใบกำกับสินค้ายาว 2 หน้า', 'Use when one file holds several pages of one document, e.g. a 2-page invoice.')}</p>
                    </div>
                    <div className={`border rounded-[6px] px-3 py-2.5 ${split === 'none' ? 'border-[#1f5df9]' : 'border-[#f0f0f0]'}`}>
                      <label className="flex gap-2 items-start cursor-pointer"><input type="radio" name="v2-split" className="mt-1" checked={split === 'none'} onChange={() => { setSplit('none'); bump(); }} />
                        <span><b className="font-semibold">{t('ไม่รวมหน้า', 'Do not merge')}</b> {t('ถือว่าแต่ละหน้าเป็นเอกสารแยกกัน', 'each page is its own document')} <span className="text-[12.5px] text-[#6b707b]">{t('(ค่าเริ่มต้น)', '(default)')}</span></span></label>
                    </div>
                    <div className={`border rounded-[6px] px-3 py-2.5 flex flex-col gap-3 ${split === 'rule' ? 'border-[#1f5df9]' : 'border-[#f0f0f0]'}`}>
                      <label className="flex gap-2 items-start cursor-pointer"><input type="radio" name="v2-split" className="mt-1" checked={split === 'rule'} onChange={() => { setSplit('rule'); bump(); }} />
                        <span><b className="font-semibold">{t('รวมหน้า', 'Merge pages')}</b> {t('หน้าที่มี', 'pages with the same')} <b>{mergeField}</b> {t('เหมือนกัน ถือเป็นเอกสารใบเดียวกัน', 'are one document')} <Tag tone="blue">{t('ระบบพบในตัวอย่าง', 'found in the sample')}</Tag> <span className="text-[12.5px] text-[#6b707b]">{t('หน้า 2 พิมพ์ INV-2026/0042 เหมือนหน้า 1', 'page 2 prints INV-2026/0042 like page 1')}</span></span></label>
                      {split === 'rule' && (
                        <div className="pl-6 flex flex-col gap-3">
                          <div className="flex flex-col gap-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <strong>{t(`เงื่อนไขรวมหน้า (${mergeRules.length} ข้อ)`, `Merge conditions (${mergeRules.length})`)}</strong>
                                <p className="text-[12.5px] text-[#6b707b] m-0">{t('ระบบเทียบแต่ละหน้ากับหน้าก่อนหน้า หน้าที่ตรงเงื่อนไขข้อใดข้อหนึ่งจะถูกรวมเป็นเอกสารเดียวกัน', 'Each page is compared with the one before it; a page that meets any condition joins that document.')}</p>
                              </div>
                              <button type="button" className={btnSmall} onClick={() => { const id = ++mergeSeq.current; setMergeRules(r => [...r, newMergeRule(id)]); setMergeEditId(id); bump(); }}>+ {t('เพิ่มเงื่อนไข', 'Add condition')}</button>
                            </div>
                            {mergeRules.length === 0 && (
                              <div className="border border-dashed border-[#d9d9d9] rounded-[6px] px-3 py-3 text-[12.5px] text-[#6b707b]">{t('ยังไม่มีเงื่อนไข ระบบจะไม่รวมหน้า กด "+ เพิ่มเงื่อนไข" เพื่อเพิ่มอย่างน้อย 1 ข้อ', 'No conditions yet, so no pages are merged. Press "+ Add condition" to add at least one.')}</div>
                            )}
                            {mergeRules.map((r, idx) => {
                              const editing = mergeEditId === r.id;
                              const fieldName = r.field || mergeField;
                              const opText: Record<MergeOp, string> = { same: t('ค่าตรงกันทุกตัวอักษร', 'identical'), contains: t('มีคำนี้อยู่ทั้งคู่', 'both contain a word'), regex: t('ตรงกับรูปแบบ (regex)', 'both match a pattern (regex)'), num: t('ตัวเลขห่างกันไม่เกิน', 'numbers within') };
                              const upd = (patch: Partial<MergeRuleRow>) => { setMergeRules(rs => rs.map(x => (x.id === r.id ? { ...x, ...patch } : x))); bump(); };
                              const valueLabel = r.op === 'contains' ? t('คำที่ต้องมี', 'Word it must contain') : r.op === 'regex' ? t('รูปแบบ (regex)', 'Pattern (regex)') : t('ห่างกันไม่เกิน', 'Within');
                              return (
                                <div key={r.id} className={`border rounded-[6px] ${editing ? 'border-[#1f5df9] bg-[#fbfcff]' : 'border-[#f0f0f0] bg-white'}`}>
                                  <div className="flex items-start gap-2.5 px-3 py-2.5">
                                    <span className="shrink-0 w-6 h-6 rounded-full bg-[#e6edfe] text-[#1f5df9] text-[12.5px] font-semibold inline-flex items-center justify-center mt-0.5">{idx + 1}</span>
                                    <div className="min-w-0 flex-1 text-[13.5px] leading-6">
                                      <span>{t('ดูช่อง', 'Field')} <b className="font-semibold">{fieldName}</b> · {opText[r.op]}{r.op !== 'same' && r.value ? <> <b className="font-semibold">"{r.value}"</b></> : null}</span>
                                      <div className="text-[12.5px] text-[#6b707b]">
                                        {r.op !== 'num' && (r.ignoreCase ? t('ไม่สนตัวพิมพ์เล็กใหญ่', 'ignore case') : t('แยกตัวพิมพ์เล็กใหญ่', 'case sensitive'))}{r.op !== 'num' && ' · '}{t('ถ้าหน้านั้นหาช่องไม่เจอ ', 'if the field is missing: ')}{r.onMissing === 'join' ? t('ต่อกับหน้าก่อนหน้า', 'join the previous page') : t('เริ่มเป็นเอกสารใบใหม่', 'start a new document')}
                                      </div>
                                    </div>
                                    <button type="button" className={iconBtn} aria-label={t(`แก้ไขเงื่อนไขข้อ ${idx + 1}`, `Edit condition ${idx + 1}`)} onClick={() => setMergeEditId(editing ? null : r.id)}><Pencil size={16} /></button>
                                    <button type="button" className={`${iconBtn} hover:!text-[#f04542] hover:!bg-[#fff6f5]`} aria-label={t(`ลบเงื่อนไขข้อ ${idx + 1}`, `Delete condition ${idx + 1}`)}
                                      onClick={() => { setMergeRules(rs => rs.filter(x => x.id !== r.id)); if (editing) setMergeEditId(null); bump(); }}><Trash2 size={16} /></button>
                                  </div>
                                  {editing && (
                                    <div className="border-t border-[#f0f0f0] px-3 py-3 flex flex-col gap-3">
                                      <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
                                        <label className="flex flex-col gap-1"><span className="text-[12.5px] text-[#6b707b]">{t('ดูจากช่อง', 'Look at field')}</span>
                                          <select className={inputCls} value={fieldName} onChange={e => upd({ field: e.target.value })}>{enabledItems.map(i => <option key={keyOf(i)}>{i.label.name}</option>)}</select></label>
                                        <label className="flex flex-col gap-1"><span className="text-[12.5px] text-[#6b707b]">{t('ถือว่าเหมือนกันเมื่อ', 'Same when')}</span>
                                          <select className={inputCls} value={r.op} onChange={e => upd({ op: e.target.value as MergeOp, value: '' })}>{(Object.keys(opText) as MergeOp[]).map(k => <option key={k} value={k}>{opText[k]}</option>)}</select></label>
                                        {r.op !== 'same' && (
                                          <label className="flex flex-col gap-1"><span className="text-[12.5px] text-[#6b707b]">{valueLabel}</span>
                                            <input type="text" className={inputCls} value={r.value} placeholder={r.op === 'regex' ? '^INV-' : r.op === 'num' ? '0' : 'INV'} onChange={e => upd({ value: e.target.value })} /></label>
                                        )}
                                        <label className="flex flex-col gap-1"><span className="text-[12.5px] text-[#6b707b]">{t('ถ้าหน้านั้นหาช่องนี้ไม่เจอ', 'If a page has no such field')}</span>
                                          <select className={inputCls} value={r.onMissing} onChange={e => upd({ onMissing: e.target.value as 'join' | 'split' })}><option value="join">{t('ให้ต่อกับหน้าก่อนหน้า', 'joins the previous page')}</option><option value="split">{t('ให้เริ่มเป็นเอกสารใบใหม่', 'starts a new document')}</option></select></label>
                                      </div>
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        {r.op !== 'num' ? <label className="flex gap-1.5 items-center"><input type="checkbox" checked={r.ignoreCase} onChange={e => upd({ ignoreCase: e.target.checked })} /> {t('ไม่สนตัวพิมพ์เล็กใหญ่', 'ignore case')}</label> : <span />}
                                        <button type="button" className={btnSmall} onClick={() => setMergeEditId(null)}>{t('เรียบร้อย', 'Done')}</button>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          {mergeRules.length > 0 && (
                          <div className="flex flex-col gap-2 pt-1">
                            <strong>{t('ตัวอย่าง: หน้า 1-2 ของไฟล์นี้ เมื่อรวมกันแล้ว', 'Example: pages 1-2 of this file once merged')}</strong>
                            <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
                              <div className="border border-[#f0f0f0] rounded-[6px] px-3.5 py-3 flex flex-col gap-1.5 min-w-0">
                                <strong>{t('ที่ระบบอ่านได้ (แยกทีละหน้า)', 'As read (page by page)')}</strong>
                                <div className="overflow-x-auto"><table className="w-full border-collapse text-[12.5px]">
                                  <thead><tr>{[t('หน้า', 'Page'), t('รหัสสินค้า', 'Item code'), t('ชื่อสินค้า', 'Description'), t('จำนวน', 'Qty')].map(h => <th key={h} className="text-left py-1 pr-2 border-b border-[#f0f0f0] font-semibold text-[#6b707b]">{h}</th>)}</tr></thead>
                                  <tbody>{MERGE_BEFORE.map((r, i) => <tr key={i}><td className="py-1 pr-2 border-b border-[#f0f0f0]">{r.page}</td><td className="py-1 pr-2 border-b border-[#f0f0f0]">{r.code}</td><td className={`py-1 pr-2 border-b border-[#f0f0f0] ${r.marker ? 'bg-[#fef8e6] shadow-[inset_0_0_0_1px_#f9e3a1]' : ''}`}>{r.name}</td><td className="py-1 border-b border-[#f0f0f0] text-right">{r.qty}</td></tr>)}</tbody>
                                </table></div>
                                <span className="text-[12.5px] text-[#6b707b]">{t('4 แถว รหัส CSM-01-0260 ขึ้นสองแถว และแถวแรกไม่มีชื่อสินค้าจริง (เขียนแค่ "ดูใบแนบ")', '4 rows; CSM-01-0260 appears twice and the first has no real item name (only "see attachment")')}</span>
                              </div>
                              <div className="border border-[#f0f0f0] rounded-[6px] px-3.5 py-3 flex flex-col gap-1.5 min-w-0">
                                <strong>{t('หลังรวมเป็นเอกสารใบเดียว', 'After merging into one document')}</strong>
                                <div className="overflow-x-auto"><table className="w-full border-collapse text-[12.5px]">
                                  <thead><tr>{[t('รหัสสินค้า', 'Item code'), t('ชื่อสินค้า', 'Description'), t('จำนวน', 'Qty')].map(h => <th key={h} className="text-left py-1 pr-2 border-b border-[#f0f0f0] font-semibold text-[#6b707b]">{h}</th>)}</tr></thead>
                                  <tbody>{MERGE_AFTER.map((r, i) => <tr key={i}><td className="py-1 pr-2 border-b border-[#f0f0f0]">{r.code}</td><td className="py-1 pr-2 border-b border-[#f0f0f0]">{r.name} {r.filled && <Tag tone="ok">{t('เติมจากใบแนบ', 'filled from attachment')}</Tag>}</td><td className="py-1 border-b border-[#f0f0f0] text-right">{r.qty}</td></tr>)}</tbody>
                                </table></div>
                                <span className="text-[12.5px] text-[#6b707b]">{t('3 แถว ตรงกับจำนวนรายการในใบกำกับ', '3 rows, matching the number of items on the invoice')}</span>
                              </div>
                            </div>
                          </div>
                          )}
                        </div>
                      )}
                    </div>
                    <p className="text-[12.5px] text-[#6b707b] m-0">{t('ถ้าไฟล์เดียวมีหลายใบกำกับอยู่ในตารางเดียวกัน (ไม่ใช่คนละหน้า) ให้ตั้งที่ Rule Set ("แยกใบด้วยชื่อกลาง") ไม่ใช่ตรงนี้', 'If one file holds several invoices in one table (not on separate pages), set it in the Rule Set ("split by central name"), not here.')}</p>
                  </div>

                  {(() => {
                    const onList = QUIRKS.filter(q => quirksOn[q.id]);
                    const offList = QUIRKS.filter(q => !quirksOn[q.id]);
                    const card = (q: typeof QUIRKS[number], on: boolean) => {
                      const ui = QUIRK_UI[q.id];
                      const needsMerge = q.id === 'attach' && split === 'none';
                      return (
                        <div key={q.id} className={`border rounded-[6px] px-3.5 py-3 flex flex-col gap-2.5 min-w-0 ${on ? (needsMerge ? 'border-[#f9e3a1] bg-white' : 'border-[#1f5df9] bg-[#fbfcff]') : 'border-[#f0f0f0] bg-white'}`}>
                          <div className="flex items-start gap-3">
                            <div className="min-w-0 flex-1">
                              <b className="font-semibold">{ui ? (p.isTh ? ui.th : ui.en) : (p.isTh ? q.th : q.en)}</b>{' '}
                              {q.found && <Tag tone="blue">{t('ระบบพบในตัวอย่าง', 'found in the sample')}</Tag>}{' '}
                              {q.apiOnly && <Tag>{t('ตอนนี้ตั้งได้ทาง API เท่านั้น', 'API only today')}</Tag>}
                              <p className="text-[12.5px] text-[#6b707b] m-0">{ui ? (p.isTh ? ui.descTh : ui.descEn) : (p.isTh ? q.descTh : q.descEn)}</p>
                            </div>
                            {on
                              ? <button type="button" className={btnSmall} onClick={() => { setQuirksOn(st => ({ ...st, [q.id]: false })); bump(); }}>{t('เอาออก', 'Remove')}</button>
                              : <button type="button" className={`${btnSmall} !border-[#1f5df9] !text-[#1f5df9] disabled:!border-[#d9d9d9] disabled:!text-[#b0b4bb] disabled:cursor-not-allowed`} disabled={needsMerge} onClick={() => { setQuirksOn(st => ({ ...st, [q.id]: true })); bump(); }}>+ {t('ใช้ข้อนี้', 'Use this')}</button>}
                          </div>
                          {needsMerge && <p className="text-[12.5px] text-[#b26a00] m-0 bg-[#fef8e6] rounded-[4px] px-2 py-1">{on ? t('ยังไม่ทำงาน เพราะด้านบนเลือก "ไม่รวมหน้า" (ข้อนี้ต้องใช้หน้าแนบ) เลือก "รวมหน้า" เพื่อให้ทำงาน', 'Not active: "Do not merge" is chosen above (this needs the attachment page). Choose "Merge pages" to activate it.') : t('ต้องเลือก "รวมหน้า" ด้านบนก่อน (ข้อนี้ต้องใช้หน้าแนบ)', 'Choose "Merge pages" above first (this needs the attachment page).')}</p>}
                          {ui && (
                            <div className="flex items-stretch gap-2">
                              <QuirkMini vis={ui.before} tone="before" isTh={p.isTh} label={t('ที่อ่านได้', 'As read')} />
                              <span className="self-center text-[#6b707b] shrink-0" aria-hidden>→</span>
                              <QuirkMini vis={ui.after} tone="after" isTh={p.isTh} label={t('หลังจัดแถวแล้ว', 'After tidying')} />
                            </div>
                          )}
                        </div>
                      );
                    };
                    return (
                      <div className="flex flex-col gap-3">
                        <div>
                          <strong>{t(`2. จัดแถวในตาราง (ใช้อยู่ ${onList.length} ข้อ)`, `2. Tidy table rows (${onList.length} in use)`)}</strong>
                          <p className="text-[12.5px] text-[#6b707b] m-0">{t('ดูรูปตัวอย่างว่าตารางในเอกสารของคุณหน้าตาแบบไหน ถ้าตรงกับข้อไหน กด "+ ใช้ข้อนี้" ระบบจะจัดแถวให้ก่อนนำไปเทียบ ถ้าตารางปกติดีอยู่แล้วไม่ต้องเลือกอะไร', 'Look at the pictures and find what your document\'s table looks like. If one matches, press "+ Use this" and the system tidies the rows before comparing. If the table is already fine, pick nothing.')}</p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <span className="text-[12.5px] font-semibold text-[#010819]">{t(`ใช้อยู่ (${onList.length})`, `In use (${onList.length})`)}</span>
                          {onList.length === 0
                            ? <div className="border border-dashed border-[#d9d9d9] rounded-[6px] px-3 py-3 text-[12.5px] text-[#6b707b]">{t('ยังไม่ได้ใช้ข้อไหน ระบบจะใช้ตารางตามที่อ่านได้ เลือกจากรายการด้านล่างถ้าตารางมีปัญหา', 'None in use; the table is taken as read. Choose from the list below if the table has a problem.')}</div>
                            : <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(520px, 100%), 1fr))' }}>{onList.map(q => card(q, true))}</div>}
                        </div>
                        {offList.length > 0 && (
                          <div className="flex flex-col gap-2">
                            <span className="text-[12.5px] font-semibold text-[#010819]">{t(`ปัญหาอื่นที่เลือกเพิ่มได้ (${offList.length})`, `Other problems you can add (${offList.length})`)}</span>
                            <div className="grid gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(min(520px, 100%), 1fr))' }}>{offList.map(q => card(q, false))}</div>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </section>
                  );
                })()}

                {/* advanced */}
                <div className="border border-[#f0f0f0] rounded-[6px] px-3.5 py-2.5">
                  <button type="button" onClick={() => setAdvOpen(o => !o)} aria-expanded={advOpen} className="font-medium cursor-pointer bg-transparent border-none p-0 text-left">
                    {advOpen ? '▾' : '▸'} {t('ตั้งค่าเพิ่มเติม (ไม่บังคับ)', 'More settings (optional)')}
                  </button>
                  {advOpen && (
                    <div className="pt-2.5 flex flex-col gap-2">
                      <label className="flex flex-col gap-1">{t('โน้ตอธิบายแบบฟอร์มนี้', 'Note about this template')}
                        <Input.TextArea value={p.formDesc} onChange={e => p.setFormDesc(e.target.value)} onBlur={bump} rows={2} maxLength={500} placeholder={t('เช่น ใช้กับใบกำกับสินค้าของผู้ขายรายนี้', 'e.g. for invoices from this seller')} />
                      </label>
                      <label className="flex gap-2 items-center"><input type="checkbox" onChange={bump} /> {t('ใช้เป็นแบบหลักของเอกสารประเภทนี้', 'Use as the main template for this document type')}</label>
                      <span className="text-[12.5px] text-[#6b707b]">{t('อยากปรับค่าก่อนนำไปใช้ (เช่น ตัดช่องว่าง) ให้กด "แก้" ที่แต่ละช่องข้อมูล ส่วนค่าที่เอกสารนี้ไม่มี แต่อยากใส่ให้เหมือนกันทุกใบ (เช่น สกุลเงินเป็น USD เสมอ) ให้ใส่ในส่วน "ข้อมูลที่ระบบยังหาไม่เจอ" ด้านบน', 'To adjust a value before it is used (e.g. trim spaces), press "Edit" on that field. For a value this document lacks but you want the same on every one (e.g. currency always USD), put it in the "Data the system could not find" block above.')}</span>
                      {p.workflows.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[12.5px] text-[#6b707b]">{t('ใช้อยู่ในเวิร์กโฟลว์', 'Used in workflows')}</span>
                          {p.workflows.map(w => <Tag key={w.id}>{w.name}</Tag>)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </Drawer>

      {/* one field: value read, is it right, where, central name, type */}
      <Drawer
        open={p.open && !!editing}
        onClose={() => setEditKey(null)}
        size={540}
        placement="right"
        destroyOnHidden
        closeIcon={false}
        zIndex={1100}
        title={<span className="font-sans font-semibold">{editing?.label.name || t('สคีมา', 'Schema')}</span>}
        extra={<button onClick={() => setEditKey(null)} className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg border-none bg-transparent cursor-pointer" aria-label={t('ปิด', 'Close')}><X size={18} /></button>}
        footer={<div className="flex justify-end gap-2"><Button onClick={() => setEditKey(null)}>{t('ยกเลิก', 'Cancel')}</Button><Button type="primary" className="bg-[#1f5df9]" onClick={applyEditor}>{t('ใช้', 'Apply')}</Button></div>}
      >
        {editing && (() => {
          const r = readFor(editing.label);
          const isArr = draft.type === 'array';
          return (
            <div className="flex flex-col gap-[18px] font-sans text-sm text-[#010819]">
              {!isArr && (
                <div className="flex flex-col gap-1.5">
                  <span className="font-medium">{t('ค่าที่ระบบอ่านได้จากตัวอย่าง', 'Value the system read from the sample')}</span>
                  <div className="font-mono text-[15px] border border-[#d9d9d9] rounded-[6px] px-3 py-2.5 break-words">{r.value}</div>
                  <span className="text-[12.5px] text-[#6b707b]">{r.unsure ? r.unsure : t(`อ่านจากหน้า 1 ใต้คำว่า "${r.printed}"`, `Read from page 1 under "${r.printed}"`)}</span>
                </div>
              )}
              {!isArr && (
                <div className="flex flex-col gap-1.5">
                  <span className="font-medium">{t('ค่านี้ถูกไหม', 'Is this value right?')}</span>
                  <div className="flex flex-wrap gap-2">
                    {([['ok', t('ถูก', 'Right')], ['wrong', t('ไม่ถูก ค่าอยู่ที่อื่น', 'Wrong, it is elsewhere')], ['absent', t('เอกสารแบบนี้ไม่มีค่านี้', 'Not on this document')]] as const).map(([k, lab]) => (
                      <button key={k} type="button" aria-pressed={draft.ans === k} onClick={() => { setDraft(d => ({ ...d, ans: k })); bump(); }}
                        className={`${btnCls} ${draft.ans === k ? '!bg-[#e6edfe] !border-[#1f5df9] !text-[#1f5df9]' : ''}`}>{lab}</button>))}
                  </div>
                  {draft.ans === 'ok' && <div className="bg-[#e6edfe] border border-[#cddbfe] rounded-[6px] px-3.5 py-[9px]">{t('เก็บไว้ตามที่ระบบอ่าน', 'Keep it as the system read it')}</div>}
                  {draft.ans === 'absent' && <div className="bg-[#e6edfe] border border-[#cddbfe] rounded-[6px] px-3.5 py-[9px]">{t('ระบบจะไม่อ่านค่านี้จากเอกสารแบบนี้ ถ้ามีชื่อกลาง Rule Set ที่ใช้ชื่อนั้นจะถูกแจ้งว่าขาด', 'The system will not read this from this kind of document; a Rule Set using its central name is told it is missing.')}</div>}
                </div>
              )}
              {method === 'ai' ? (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="v2-hint" className="font-medium">{t('คำอธิบายสำหรับ AI ว่าค่าอยู่ตรงไหน', 'Description for the AI: where the value is')}</label>
                  <textarea id="v2-hint" className={`${inputCls} w-full min-h-[72px] resize-y`} value={draft.hint} onChange={e => setDraft(d => ({ ...d, hint: e.target.value }))}
                    placeholder={t('เช่น "The INVOICE # of the invoice"', 'e.g. "The INVOICE # of the invoice"')} />
                  <span className="text-[12.5px] text-[#6b707b]">{t('สำหรับ PDF และรูปภาพ ข้อความนี้ส่งให้ AI ทุกครั้งที่อ่าน (Excel แบบอ่านตามช่องและ XML ใช้ตำแหน่งแทน)', 'For PDFs and images this text is sent to the AI on every read (Excel by cell and XML use a position instead).')}</span>
                </div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="v2-xpath" className="font-medium">{method === 'xml' ? t('path ใน XML', 'Path in XML') : t('ช่องใน Excel', 'Excel cell')}</label>
                  <input id="v2-xpath" className={`${inputCls} font-mono`} value={draft.xpath} onChange={e => setDraft(d => ({ ...d, xpath: e.target.value }))} placeholder={method === 'xml' ? '/Invoice/Header/InvoiceNo' : 'Sheet1!B4'} />
                </div>
              )}
              {!isArr && (
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="v2-canon" className="font-medium">{t('ค่านี้คือชื่อกลางตัวไหน', 'Which central name is this value')}</label>
                  <select id="v2-canon" className={inputCls} value={draft.canon} onChange={e => { setDraft(d => ({ ...d, canon: e.target.value })); bump(); }}>
                    <option value="">{t('ไม่จับคู่ อ่านเก็บไว้เฉย ๆ', 'Not mapped, just read and kept')}</option>
                    {CANONICAL_NAMES.filter(c => (c.startsWith('lineItems.') ? editing.section === 'Description' : editing.section !== 'Description')).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <span className="text-[12.5px] text-[#6b707b]">{draft.canon === '' ? t('ค่านี้ยังถูกอ่านและแสดงในผล แต่ Rule Set จะร่างกฎจากค่านี้ไม่ได้ ต้องพิมพ์ชื่อสคีมาเองในกฎ', 'The value is still read and shown, but a Rule Set cannot draft a rule from it; the schema name must be typed in the rule.') : t('Rule Set ทุกชุดที่อ่านชื่อนี้จะได้ค่าจาก Template นี้', 'Every Rule Set that reads this name gets its value from this template.')}</span>
                  <span className="text-[12.5px] text-[#6b707b]">{t('ถ้าหลายสคีมาป้อนชื่อกลางเดียวกัน ระบบใช้ตัวแรกที่มีค่า เรียงลำดับได้ในหน้าชื่อกลาง', 'If several schemas feed one central name the first one with a value is used; the order is set on the central names page.')}</span>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[12.5px] items-center mt-1">
                    <span>{t('แปลงค่าก่อนเข้าชื่อกลาง', 'Transform before the central name')}</span>
                    {TRANSFORMS.map(tf => <label key={tf.th} className="inline-flex gap-1 items-center"><input type="checkbox" defaultChecked={tf.on} onChange={bump} /> {p.isTh ? tf.th : tf.en}</label>)}
                  </div>
                </div>
              )}
              <div className="flex flex-col gap-1.5">
                <span className="font-medium">{t('ชนิดของค่า', 'Value type')}</span>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(TYPE_NAMES).filter(([k]) => !(editing.parent && k === 'array')).map(([k, v]) => (
                    <button key={k} type="button" aria-pressed={draft.type === k} onClick={() => { setDraft(d => ({ ...d, type: k })); bump(); }}
                      className={`${btnCls} ${draft.type === k ? '!bg-[#e6edfe] !border-[#1f5df9] !text-[#1f5df9]' : ''}`}>{p.isTh ? v.th : v.en}</button>))}
                </div>
              </div>
              {!editing.parent && (
                <div className="flex flex-col gap-1.5">
                  <span className="font-medium">{t('สคีมานี้อยู่ส่วนไหนของเอกสาร', 'Which part of the document is this schema in')}</span>
                  <div className="flex flex-wrap gap-2">
                    {SECTION_ORDER.map(sec => (
                      <button key={sec} type="button" aria-pressed={draft.section === sec} onClick={() => { setDraft(d => ({ ...d, section: sec })); bump(); }}
                        className={`${btnCls} ${draft.section === sec ? '!bg-[#e6edfe] !border-[#1f5df9] !text-[#1f5df9]' : ''}`}>{SECTION_SHORT[sec][p.isTh ? 'th' : 'en']}</button>))}
                  </div>
                  <span className="text-[12.5px] text-[#6b707b]">{t('Header = ค่าที่พิมพ์ครั้งเดียวบนหัวเอกสาร, Description = คอลัมน์ในตารางรายการสินค้า, Footer = ค่ารวมท้ายเอกสาร', 'Header = printed once at the top, Description = a column of the line-item table, Footer = totals at the bottom')}</span>
                </div>
              )}
              <details className="border border-[#f0f0f0] rounded-[6px] px-3.5 py-2.5">
                <summary className="cursor-pointer font-medium">{t('ชื่อสคีมาและค่าขั้นสูง', 'Schema name and advanced')}</summary>
                <div className="pt-2.5 flex flex-col gap-2">
                  <label className="flex flex-col gap-1">{t('ชื่อสคีมาใน Template', 'Schema name in the template')}<input className={inputCls} value={draft.name} onChange={e => setDraft(d => ({ ...d, name: e.target.value }))} /></label>
                  <label className="flex flex-col gap-1">{t('ความหมายสำหรับคน (ไม่ส่งให้ AI)', 'Meaning for people (not sent to the AI)')}<input className={inputCls} value={draft.meaning} onChange={e => setDraft(d => ({ ...d, meaning: e.target.value }))} /></label>
                  {editing && config && (
                    <button type="button" className={`${btnSmall} self-start !text-[#f04542]`} onClick={() => setDeleteTarget(editing)}>{t('ลบสคีมานี้', 'Delete this schema')}</button>
                  )}
                </div>
              </details>
            </div>
          );
        })()}
      </Drawer>

      <Modal
        open={p.open && !!createSlot}
        onCancel={() => setCreateSlot(null)}
        onOk={() => { if (createSlot) createFromDataset(createSlot, createSec); setCreateSlot(null); }}
        zIndex={1300}
        centered
        destroyOnHidden
        okText={t('สร้างสคีมา', 'Create')}
        cancelText={t('ยกเลิก', 'Cancel')}
        title={<span className="font-sans font-semibold">{t('สร้างสคีมาด้วย dataset นี้', 'Create a schema from this dataset')}</span>}
      >
        {createSlot && (
          <div className="font-sans text-sm text-[#010819] flex flex-col gap-2.5">
            <p className="m-0">{t('สคีมาของ ', 'The schema for ')}<b className="font-mono">{createSlot.key}</b>{t(' อยู่ส่วนไหนของเอกสาร', ' belongs to which part of the document?')}</p>
            <div className="flex flex-col gap-2">
              {SECTION_ORDER.map(sec => (
                <label key={sec} className="flex gap-2 items-center cursor-pointer">
                  <input type="radio" name="v2-create-sec" checked={createSec === sec} onChange={() => setCreateSec(sec)} />
                  {SECTION_SHORT[sec][p.isTh ? 'th' : 'en']}
                </label>
              ))}
            </div>
          </div>
        )}
      </Modal>

      <Modal
        open={p.open && !!deleteTarget}
        onCancel={() => setDeleteTarget(null)}
        onOk={confirmDelete}
        zIndex={1300}
        centered
        destroyOnHidden
        okText={t('ลบ', 'Delete')}
        cancelText={t('ยกเลิก', 'Cancel')}
        okButtonProps={{ danger: true }}
        title={<span className="font-sans font-semibold">{t('ยืนยันการลบสคีมา', 'Delete this schema?')}</span>}
      >
        {deleteTarget && (
          <div className="font-sans text-sm text-[#010819] flex flex-col gap-2">
            <p className="m-0">
              {t('ต้องการลบสคีมา ', 'Delete the schema ')}
              <b className="font-mono">{deleteTarget.label.name || t('(ยังไม่ตั้งชื่อ)', '(unnamed)')}</b>
              {t(' ใช่หรือไม่', '?')}
            </p>
            {!deleteTarget.parent && (deleteTarget.label.subLabels?.length || 0) > 0 && (
              <p className="m-0 text-[#c79305]">{t(`คอลัมน์ย่อยอีก ${deleteTarget.label.subLabels?.length} ตัวในกลุ่มนี้จะถูกลบไปด้วย`, `Its ${deleteTarget.label.subLabels?.length} sub-fields are deleted with it.`)}</p>
            )}
            <p className="m-0 text-[#6b707b] text-[12.5px]">{t('การลบจะมีผลกับ Template เมื่อกด "บันทึก Template" เท่านั้น ยกเลิกการแก้ไขทั้งหมดได้ด้วยปุ่ม "ยกเลิก" ของหน้านี้', 'The deletion only reaches the template when you press "Save Template"; Cancel on this screen discards every edit.')}</p>
          </div>
        )}
      </Modal>
    </>
  );
};
