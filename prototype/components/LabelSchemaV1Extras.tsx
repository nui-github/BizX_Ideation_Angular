import React, { useState } from 'react';
import { Select, Input, Checkbox, Switch, Tooltip, Popover, Modal, message } from 'antd';
import { Plus, Trash2, Info, GitMerge, FileText, Check, GripVertical } from 'lucide-react';
import type { SchemaLabel, DocTypeSchemaConfig, MergeRule, MergePolicy } from './LabelSchemaSettings';
import { DatasetDefinition, datasetKeys, SUM_FILTER_OPS } from './datasetStore';

// Extra settings of the v1 Label Schema drawer, brought level with the UAT site's drawer:
// sample document, per-doc-type source options (default template, Excel read mode, Dataset binding,
// constants, row split, fallbacks), per-field options (collapse rows, cell / XML path, central name +
// transforms, table role, sum fields) and the page-merge rules / merge policy.

const POPUP = '!z-[2100]';
const selCls = 'min-w-[160px]';
const inputCls = 'font-sans text-xs text-slate-800 bg-white border border-slate-200 rounded-[4px] px-2.5 py-1 h-[28px] focus:outline-none focus:border-[#1f5df9] focus:ring-2 focus:ring-[#1f5df9]/10 hover:border-slate-300';
const hintCls = 'text-[11px] font-medium text-slate-400 leading-relaxed';
const subTitle = 'text-[11px] font-black text-slate-700 tracking-tight';
const addBtn = 'inline-flex items-center gap-1 self-start px-2.5 h-[26px] text-[11px] font-bold border border-dashed border-[#1f5df9]/50 text-[#1f5df9] rounded-[4px] bg-white cursor-pointer hover:bg-[#1f5df9]/5';
const delBtn = 'shrink-0 w-7 h-7 inline-flex items-center justify-center border border-transparent bg-transparent text-slate-400 rounded-[4px] cursor-pointer hover:text-rose-600 hover:bg-rose-50';

/* ------------------------------------------------------------------ shared option lists */

/** Field types of a Label Schema field (UAT: text, number, float, yes/no, date, currency, shipping mark, array, group, sum). */
export const FIELD_TYPE_OPTIONS: { value: string; th: string; en: string; helpTh: string; helpEn: string }[] = [
  { value: 'string', th: 'ข้อความ (Text)', en: 'Text', helpTh: 'เก็บตัวอักษรหรือข้อความทั่วไป เช่น ชื่อบริษัท, เลขที่เอกสาร', helpEn: 'Plain text such as a company name or a document number.' },
  { value: 'number', th: 'ตัวเลข (Number)', en: 'Number', helpTh: 'เก็บจำนวนเต็ม เช่น จำนวนชิ้น, จำนวนหีบห่อ (ถ้ามีทศนิยมให้เลือก "ทศนิยม (Float)")', helpEn: 'Whole numbers such as piece counts. Use Float for decimals.' },
  { value: 'float', th: 'ทศนิยม (Float)', en: 'Float', helpTh: 'เก็บตัวเลขที่มีจุดทศนิยม เช่น ราคาต่อหน่วย, ยอดเงิน', helpEn: 'Numbers with decimals such as a unit price or an amount.' },
  { value: 'boolean', th: 'ใช่/ไม่ใช่ (Yes/No)', en: 'Yes/No', helpTh: 'เก็บค่าจริงหรือเท็จ เช่น มีการชำระเงินแล้วหรือยัง', helpEn: 'A true or false value.' },
  { value: 'date', th: 'วันที่ (Date)', en: 'Date', helpTh: 'เก็บวันที่ ระบบช่วยตรวจและแปลงรูปแบบให้อัตโนมัติ', helpEn: 'A date; the format is checked and normalised for you.' },
  { value: 'currency', th: 'สกุลเงิน (Currency)', en: 'Currency', helpTh: 'เก็บสกุลเงินของเอกสาร เช่น $, ฿, USD — แปลงเป็นรหัสมาตรฐาน ISO 4217 ให้อัตโนมัติ ถ้าไม่มีหลักฐานชัดเจนจะเว้นว่างแทนการเดา', helpEn: 'The document currency, converted to an ISO 4217 code. Left empty rather than guessed.' },
  { value: 'shipping_mark', th: 'เครื่องหมายหีบห่อ (Shipping Mark)', en: 'Shipping mark', helpTh: 'ใช้กับ Shipping Mark / Case Mark อ่านตามตำแหน่งที่ตั้งกฎไว้ ถ้ากฎอ่านไม่เจอจะใช้ค่าที่ AI อ่านได้แทน ค่าที่ได้เป็นข้อความตามที่พิมพ์ ไม่แก้ไขหรือตัดต่อ', helpEn: 'For Shipping Mark / Case Mark fields; the text is kept exactly as printed.' },
  { value: 'array', th: 'ชุดข้อมูล (Array)', en: 'Array (table)', helpTh: 'ใช้เมื่อฟิลด์นี้มีข้อมูลซ้ำเป็นหลายรายการในเอกสารเดียว เช่น รายการสินค้า (มีฟิลด์ย่อยให้ตั้งค่าเพิ่ม)', helpEn: 'Repeating rows in one document, such as line items. Its columns are set inside.' },
  { value: 'group', th: 'กลุ่มคำนวณ (Group)', en: 'Group', helpTh: 'ใช้รวมฟิลด์ที่คำนวณได้ไว้เป็นหมวดเดียวกัน เช่น หมวดสรุปยอดรวมท้ายเอกสาร (ฟิลด์ย่อยเป็น "ผลรวม (Sum)" ได้)', helpEn: 'Groups calculated fields, such as a totals block at the end of the document.' },
  { value: 'sum', th: 'ผลรวม (Sum)', en: 'Sum', helpTh: 'ใช้เมื่อฟิลด์นี้ต้องรวมค่าจากหลายรายการในเอกสารเดียว เช่น น้ำหนักรวมของทุกรายการสินค้า (กรองรายการที่จะนับรวมได้)', helpEn: 'Adds up a column over the rows, optionally only the rows that match a filter.' },
];

export const typeOptions = (isTh: boolean, forSub = false) =>
  FIELD_TYPE_OPTIONS.filter(o => !(forSub && (o.value === 'array' || o.value === 'group'))).map(o => ({ value: o.value, label: isTh ? o.th : o.en }));

export const FieldTypeHelp: React.FC<{ isTh: boolean }> = ({ isTh }) => (
  <Popover
    trigger="click"
    placement="leftTop"
    zIndex={2100}
    title={isTh ? 'ประเภทฟิลด์แต่ละแบบคืออะไร' : 'What each field type means'}
    content={
      <dl className="m-0 max-w-[420px] flex flex-col gap-2 text-[12.5px]">
        {FIELD_TYPE_OPTIONS.map(o => (
          <div key={o.value}><dt className="font-bold text-slate-800">{isTh ? o.th : o.en}</dt><dd className="m-0 text-slate-500">{isTh ? o.helpTh : o.helpEn}</dd></div>
        ))}
      </dl>
    }
  >
    <button type="button" className="inline-flex items-center gap-1 p-0 border-0 bg-transparent text-[12px] text-slate-500 hover:text-[#1f5df9] cursor-pointer"><Info size={13} />{isTh ? 'ประเภทฟิลด์' : 'Field types'}</button>
  </Popover>
);

const TRANSFORMS: { value: string; th: string; en: string }[] = [
  { value: 'TRIM', th: 'ตัดช่องว่างส่วนเกิน', en: 'Trim extra spaces' },
  { value: 'UPPERCASE', th: 'เป็นตัวพิมพ์ใหญ่ · abc → ABC', en: 'Uppercase · abc → ABC' },
  { value: 'LOWERCASE', th: 'เป็นตัวพิมพ์เล็ก · ABC → abc', en: 'Lowercase · ABC → abc' },
  { value: 'NORMALIZE_NUMBER', th: 'จัดรูปตัวเลข · 1,234.50 THB → 1234.5', en: 'Normalise number · 1,234.50 THB → 1234.5' },
  { value: 'NORMALIZE_DATE', th: 'จัดรูปวันที่ · 01/02/2026 → 2026-02-01', en: 'Normalise date · 01/02/2026 → 2026-02-01' },
  { value: 'REMOVE_PUNCTUATION', th: 'ตัดเครื่องหมายวรรคตอน · INV-001 → INV001', en: 'Remove punctuation · INV-001 → INV001' },
  { value: 'EXTRACT_NUMBER', th: 'ดึงเฉพาะตัวเลข · 12 CARTONS → 12', en: 'Extract number · 12 CARTONS → 12' },
  { value: 'EXTRACT_CUSTOM_KEY', th: 'จับคำที่กำหนดเอง · FOBSHA → FOB (ใส่คำเอง)', en: 'Match custom words · FOBSHA → FOB' },
];

const COLLAPSE_OPTIONS = (isTh: boolean, withFollow: boolean) => [
  ...(withFollow ? [{ value: 'FOLLOW_TABLE', label: isTh ? 'ตามตาราง' : 'Follow the table' }] : []),
  { value: 'JOIN', label: isTh ? 'รวมข้อความ' : 'Join text' },
  { value: 'SUM', label: isTh ? 'บวกตัวเลข' : 'Add numbers' },
  { value: 'FIRST', label: isTh ? 'เอาค่าแรก' : 'First value' },
  { value: 'LAST', label: isTh ? 'เอาค่าสุดท้าย' : 'Last value' },
];

const XLSX_READ_MODES = (isTh: boolean) => [
  { value: '', label: isTh ? 'ตามค่าเริ่มต้นของระบบ' : 'System default' },
  { value: 'ocr', label: isTh ? 'อ่านข้อมูลอัตโนมัติด้วย AI (ให้ AI จัดการให้เลย)' : 'Read automatically with AI' },
  { value: 'markdown', label: isTh ? 'อ่านด้วย AI (เน้นวิเคราะห์โครงสร้างตาราง)' : 'Read with AI (focus on table structure)' },
  { value: 'cells', label: isTh ? 'อ่านตามแบบฟอร์มเทมเพลต' : 'Read by template cells' },
];

/* ------------------------------------------------------------------ sample document (schema level) */

export const SampleDocumentField: React.FC<{ isTh: boolean; isEditing: boolean; fileName?: string; onChange: (name?: string) => void }> = ({ isTh, isEditing, fileName, onChange }) => {
  const pick = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/png,image/jpeg,image/webp,.xlsx,.xlsm,.xls';
    input.onchange = (e: any) => {
      const file: File | undefined = e.target.files?.[0];
      if (!file) return;
      const isSheet = /\.(xlsx|xlsm|xls)$/i.test(file.name);
      const isImage = /^image\/(png|jpeg|webp)$/.test(file.type);
      if (!isSheet && !isImage) { message.error(isTh ? 'รองรับเฉพาะภาพ PNG, JPEG, WEBP หรือไฟล์ Excel' : 'Only PNG, JPEG, WEBP images or Excel files are accepted'); return; }
      const max = (isSheet ? 15 : 5) * 1024 * 1024;
      if (file.size > max) { message.error(isTh ? `ไฟล์ใหญ่เกิน ${isSheet ? 15 : 5} MB` : `File is larger than ${isSheet ? 15 : 5} MB`); return; }
      onChange(file.name);
    };
    input.click();
  };
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-black text-[#010136] uppercase tracking-wider">{isTh ? 'ตัวอย่างเอกสาร' : 'SAMPLE DOCUMENT'} <span className="text-slate-400 font-medium normal-case">(optional)</span></label>
      {!isEditing ? (
        <p className={`${hintCls} m-0`}>{isTh ? 'บันทึก schema ก่อน จึงอัปโหลดตัวอย่างเอกสารได้' : 'Save the schema first, then you can upload a sample document.'}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          {fileName ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600"><FileText size={14} /><span className="max-w-[320px] truncate">{fileName}</span></span>
          ) : null}
          <button type="button" onClick={pick} className="h-[28px] px-3 text-xs font-bold border border-slate-200 rounded-[4px] bg-white cursor-pointer hover:border-[#1f5df9] hover:text-[#1f5df9]">{fileName ? (isTh ? 'เปลี่ยนไฟล์' : 'Change file') : (isTh ? 'อัปโหลด' : 'Upload')}</button>
          {fileName && <button type="button" onClick={() => onChange(undefined)} className="h-[28px] px-3 text-xs font-bold border border-slate-200 rounded-[4px] bg-white cursor-pointer hover:border-rose-300 hover:text-rose-600">{isTh ? 'ลบตัวอย่าง' : 'Remove sample'}</button>}
        </div>
      )}
      <p className={`${hintCls} m-0`}>{isTh ? 'ภาพ PNG, JPEG หรือ WEBP ไม่เกิน 5 MB หรือไฟล์ Excel ไม่เกิน 15 MB ผู้อัปโหลดเอกสารจะเปิดดูตัวอย่างนี้ได้เมื่อเลือก template นี้' : 'PNG, JPEG or WEBP up to 5 MB, or an Excel file up to 15 MB. People uploading documents can open this sample when they pick this template.'}</p>
    </div>
  );
};

/* ------------------------------------------------------------------ per doc type extras */

interface DocTypeExtrasProps {
  isTh: boolean;
  config: DocTypeSchemaConfig;
  datasets: DatasetDefinition[];
  otherDefaultName: string | null;
  onChange: (patch: Partial<DocTypeSchemaConfig>) => void;
  onFillFromDataset: () => void;
}

export const DocTypeExtras: React.FC<DocTypeExtrasProps> = ({ isTh, config, datasets, otherDefaultName, onChange, onFillFromDataset }) => {
  const t = (th: string, en: string) => (isTh ? th : en);
  const method = config.extractionMethod || 'ai';
  const ds = datasets.find(d => d.id === config.datasetDefinitionId);
  const keys = datasetKeys(ds);
  const tableLabel = config.labels.find(l => l.type === 'array');
  const columnNames = (tableLabel?.subLabels || []).map(s => s.name).filter(Boolean);
  const allNames = config.labels.filter(l => l.type !== 'array' && l.name.trim()).map(l => l.name);
  const constants = config.constants || {};
  const used = new Set<string>();
  config.labels.forEach(l => { (l.canonicals || (l.canonical ? [l.canonical] : [])).forEach(c => used.add(c)); (l.subLabels || []).forEach(s => (s.canonicals || (s.canonical ? [s.canonical] : [])).forEach(c => used.add(`lineItems.${c}`))); });
  const slots = [
    ...keys.header.map(k => ({ slot: k, key: k, scope: t('หัวเอกสาร', 'Header') })),
    ...keys.columns.map(k => ({ slot: `lineItems.${k}`, key: k, scope: t('ตาราง', 'Table') })),
  ];
  const empty = slots.filter(s => !used.has(s.slot) && !(constants[s.slot] || '').trim());
  const filled = slots.filter(s => (constants[s.slot] || '').trim());
  const setConst = (slot: string, v: string) => onChange({ constants: { ...constants, [slot]: v } });
  const rowSplit = config.rowSplit || { enabled: false, keyColumn: '', mode: 'AUTO' };
  const fallbacks = config.datasetFallbacks || [];
  const mdCols = config.markdownColumns || [];

  return (
    <div className="px-4 pt-3 space-y-3">
      {/* default template */}
      <div className="border border-slate-200 rounded-[8px] p-4 bg-white space-y-1.5 shadow-3xs">
        <Checkbox checked={!!config.isDefault} onChange={e => onChange({ isDefault: e.target.checked })}>
          <span className="text-xs font-bold text-slate-800">{t('ใช้เป็น Template เริ่มต้นของประเภทเอกสารนี้', 'Use as the default template for this document type')}</span>
        </Checkbox>
        <p className={`${hintCls} m-0 pl-6`}>{t('ใช้เมื่ออัปโหลดแล้วไม่ได้เลือก Template — ถ้าประเภทเอกสารนี้มีหลาย Template และไม่มีอันไหนตั้งเป็นค่าเริ่มต้น ระบบจะไม่เดาให้ และจะอ่านไฟล์ไม่สำเร็จ', 'Used when a file is uploaded without picking a template. If this document type has several templates and none is the default, the system does not guess and the file cannot be read.')}</p>
        {config.isDefault && otherDefaultName && (
          <p className="m-0 pl-6 text-[11px] font-bold text-amber-600">{t(`ตอนนี้ "${otherDefaultName}" เป็นค่าเริ่มต้นอยู่ — การบันทึกจะย้ายค่าเริ่มต้นมาที่ Schema นี้`, `"${otherDefaultName}" is the default now. Saving moves the default to this schema.`)}</p>
        )}
      </div>

      {/* Excel options */}
      {method === 'excel' && (
        <div className="border border-slate-200 rounded-[8px] p-4 bg-white space-y-2.5 shadow-3xs">
          <Checkbox checked={!!config.xlsxAllSheets} onChange={e => onChange({ xlsxAllSheets: e.target.checked })}>
            <span className="text-xs font-bold text-slate-800">{t('ไฟล์นี้มี 1 ใบต่อ 1 ชีต — อ่านทุกชีตเป็นคนละเอกสาร', 'One document per sheet: read every sheet as its own document')}</span>
          </Checkbox>
          <p className={`${hintCls} m-0 pl-6`}>{t('ใช้กับไฟล์ที่แยกใบไว้เป็นชีตอยู่แล้ว ระบบจะอ่านทุกชีตด้วยตำแหน่งเซลล์ชุดเดียวกันนี้ ชีตที่ไม่มีข้อมูลตรงตำแหน่งจะถูกข้าม ถ้าไม่ติ๊ก ระบบอ่านชีตเดียวตามที่ระบุในตำแหน่งเซลล์', 'For files already split into one sheet per document. Every sheet is read with this one set of cell positions; sheets with nothing at those cells are skipped. Unticked, one sheet is read as named in the cell positions.')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <span className={subTitle}>{t('วิธีอ่านไฟล์ Excel', 'How to read the Excel file')}</span>
            <Select size="small" className="min-w-[320px]" classNames={{ popup: { root: POPUP } }} value={config.xlsxReadMode || ''} options={XLSX_READ_MODES(isTh)} onChange={v => onChange({ xlsxReadMode: v })} />
          </div>
          <p className={`${hintCls} m-0`}>{t('"อ่านตามแบบฟอร์มเทมเพลต" อ่านตามตำแหน่งเซลล์ที่กำหนดไว้ — เลือกเมื่อกำหนดตำแหน่งเซลล์ครบและตรวจแล้ว แบบอื่นให้ AI อ่าน (ช้ากว่า แต่อ่านกล่องข้อความ โลโก้ และไฟล์ที่ยังไม่ได้เลือกตำแหน่งได้)', '"Read by template cells" reads the cell positions you set, so choose it once all positions are set and checked. The other modes let the AI read (slower, but it reads text boxes, logos and files with no positions yet).')}</p>
          {config.xlsxReadMode === 'markdown' && (
            <div className="pl-3 border-l-2 border-slate-100 space-y-2">
              <div className="flex flex-wrap items-center gap-2"><span className={subTitle}>{t('AI อ่านเฉพาะคอลัมน์', 'Columns the AI reads')}</span>
                <Select size="small" mode="tags" className="min-w-[320px]" classNames={{ popup: { root: POPUP } }} value={mdCols} placeholder="ITEM, DESCRIPTION, QTY" onChange={v => onChange({ markdownColumns: v })} open={false} /></div>
              <div className="flex flex-wrap items-center gap-3">
                <span className={subTitle}>{t('อ่านทีละ', 'Read')}</span>
                <input className={`${inputCls} w-[72px]`} value={config.markdownRowsPerPart ?? ''} placeholder="60" inputMode="numeric" onChange={e => onChange({ markdownRowsPerPart: e.target.value.replace(/\D/g, '') ? Number(e.target.value.replace(/\D/g, '')) : undefined })} />
                <span className={hintCls}>{t('แถวต่อรอบ', 'rows per pass')}</span>
                <Checkbox checked={!!config.markdownRepeatMerged} onChange={e => onChange({ markdownRepeatMerged: e.target.checked })}><span className="text-xs">{t('ทำซ้ำค่าของเซลล์ที่ผสานในทุกแถว', 'Repeat merged-cell values on every row')}</span></Checkbox>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Dataset binding */}
      <div className="border border-slate-200 rounded-[8px] p-4 bg-white space-y-3 shadow-3xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className={subTitle}>{t('แปลงเข้า Dataset', 'Convert into a Dataset')}</span>
          <Select size="small" allowClear className="min-w-[280px]" classNames={{ popup: { root: POPUP } }} value={config.datasetDefinitionId || undefined}
            placeholder={t('ไม่แปลง — ใช้ชื่อ field ตามที่ตั้งไว้', 'No conversion: keep the field names as set')}
            options={datasets.map(d => ({ value: d.id, label: d.name }))}
            onChange={v => onChange({ datasetDefinitionId: v || undefined })} />
          <Tooltip title={t('สร้างฟิลด์ตามชื่อฟิลด์กลางของ Dataset ที่เลือก (ข้ามชื่อที่มีอยู่แล้ว)', 'Creates a field for each central name of the chosen Dataset, skipping names already there')}>
            <button type="button" disabled={!ds} onClick={onFillFromDataset} className="h-[24px] px-2.5 text-[11px] font-bold border border-slate-200 rounded-[4px] bg-white cursor-pointer hover:border-[#1f5df9] hover:text-[#1f5df9] disabled:opacity-40 disabled:cursor-not-allowed">{t('เติมฟิลด์จาก Dataset', 'Fill fields from the Dataset')}</button>
          </Tooltip>
        </div>

        {ds && (
          <>
            {/* constants */}
            {(empty.length > 0 || filled.length > 0) && (
              <div className="space-y-1.5">
                <span className={subTitle}>{t('ค่าคงที่ของชื่อกลาง', 'Constants for central names')}</span>
                <p className={`${hintCls} m-0`}>{t('ค่าคงที่ใช้เมื่อไม่มี field ไหนมีค่า — ', 'A constant is used when no field has a value. ')}<b>{t('ช่องที่ว่าง', 'Empty boxes')}</b>{t(' คือชื่อที่ยังไม่มี field ไหนเลือก และจะไม่มีค่าในผลลัพธ์ · ', ' are names no field picked, so they stay empty in the result. ')}<b>{t('ช่องที่มีค่า', 'Filled boxes')}</b>{t(' คือค่าคงที่ที่ใช้อยู่จริง ลบทิ้งได้จากตรงนี้', ' are constants in use and can be cleared here.')}</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                  {[...filled, ...empty.slice(0, 40)].map(s => (
                    <div key={s.slot} className="flex items-center gap-2">
                      <code className="text-[11px] text-slate-700 shrink-0 w-[150px] truncate" title={s.key}>{s.key}</code>
                      <span className="text-[10px] text-slate-400 shrink-0 w-[52px]">{s.scope}</span>
                      <Tooltip title={t('ใช้เมื่อไม่มีฟิลด์ไหนมีค่า — เช่นสกุลเงินที่เอกสารไม่ได้พิมพ์ไว้', 'Used when no field has a value, e.g. a currency the document does not print')}>
                        <input className={`${inputCls} flex-1 min-w-0`} maxLength={200} value={constants[s.slot] || ''} placeholder={t('ค่าคงที่ (ถ้ามี)', 'Constant (optional)')} onChange={e => setConst(s.slot, e.target.value)} />
                      </Tooltip>
                    </div>
                  ))}
                </div>
                {empty.length > 40 && <p className={`${hintCls} m-0`}>{t(`แสดง 40 ชื่อแรก จากที่ยังว่างทั้งหมด ${empty.length} ชื่อ`, `Showing the first 40 of ${empty.length} empty names`)}</p>}
              </div>
            )}

            {/* row split */}
            {tableLabel && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2"><span className={subTitle}>{t('การแบ่งแถวหลัก / แถวย่อย', 'Split into main rows and sub rows')}</span>
                  <Switch size="small" checked={!!rowSplit.enabled} onChange={v => onChange({ rowSplit: { ...rowSplit, enabled: v } })} /></div>
                {rowSplit.enabled && (
                  <div className="space-y-1.5 pl-3 border-l-2 border-slate-100">
                    <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-slate-600 w-[110px]">{t('คอลัมน์รหัสสินค้า', 'Item code column')}</span>
                      <Select size="small" className="min-w-[240px]" classNames={{ popup: { root: POPUP } }} value={rowSplit.keyColumn || undefined} placeholder={t('เลือกคอลัมน์ที่เก็บรหัสสินค้า', 'Pick the column holding the item code')}
                        options={columnNames.map(n => ({ value: n, label: n }))} onChange={v => onChange({ rowSplit: { ...rowSplit, keyColumn: v } })} /></div>
                    <div className="flex flex-wrap items-center gap-2"><span className="text-xs text-slate-600 w-[110px]">{t('โหมด', 'Mode')}</span>
                      <Select size="small" className="min-w-[240px]" classNames={{ popup: { root: POPUP } }} value={rowSplit.mode || 'AUTO'} options={[{ value: 'AUTO', label: t('อัตโนมัติ (AUTO)', 'Automatic (AUTO)') }]} onChange={v => onChange({ rowSplit: { ...rowSplit, mode: v } })} /></div>
                    <p className={`${hintCls} m-0`}>{t('ไม่ต้องกำหนดความยาวรหัสหรือวิธีผูก ระบบตรวจโครงสร้างรหัสของแต่ละเอกสารเอง และจะแบ่งก็ต่อเมื่อโครงสร้างสม่ำเสมอ ไม่เช่นนั้นอ่านตารางตามเดิม', 'No code length or binding needed. The system checks each document\'s code structure and only splits when it is consistent; otherwise the table is read as before.')}</p>
                    {!rowSplit.keyColumn && <p className="m-0 text-[11px] font-bold text-amber-600">{t('ยังไม่ได้เลือกคอลัมน์รหัส — จะไม่บันทึกการแบ่งแถวจนกว่าจะเลือก', 'No code column picked yet. The row split is not saved until one is picked.')}</p>}
                  </div>
                )}
              </div>
            )}

            {/* fallbacks */}
            <div className="space-y-1.5">
              <span className={subTitle}>{t('ค่าสำรองของ dataset (ใช้เมื่อค่าหลักว่างหรือเป็น 0)', 'Dataset fallbacks (used when the main value is empty or 0)')}</span>
              {fallbacks.map((fb, i) => (
                <div key={i} className="flex flex-wrap items-center gap-2">
                  <Select size="small" showSearch className="min-w-[200px]" classNames={{ popup: { root: POPUP } }} value={fb.key || undefined} placeholder={t('ฟิลด์ dataset', 'Dataset field')}
                    options={[...keys.header, ...keys.computed].filter(k => k === fb.key || !fallbacks.some(x => x.key === k)).map(k => ({ value: k, label: k }))}
                    onChange={v => onChange({ datasetFallbacks: fallbacks.map((x, j) => j === i ? { ...x, key: v } : x) })} />
                  <Select size="small" mode="tags" className="min-w-[280px] flex-1" classNames={{ popup: { root: POPUP } }} value={fb.sources} placeholder={t('ฟิลด์ที่อ่านได้ เรียงตามลำดับที่จะใช้', 'Fields to read, in the order to use')}
                    options={allNames.map(n => ({ value: n, label: n }))}
                    onChange={v => onChange({ datasetFallbacks: fallbacks.map((x, j) => j === i ? { ...x, sources: v } : x) })} />
                  <button type="button" aria-label={t('ลบค่าสำรอง', 'Remove fallback')} className={delBtn} onClick={() => onChange({ datasetFallbacks: fallbacks.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
                </div>
              ))}
              <button type="button" className={addBtn} onClick={() => onChange({ datasetFallbacks: [...fallbacks, { key: '', sources: [] }] })}><Plus size={12} />{t('เพิ่มฟิลด์', 'Add field')}</button>
              <p className={`${hintCls} m-0`}>{t('ใช้ค่าแรกในรายการที่ไม่ว่างและไม่ใช่ 0 ถ้าไม่มีเลยจะแสดงว่าง ค่าที่ได้เป็นของเอกสารนั้นเอง ไม่ถูกบวกรวมกับเอกสารอื่นในงาน มีผลตอนเปรียบเทียบครั้งถัดไป', 'Uses the first value in the list that is neither empty nor 0, otherwise empty. The value belongs to that document and is not added to other documents in the job. It applies from the next comparison.')}</p>
              <p className={`${hintCls} m-0`}>{t('แถวที่ยังไม่เลือกฟิลด์ dataset หรือยังไม่มีฟิลด์สำรอง (หรือเลือกฟิลด์ซ้ำ) จะไม่ถูกบันทึก', 'Rows with no Dataset field, no fallback field, or a duplicate Dataset field are not saved.')}</p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ per field extras */

interface FieldExtrasProps {
  isTh: boolean;
  config: DocTypeSchemaConfig;
  label: SchemaLabel;
  /** The array field this is a column of; absent for a top-level field. */
  parent?: SchemaLabel;
  ds?: DatasetDefinition;
  onChange: (patch: Partial<SchemaLabel>) => void;
}

export const FieldExtras: React.FC<FieldExtrasProps> = ({ isTh, config, label, parent, ds, onChange }) => {
  const t = (th: string, en: string) => (isTh ? th : en);
  const method = config.extractionMethod || 'ai';
  const type = label.type || 'string';
  const keys = datasetKeys(ds);
  const canonicals = label.canonicals || (label.canonical ? [label.canonical] : []);
  const isArray = type === 'array';
  const isSum = type === 'sum';
  const isGroup = type === 'group';
  const [customOpen, setCustomOpen] = useState(false);
  const arrays = config.labels.filter(l => l.type === 'array');
  const sumSources = arrays.flatMap((a, i) => (a.subLabels || []).filter(s => s.name.trim()).map(s => ({ value: i === 0 ? s.name : `${a.name}.${s.name}`, label: i === 0 ? s.name : `${a.name}: ${s.name}` })));
  const filterSource = (() => {
    const dot = (label.sumField || '').indexOf('.');
    const tk = dot < 0 ? null : (label.sumField || '').slice(0, dot);
    const target = arrays.find((a, i) => (tk === null ? i === 0 : a.name === tk));
    return (target?.subLabels || []).filter(s => s.name.trim());
  })();
  const transforms = label.transforms || [];
  const canonOptions = (parent?.type === 'array' ? keys.columns : keys.header.concat(keys.computed)).map(k => ({ value: k, label: k }));

  const setCanon = (v: string[]) => {
    const patch: Partial<SchemaLabel> = { canonicals: v, canonical: v[0] };
    if (!v.length) { patch.transforms = []; patch.customKeys = []; }
    onChange(patch);
  };

  const showPath = !isArray && !isSum && !isGroup;
  const hasAnything = showPath || isArray || isSum || (!!ds && !isGroup);
  if (!hasAnything) return null;

  return (
    <div className="mt-1.5 space-y-1.5">
      {/* Excel cell / XML path */}
      {showPath && method === 'excel' && (
        <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-500 w-[76px] shrink-0">{t('ช่องใน Excel', 'Excel cell')}</span>
          <input className={`${inputCls} flex-1 min-w-[160px] font-mono`} maxLength={200} value={label.excelCellRef || ''} placeholder="Sheet1!B4" onChange={e => onChange({ excelCellRef: e.target.value })} />
          <Tooltip title={config.excelSampleFileName ? t('เลือกเซลล์จากไฟล์ตัวอย่าง', 'Pick the cell from the sample file') : t('โหลดไฟล์ตัวอย่างก่อน จึงจะคลิกเลือกเซลล์ได้', 'Load a sample file first to pick cells')}>
            <span><button type="button" disabled={!config.excelSampleFileName} className="h-[28px] px-2.5 text-[11px] font-bold border border-slate-200 rounded-[4px] bg-white cursor-pointer hover:border-[#1f5df9] hover:text-[#1f5df9] disabled:opacity-40 disabled:cursor-not-allowed">{t('เลือกจากไฟล์', 'Pick from file')}</button></span>
          </Tooltip>
        </div>
      )}
      {showPath && method === 'xml' && (
        <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-500 w-[76px] shrink-0">{t('path ใน XML', 'XML path')}</span>
          <input className={`${inputCls} flex-1 min-w-[160px] font-mono`} maxLength={200} value={label.xmlPath || ''} placeholder="Invoice.Header.InvoiceNo" onChange={e => onChange({ xmlPath: e.target.value })} />
          <Tooltip title={config.xmlSampleFileName ? t('เลือก tag จากไฟล์ตัวอย่าง', 'Pick the tag from the sample file') : t('โหลดไฟล์ตัวอย่างก่อน จึงจะเลือก path จากโครงสร้างได้', 'Load a sample file first to pick a path')}>
            <span><button type="button" disabled={!config.xmlSampleFileName} className="h-[28px] px-2.5 text-[11px] font-bold border border-slate-200 rounded-[4px] bg-white cursor-pointer hover:border-[#1f5df9] hover:text-[#1f5df9] disabled:opacity-40 disabled:cursor-not-allowed">{t('เลือกจาก XML', 'Pick from XML')}</button></span>
          </Tooltip>
        </div>
      )}

      {/* Array: collapse rows, table role, Excel table bounds */}
      {isArray && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <Tooltip title={t('รวมทุกแถวของตารางนี้เป็น 1 แถว เมื่อ AI อ่านเอกสาร (PDF, รูปภาพ, Excel ที่ให้ AI อ่าน) — XML และ Excel แบบอ่านตามเซลล์ไม่มีผล โหมดที่เลือกที่นี่คือค่าตั้งต้นของทุกคอลัมน์ แต่ละคอลัมน์เลือกเองได้', 'Collapses every row of this table into one when the AI reads the document. It has no effect for XML or cell-by-cell Excel. The mode chosen here is the default for every column; each column can override it.')}>
              <span><Checkbox checked={!!label.collapseRows} onChange={e => onChange({ collapseRows: e.target.checked ? 'JOIN' : undefined })}><span className="text-xs font-bold text-slate-700">{t('รวมแถว', 'Collapse rows')}</span></Checkbox></span>
            </Tooltip>
            {label.collapseRows && <Select size="small" className="min-w-[160px]" classNames={{ popup: { root: POPUP } }} value={label.collapseRows} options={COLLAPSE_OPTIONS(isTh, false)} onChange={v => onChange({ collapseRows: v })} />}
            <div className="flex items-center gap-2"><span className="text-[11px] font-bold text-slate-500">{t('ตารางนี้คือ', 'This table is')}</span>
              <Select size="small" allowClear className="min-w-[200px]" classNames={{ popup: { root: POPUP } }} value={label.tableRole || undefined} placeholder={t('ตารางหลัก (lineItems)', 'Main table (lineItems)')}
                options={[{ value: 'primary', label: t('ตารางหลัก (lineItems)', 'Main table (lineItems)') }, ...(ds?.additionalRowArrays || []).map(a => ({ value: a.key, label: `${t('ตารางเพิ่มเติม', 'Extra table')}: ${a.key}` }))]}
                onChange={v => onChange({ tableRole: v || undefined })} /></div>
          </div>
          {method === 'excel' && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[11px] font-bold text-slate-500">{t('ขอบเขตตาราง', 'Table range')}</span>
              <input className={`${inputCls} w-[200px] font-mono`} value={label.excelCellRef || ''} placeholder="Sheet1!A10:H40" maxLength={200} onChange={e => onChange({ excelCellRef: e.target.value })} />
              <span className="text-[11px] font-bold text-slate-500">{t('คอลัมน์หลัก', 'Key column')}</span>
              <input className={`${inputCls} w-[64px] font-mono`} value={label.xlsxKeyColumn || ''} placeholder="B" maxLength={8} onChange={e => onChange({ xlsxKeyColumn: e.target.value })} />
              <span className="text-[11px] font-bold text-slate-500">{t('จบตารางเมื่อ', 'Stop when')}</span>
              <input className={`${inputCls} w-[160px] font-mono`} value={label.xlsxStopWhen || ''} placeholder="^Total:" maxLength={200} onChange={e => onChange({ xlsxStopWhen: e.target.value })} />
            </div>
          )}
        </div>
      )}

      {/* Column of a table: collapse mode */}
      {parent && parent.collapseRows && (
        <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-500 w-[76px] shrink-0">{t('รวมแถว', 'Collapse')}</span>
          <Select size="small" className="min-w-[160px]" classNames={{ popup: { root: POPUP } }} value={label.collapseRows || 'FOLLOW_TABLE'} options={COLLAPSE_OPTIONS(isTh, true)} onChange={v => onChange({ collapseRows: v === 'FOLLOW_TABLE' ? undefined : v })} /></div>
      )}

      {/* Sum field */}
      {isSum && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-500 w-[130px] shrink-0">{t('ผลรวมของ', 'Sum of')}</span>
            <Select size="small" className="min-w-[240px]" classNames={{ popup: { root: POPUP } }} value={label.sumField || undefined} placeholder={t('เลือกคอลัมน์', 'Pick a column')} options={sumSources} onChange={v => onChange({ sumField: v, filterField: undefined })} /></div>
          <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-500 w-[130px] shrink-0">{t('กรองเฉพาะ (ไม่บังคับ)', 'Only rows where (optional)')}</span>
            <Select size="small" allowClear className="min-w-[240px]" classNames={{ popup: { root: POPUP } }} value={label.filterField || undefined} placeholder={t('ไม่กรอง', 'No filter')} options={filterSource.map(s => ({ value: s.name, label: s.name }))} onChange={v => onChange({ filterField: v || undefined })} />
            {label.filterField && <>
              <Select size="small" className="min-w-[160px]" classNames={{ popup: { root: POPUP } }} value={label.filterOp || 'equal'} options={SUM_FILTER_OPS.map(o => ({ value: o.value, label: isTh ? o.th : o.en }))} onChange={v => onChange({ filterOp: v })} />
              <input className={`${inputCls} w-[160px]`} maxLength={200} value={label.filterValue || ''} placeholder={t('ค่าที่ต้องตรง', 'Value to match')} onChange={e => onChange({ filterValue: e.target.value })} />
            </>}
          </div>
        </div>
      )}

      {/* Central name (Dataset) + transforms */}
      {ds && !isGroup && !isArray && !isSum && (
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-500 w-[76px] shrink-0">{t('ชื่อกลาง', 'Central name')}</span>
            <Select size="small" mode="multiple" allowClear showSearch className="min-w-[260px] flex-1" classNames={{ popup: { root: POPUP } }} value={canonicals} placeholder={t('ไม่จับคู่ — ใช้ชื่อ field ตามที่ตั้งไว้', 'Not mapped: keep the field name')}
              options={canonOptions} onChange={setCanon} /></div>
          {canonicals.length > 0 && (
            <div className="flex flex-wrap items-center gap-2"><span className="text-[11px] font-bold text-slate-500 w-[76px] shrink-0">{t('แปลงค่า', 'Transforms')}</span>
              <Select size="small" mode="multiple" allowClear className="min-w-[260px] flex-1" classNames={{ popup: { root: POPUP } }} value={transforms} placeholder={t('ไม่แปลง', 'None')}
                options={TRANSFORMS.map(x => ({ value: x.value, label: isTh ? x.th : x.en }))} onChange={v => onChange({ transforms: v })} />
              {transforms.includes('EXTRACT_CUSTOM_KEY') && (
                <button type="button" onClick={() => setCustomOpen(true)} className={`h-[24px] px-2.5 text-[11px] font-bold border rounded-[4px] bg-white cursor-pointer ${(label.customKeys || []).length ? 'border-slate-200 hover:border-[#1f5df9] hover:text-[#1f5df9]' : 'border-amber-300 text-amber-600'}`}>
                  {(label.customKeys || []).length ? t(`ตั้งค่าคำ (${(label.customKeys || []).length})`, `Words (${(label.customKeys || []).length})`) : t('ยังไม่ได้ใส่คำ · ตั้งค่า', 'No words yet · set')}
                </button>
              )}
            </div>
          )}
        </div>
      )}

      <Modal open={customOpen} centered zIndex={2200} destroyOnHidden onCancel={() => setCustomOpen(false)} onOk={() => setCustomOpen(false)} okText={t('เสร็จสิ้น', 'Done')} cancelButtonProps={{ style: { display: 'none' } }} title={t('คำที่ต้องการจับ', 'Words to match')}>
        <Select mode="tags" className="w-full" open={false} value={label.customKeys || []} onChange={v => onChange({ customKeys: v })} placeholder="FOB, CIF, EXW" />
        <p className={`${hintCls} mt-2 mb-0`}>{t('ค่าที่ขึ้นต้นด้วยคำเหล่านี้ หรือมีคำเหล่านี้เป็นคำเต็ม จะถูกแทนด้วยคำนั้น เช่น FOBSHA, FOB SHANGHAI → FOB ใช้คำที่ยาวที่สุดที่เจอ ถ้าเจอคนละคำที่ยาวเท่ากัน (เช่น FOB CIF) หรือไม่เจอเลย ค่าเดิมจะไม่ถูกเปลี่ยน ค่าที่ยาวเกิน 100 ตัวอักษรไม่ถูกแตะ', 'Values starting with these words, or containing them as whole words, are replaced by that word, e.g. FOBSHA, FOB SHANGHAI → FOB. The longest match wins; if two different words tie (e.g. FOB CIF) or none matches, the value is left alone. Values over 100 characters are not touched.')}</p>
      </Modal>
    </div>
  );
};

/* ------------------------------------------------------------------ page-merge rules and merge policy */

const MERGE_OPS = (isTh: boolean) => [
  { value: 'equal', label: isTh ? 'เท่ากับ (equal)' : 'equals' },
  { value: 'contains', label: isTh ? 'มีข้อความ (contains)' : 'contains' },
  { value: 'regex', label: isTh ? 'รูปแบบ (regex)' : 'regex' },
  { value: 'range', label: isTh ? 'ใกล้เคียง (range)' : 'range' },
];

const EMPTY_POLICY: MergePolicy = {};

interface MergeSettingsProps {
  isTh: boolean;
  configs: DocTypeSchemaConfig[];
  rules: MergeRule[];
  policy: MergePolicy | undefined;
  onRules: (r: MergeRule[]) => void;
  onPolicy: (p: MergePolicy) => void;
}

export const MergeSettings: React.FC<MergeSettingsProps> = ({ isTh, configs, rules, policy, onRules, onPolicy }) => {
  const t = (th: string, en: string) => (isTh ? th : en);
  const p = policy || EMPTY_POLICY;
  const set = (patch: Partial<MergePolicy>) => onPolicy({ ...p, ...patch });
  const headerNames = Array.from(new Set(configs.flatMap(c => c.labels.filter(l => l.type !== 'array' && l.name.trim()).map(l => l.name))));
  const columnNames = Array.from(new Set(configs.flatMap(c => c.labels.filter(l => l.type === 'array').flatMap(l => (l.subLabels || []).map(s => s.name).filter(Boolean)))));
  const hdrOpts = headerNames.map(n => ({ value: n, label: n }));
  const colOpts = columnNames.map(n => ({ value: n, label: n }));
  const fieldOpts = [...hdrOpts, ...colOpts.filter(c => !headerNames.includes(c.value))];
  const hasFields = fieldOpts.length > 0;
  const patterns = p.leadPatterns || [];
  const compose = p.compose || [];
  const sw = (on: boolean | undefined, v: (b: boolean) => void, label: string) => (
    <div className="flex items-center gap-2"><span className={subTitle}>{label}</span><Switch size="small" checked={!!on} onChange={v} /></div>
  );

  return (
    <div className="space-y-5">
      {/* Merge rules */}
      <div className="space-y-2">
        <div className="flex items-center gap-2"><GitMerge size={15} className="text-[#1f5df9]" /><span className="text-xs font-black text-[#010136] uppercase tracking-wider">{t('กฎรวมหน้าเอกสาร', 'Page merge rules')}</span></div>
        <p className={`${hintCls} m-0`}>{t('รวมหลายหน้าที่ต่อเนื่องกันให้เป็นเอกสารเดียว เมื่อค่าฟิลด์ที่เลือกตรงกัน (ไม่บังคับ) — คนละเรื่องกับการจับคู่แถวตอนเปรียบเทียบ ซึ่งตั้งที่ Comparison Rule', 'Joins consecutive pages into one document when the chosen field matches (optional). Not the same as matching rows during comparison, which is set in the Comparison Rule.')}</p>
        {rules.length === 0 && <p className={`${hintCls} m-0 italic`}>{t('ยังไม่มีกฎรวมหน้าสำหรับสคีมานี้', 'No page merge rule for this schema yet.')}</p>}
        {rules.map((r, i) => {
          const upd = (patch: Partial<MergeRule>) => onRules(rules.map((x, j) => j === i ? { ...x, ...patch } : x));
          return (
            <div key={i} className="flex flex-wrap items-center gap-2 p-2 bg-slate-50/60 border border-slate-200/60 rounded-[6px]">
              <Select size="small" showSearch className="min-w-[180px]" classNames={{ popup: { root: POPUP } }} value={r.field || undefined} placeholder={t('ฟิลด์', 'Field')} options={fieldOpts} onChange={v => upd({ field: v })} />
              <Select size="small" className="min-w-[170px]" classNames={{ popup: { root: POPUP } }} value={r.op} options={MERGE_OPS(isTh)} onChange={v => upd({ op: v })} />
              {(r.op === 'contains' || r.op === 'regex') && <input className={`${inputCls} w-[160px] font-mono`} value={r.pattern || ''} maxLength={500} placeholder={r.op === 'regex' ? '^INV-' : t('คำที่ต้องมี', 'Word to find')} onChange={e => upd({ pattern: e.target.value })} />}
              {r.op === 'range' && <input className={`${inputCls} w-[110px]`} inputMode="decimal" value={r.tolerance ?? ''} placeholder={t('ค่าเผื่อ', 'Tolerance')} onChange={e => upd({ tolerance: e.target.value === '' ? null : Number(e.target.value) })} />}
              <Checkbox checked={r.ignoreCase !== false} onChange={e => upd({ ignoreCase: e.target.checked })}><span className="text-xs">{t('ไม่สนตัวพิมพ์', 'Ignore case')}</span></Checkbox>
              <Select size="small" className="min-w-[190px]" classNames={{ popup: { root: POPUP } }} value={r.onMissing || 'join'} options={[{ value: 'join', label: t('หน้าที่ไม่มีค่านี้: ต่อกับหน้าก่อนหน้า', 'No value: join the previous page') }, { value: 'split', label: t('หน้าที่ไม่มีค่านี้: เริ่มเป็นใบใหม่', 'No value: start a new document') }]} onChange={v => upd({ onMissing: v })} />
              <button type="button" aria-label={t('ลบกฎ', 'Remove rule')} className={delBtn} onClick={() => onRules(rules.filter((_, j) => j !== i))}><Trash2 size={14} /></button>
            </div>
          );
        })}
        <button type="button" disabled={!hasFields} className={`${addBtn} disabled:opacity-40 disabled:cursor-not-allowed`} onClick={() => onRules([...rules, { field: '', op: 'equal', pattern: '', tolerance: null, ignoreCase: true, onMissing: 'join' }])}><Plus size={12} />{t('เพิ่มกฎรวมหน้า', 'Add a page merge rule')}</button>
        {!hasFields && <p className={`${hintCls} m-0`}>{t('เพิ่มฟิลด์ในประเภทเอกสารด้านบนก่อน จึงจะเลือกฟิลด์สำหรับกฎรวมหน้าได้', 'Add fields to a document type above first; then you can pick a field for a page merge rule.')}</p>}
      </div>

      {/* Merge policy */}
      <div className="space-y-3">
        <div className="flex items-center gap-2"><GitMerge size={15} className="text-[#1f5df9]" /><span className="text-xs font-black text-[#010136] uppercase tracking-wider">{t('การรวมค่าเมื่อเอกสารมีหลายหน้า (Merge Policy)', 'Merge policy for multi-page documents')}</span></div>
        <p className={`${hintCls} m-0`}>{t('ไม่บังคับ ใช้เมื่อเอกสารหนึ่งฉบับมีหลายหน้า ถ้าไม่ตั้งค่า ระบบจะใช้ค่าแรกที่พบของแต่ละฟิลด์หัวเอกสาร และเรียงแถวของทุกหน้าต่อกัน', 'Optional, for documents with several pages. Left unset, the first value found is used for each header field and the rows of all pages are placed one after another.')}</p>

        <div className="space-y-1">
          <span className={subTitle}>{t('ฟิลด์หัวเอกสารที่ใช้ค่าจากหน้าสุดท้าย', 'Header fields taken from the last page')}</span>
          <Select size="small" mode="tags" allowClear className="w-full max-w-[560px]" classNames={{ popup: { root: POPUP } }} value={p.lastPageWins || []} placeholder={t('เลือกฟิลด์หัวเอกสาร', 'Pick header fields')} options={hdrOpts} onChange={v => set({ lastPageWins: v })} />
          <p className={`${hintCls} m-0`}>{t('ปกติระบบใช้ค่าแรกที่พบ เลือกฟิลด์ที่ค่าที่ถูกต้องอยู่หน้าสุดท้าย เช่น ชื่อและที่อยู่ของ Third-party operator ที่ต้องใช้แทนผู้ส่งออก', 'The first value found is normally used. Pick fields whose right value is on the last page, e.g. the name and address of a third-party operator used instead of the exporter.')}</p>
        </div>

        <div className="space-y-1.5">
          {sw(p.rowContinuationOn, v => set({ rowContinuationOn: v }), t('รวมแถวที่ถูกตัดขึ้นหน้าใหม่', 'Join rows cut across a page break'))}
          {p.rowContinuationOn && (
            <div className="pl-3 border-l-2 border-slate-100 space-y-1.5">
              <Select size="small" mode="tags" className="w-full max-w-[560px]" classNames={{ popup: { root: POPUP } }} value={p.keyColumns || []} placeholder={t('คอลัมน์ที่มีค่าทุกแถว เช่น ItemNo', 'Columns filled on every row, e.g. ItemNo')} options={colOpts} onChange={v => set({ keyColumns: v })} />
              <p className={`${hintCls} m-0`}>{t('ถ้าแถวแรกของหน้าถัดไปไม่มีค่าในคอลัมน์นี้ ระบบถือว่าเป็นส่วนที่เหลือของแถวสุดท้ายในหน้าก่อน และรวมเป็นแถวเดียว โดยเติมเฉพาะช่องที่แถวนั้นยังว่าง', 'If the first row of the next page has no value in this column, it is treated as the rest of the last row of the previous page and merged into it, filling only the cells still empty.')}</p>
              <span className={subTitle}>{t('คอลัมน์ข้อความที่ยาวข้ามหน้า', 'Text columns that run across a page')}</span>
              <Select size="small" mode="tags" allowClear className="w-full max-w-[560px]" classNames={{ popup: { root: POPUP } }} value={p.appendColumns || []} placeholder={t('เลือกคอลัมน์ข้อความ เช่น ProductDescription', 'Pick text columns, e.g. ProductDescription')} options={colOpts} onChange={v => set({ appendColumns: v })} />
              <p className={`${hintCls} m-0`}>{t('ถ้าข้อความถูกตัดขึ้นหน้าใหม่ ระบบนำส่วนที่เหลือมาต่อท้ายข้อความเดิม เลือกเฉพาะคอลัมน์ข้อความ ห้ามเลือกคอลัมน์จำนวนหรือรหัส', 'If text is cut onto a new page, the rest is appended to the original text. Pick text columns only, never quantity or code columns.')}</p>
              {sw(p.leadLinesOn, v => set({ leadLinesOn: v }), t('อ่านบรรทัดที่อยู่เหนือแถวแรกของหน้าถัดไป', 'Read the lines above the first row of the next page'))}
              {p.leadLinesOn && (
                <div className="pl-3 border-l-2 border-slate-100 space-y-1.5">
                  <Select size="small" showSearch allowClear className="min-w-[280px]" classNames={{ popup: { root: POPUP } }} value={p.leadColumn || undefined} placeholder={t('คอลัมน์ข้อความที่รับบรรทัดอื่น', 'Text column that receives the other lines')} options={colOpts} onChange={v => set({ leadColumn: v || undefined })} />
                  {patterns.map((lp, i) => (
                    <div key={i} className="flex flex-wrap items-center gap-2">
                      <Select size="small" showSearch className="min-w-[200px]" classNames={{ popup: { root: POPUP } }} value={lp.column || undefined} placeholder={t('คอลัมน์ที่จะเติม', 'Column to fill')} options={colOpts} onChange={v => set({ leadPatterns: patterns.map((x, j) => j === i ? { ...x, column: v } : x) })} />
                      <input className={`${inputCls} flex-1 min-w-[220px] font-mono`} maxLength={500} value={lp.pattern} placeholder={'HS CODE\\s*:?\\s*([0-9.]+)'} onChange={e => set({ leadPatterns: patterns.map((x, j) => j === i ? { ...x, pattern: e.target.value } : x) })} />
                      <button type="button" aria-label={t('ลบรูปแบบ', 'Remove pattern')} className={delBtn} onClick={() => set({ leadPatterns: patterns.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
                    </div>
                  ))}
                  <button type="button" className={addBtn} onClick={() => set({ leadPatterns: [...patterns, { column: '', pattern: '' }] })}><Plus size={12} />{t('เพิ่มรูปแบบ', 'Add pattern')}</button>
                  <p className={`${hintCls} m-0`}>{t('ใช้เมื่อส่วนที่เหลือของแถวที่ถูกตัดหายไปจากผลอ่าน ระบบจะอ่านบรรทัดที่พิมพ์อยู่เหนือแถวแรก บรรทัดที่ตรงกับรูปแบบจะเติมคอลัมน์ที่จับคู่ไว้ ถ้ารูปแบบมีวงเล็บ ระบบใช้เฉพาะค่าในวงเล็บ บรรทัดอื่นจะต่อท้ายคอลัมน์ข้อความ', 'Used when the rest of a cut row is missing from the read result. The lines printed above the first row are read; a line matching a pattern fills its column (only the bracketed part if the pattern has brackets), other lines are appended to the text column.')}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          {sw(p.attachmentFillOn, v => set({ attachmentFillOn: v }), t('ดึงรายละเอียดจากหน้าแนบ', 'Take details from the attached page'))}
          {p.attachmentFillOn && (
            <div className="pl-3 border-l-2 border-slate-100 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <input className={`${inputCls} w-[240px]`} maxLength={200} value={p.marker || ''} placeholder={t('ข้อความในแถว เช่น AS PER ATTACHMENT', 'Text in the row, e.g. AS PER ATTACHMENT')} onChange={e => set({ marker: e.target.value })} />
                <Select size="small" showSearch allowClear className="min-w-[220px]" classNames={{ popup: { root: POPUP } }} value={p.column || undefined} placeholder={t('คอลัมน์ที่จะเติม', 'Column to fill')} options={colOpts} onChange={v => set({ column: v || undefined })} />
              </div>
              <p className={`${hintCls} m-0`}>{t('แถวที่มีข้อความนี้และคอลัมน์ที่เลือกยังว่าง จะได้ค่าของคอลัมน์นั้นจากแถวในหน้าแนบ แล้วระบบลบแถวของหน้าแนบออก', 'A row with this text and an empty chosen column gets that column\'s value from the row on the attached page, and the attached page\'s row is then removed.')}</p>
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          {sw(p.keyFillOn, v => set({ keyFillOn: v }), t('เติมช่องว่างจากแถวที่จับคู่กันได้', 'Fill blanks from matching rows'))}
          {p.keyFillOn && (
            <div className="pl-3 border-l-2 border-slate-100 space-y-1.5">
              <Select size="small" showSearch allowClear className="min-w-[280px]" classNames={{ popup: { root: POPUP } }} value={p.keyFillKey || undefined} placeholder={t('คอลัมน์ที่ใช้จับคู่แถว เช่น Style', 'Column that matches rows, e.g. Style')} options={colOpts} onChange={v => set({ keyFillKey: v || undefined })} />
              <Select size="small" mode="tags" className="w-full max-w-[560px]" classNames={{ popup: { root: POPUP } }} value={p.keyFillColumns || []} placeholder={t('คอลัมน์ที่จะเติม เช่น ProductDescription', 'Columns to fill, e.g. ProductDescription')} options={colOpts} onChange={v => set({ keyFillColumns: v })} />
              <Select size="small" mode="tags" allowClear className="w-full max-w-[560px]" classNames={{ popup: { root: POPUP } }} value={p.keyFillDropRowsWithout || []} placeholder={t('ไม่บังคับ ลบแถวที่คอลัมน์เหล่านี้ว่างทั้งหมด', 'Optional: drop rows where all of these columns are empty')} options={colOpts} onChange={v => set({ keyFillDropRowsWithout: v })} />
              <p className={`${hintCls} m-0`}>{t('ใช้เมื่อค่าพิมพ์ครั้งเดียวในอีกหน้า เช่น คำอธิบายสินค้าในหน้าสรุป ระบบเติมช่องว่างด้วยค่าจากแถวอื่นที่ค่าในคอลัมน์จับคู่ตรงกัน ถ้าแถวเหล่านั้นให้ค่าไม่ตรงกัน ระบบเว้นว่างไว้', 'Used when a value is printed once on another page, e.g. a product description on a summary page. Blanks are filled from other rows with the same matching value; if those rows disagree the cell stays empty.')}</p>
            </div>
          )}
        </div>

        <div className="space-y-1">
          <span className={subTitle}>{t('เติมช่องว่างด้วยค่าจากแถวบน', 'Fill blanks with the value from the row above')}</span>
          <Select size="small" mode="tags" allowClear className="w-full max-w-[560px]" classNames={{ popup: { root: POPUP } }} value={p.carryForward || []} placeholder={t('เลือกคอลัมน์', 'Pick columns')} options={colOpts} onChange={v => set({ carryForward: v })} />
          <p className={`${hintCls} m-0`}>{t('ใช้เมื่อค่าพิมพ์เฉพาะแถวแรก เช่น เลขที่ใบกำกับ แถวที่ช่องนี้ว่างจะใช้ค่าของแถวบนที่ใกล้ที่สุด แถวที่อยู่ก่อนค่าแรกจะใช้ค่าแรกนั้น', 'Used when a value is printed on the first row only, e.g. an invoice number. A blank row takes the nearest value above it; rows before the first value take that first value.')}</p>
        </div>

        <div className="space-y-1.5">
          <span className={subTitle}>{t('ประกอบข้อความจากหลายคอลัมน์', 'Build text from several columns')}</span>
          {compose.map((c, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <Select size="small" showSearch className="min-w-[200px]" classNames={{ popup: { root: POPUP } }} value={c.to || undefined} placeholder={t('คอลัมน์ผลลัพธ์', 'Result column')} options={colOpts} onChange={v => set({ compose: compose.map((x, j) => j === i ? { ...x, to: v } : x) })} />
              <Select size="small" mode="tags" className="flex-1 min-w-[260px]" classNames={{ popup: { root: POPUP } }} value={c.from} placeholder={t('คอลัมน์ต้นทาง เลือกตามลำดับที่ต้องการต่อ', 'Source columns, in the order to join')} options={colOpts} onChange={v => set({ compose: compose.map((x, j) => j === i ? { ...x, from: v } : x) })} />
              <button type="button" aria-label={t('ลบกฎประกอบข้อความ', 'Remove compose rule')} className={delBtn} onClick={() => set({ compose: compose.filter((_, j) => j !== i) })}><Trash2 size={14} /></button>
            </div>
          ))}
          <button type="button" className={addBtn} onClick={() => set({ compose: [...compose, { to: '', from: [] }] })}><Plus size={12} />{t('เพิ่มกฎประกอบข้อความ', 'Add a compose rule')}</button>
          <p className={`${hintCls} m-0`}>{t('ใช้เมื่อข้อความของแถวต้องประกอบจากหลายคอลัมน์ เช่น ชื่อสินค้าพิมพ์เฉพาะหน้าแรก ระบบเขียนทับคอลัมน์ผลลัพธ์ด้วยคอลัมน์ต้นทางตามลำดับที่เลือก คั่นด้วยเว้นวรรค โดยทำหลังเติมค่าจากแถวบน ถ้าคอลัมน์ต้นทางว่างแม้คอลัมน์เดียว ระบบใช้ค่าเดิม ถ้ามีหลายกฎ ระบบทำจากบนลงล่าง ใช้กับเอกสารหน้าเดียวด้วยเมื่อมีกฎรวมหน้า', 'Used when a row\'s text must be built from several columns. The result column is overwritten with the source columns in the chosen order, joined by spaces, after the row-above fill. If any source column is empty the original value is kept. Several rules run top to bottom. It also applies to single-page documents when a page merge rule exists.')}</p>
        </div>
      </div>
    </div>
  );
};

export const ConfirmedBadge: React.FC = () => <Check size={12} />;

/* ------------------------------------------------------------------ "Schema Fields" list (laid out like the UAT drawer) */

type Section = 'Header' | 'Description' | 'Footer';

const SECTIONS: { key: Section; th: string; en: string; dot: string }[] = [
  { key: 'Header', th: 'ส่วนหัว (Header)', en: 'Header', dot: 'bg-blue-600' },
  { key: 'Description', th: 'รายการ (Description)', en: 'Description', dot: 'bg-emerald-500' },
  { key: 'Footer', th: 'ส่วนท้าย (Footer)', en: 'Footer', dot: 'bg-purple-600' },
];

interface SchemaFieldsEditorProps {
  isTh: boolean;
  config: DocTypeSchemaConfig;
  ds?: DatasetDefinition;
  onAdd: (section: Section) => void;
  onUpdate: (id: string, patch: Partial<SchemaLabel>) => void;
  onRemove: (id: string) => void;
  onAddSub: (id: string) => void;
  onUpdateSub: (id: string, subId: string, patch: Partial<SchemaLabel>) => void;
  onRemoveSub: (id: string, subId: string) => void;
  /** Drop `dragId` before `targetId` (or at the end of `section` when targetId is null). */
  onMove: (dragId: string, targetId: string | null, section: Section) => void;
}

export const SchemaFieldsEditor: React.FC<SchemaFieldsEditorProps> = ({ isTh, config, ds, onAdd, onUpdate, onRemove, onAddSub, onUpdateSub, onRemoveSub, onMove }) => {
  const t = (th: string, en: string) => (isTh ? th : en);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const typeSel = 'schema-type-select';

  const dragProps = (id: string) => ({
    draggable: true,
    onDragStart: (e: React.DragEvent) => {
      setDragId(id);
      e.dataTransfer.effectAllowed = 'move';
      const item = (e.currentTarget as HTMLElement).closest('[data-field-item]');
      if (item) e.dataTransfer.setDragImage(item, 0, 0);
    },
    onDragEnd: () => { setDragId(null); setOverId(null); },
  });

  const removeBtn = (onClick: () => void, title: string) => (
    <Tooltip title={title}><button type="button" aria-label={title} onClick={onClick} className="shrink-0 w-6 h-6 inline-flex items-center justify-center bg-transparent border-0 rounded-[4px] text-slate-400 cursor-pointer hover:text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button></Tooltip>
  );

  return (
    <div className="p-4 pt-3">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-black text-slate-800 tracking-tight uppercase">Schema Fields</span>
        <FieldTypeHelp isTh={isTh} />
      </div>
      <div className="flex flex-col gap-2">
        {SECTIONS.map(sect => {
          const fields = config.labels.filter(l => (l.section || 'Header') === sect.key);
          return (
            <div
              key={sect.key}
              className="flex flex-col gap-1.5 p-2 border border-slate-200/70 rounded-[8px] bg-slate-50/60"
              onDragOver={e => { if (dragId) e.preventDefault(); }}
              onDrop={e => { e.preventDefault(); if (dragId) onMove(dragId, null, sect.key); setDragId(null); setOverId(null); }}
            >
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-bold tracking-wide text-slate-600 uppercase"><span className={`w-2 h-2 rounded-full ${sect.dot}`} />{isTh ? sect.th : sect.en}<span className="px-1.5 py-px text-[10px] font-bold bg-white border border-slate-200 text-slate-500 rounded-[4px] normal-case tracking-normal">{fields.length}</span></span>
              </div>

              {fields.length === 0 && <div className="py-2.5 text-center text-[13px] text-slate-300 border border-dashed border-slate-200 rounded-[4px] bg-white/60">{t('ยังไม่มีฟิลด์ในส่วนนี้', 'No fields in this section yet')}</div>}

              {fields.map(label => {
                const isTable = label.type === 'array' || label.type === 'group';
                return (
                  <div
                    key={label.id}
                    data-field-item
                    onDragOver={e => { if (dragId && dragId !== label.id) { e.preventDefault(); e.stopPropagation(); setOverId(label.id); } }}
                    onDrop={e => { e.preventDefault(); e.stopPropagation(); if (dragId && dragId !== label.id) onMove(dragId, label.id, sect.key); setDragId(null); setOverId(null); }}
                    className={`flex flex-col border rounded-[6px] overflow-hidden bg-white transition-opacity ${dragId === label.id ? 'opacity-35' : ''} ${overId === label.id ? 'border-[#1f5df9]' : 'border-slate-200/80'}`}
                  >
                    <div className="flex items-center gap-2 px-2 py-1.5 bg-slate-50">
                      <span {...dragProps(label.id)} title={t('ลากเพื่อเรียงลำดับ', 'Drag to reorder')} className="flex items-center shrink-0 cursor-grab text-slate-400 active:cursor-grabbing"><GripVertical size={14} /></span>
                      <Input size="small" className="flex-1 min-w-0 !font-mono" maxLength={200} value={label.name} placeholder={t('ชื่อ field', 'field name')} onChange={e => onUpdate(label.id, { name: e.target.value })} />
                      <Select
                        size="small"
                        className={`${typeSel} !w-[150px] shrink-0`}
                        classNames={{ popup: { root: POPUP } }}
                        value={label.type || 'string'}
                        options={typeOptions(isTh)}
                        onChange={v => onUpdate(label.id, (v === 'array' || v === 'group') && !label.subLabels ? { type: v, subLabels: [] } : { type: v })}
                      />
                      {removeBtn(() => onRemove(label.id), t('ลบ Field', 'Delete field'))}
                    </div>
                    <input
                      type="text"
                      value={label.aiPrompt || ''}
                      onChange={e => onUpdate(label.id, { aiPrompt: e.target.value })}
                      placeholder={t('คำอธิบายสำหรับ OCR เช่น "The INVOICE # of the invoice"', 'Description for OCR, e.g. "The INVOICE # of the invoice"')}
                      className="w-full border-0 border-t border-dashed border-slate-200/80 px-2 py-1 text-xs italic bg-transparent text-slate-600 placeholder:text-slate-300 focus:outline-none focus:bg-slate-50 focus:not-italic"
                    />
                    <div className="px-3 pb-2">
                      <FieldExtras isTh={isTh} config={config} label={label} ds={ds} onChange={patch => onUpdate(label.id, patch)} />
                    </div>

                    {isTable && (
                      <div className="flex flex-col gap-1.5 px-2.5 py-2 bg-white border-t border-slate-200/80">
                        {(label.subLabels || []).map(sub => (
                          <div key={sub.id} className="flex flex-col border border-slate-200/80 rounded-[4px] overflow-hidden">
                            <div className="flex items-center gap-2 px-2 py-1 bg-slate-50/70">
                              <Input size="small" className="flex-1 min-w-0 !font-mono" maxLength={200} value={sub.name} placeholder={t('ชื่อ field ย่อย', 'sub-field name')} onChange={e => onUpdateSub(label.id, sub.id, { name: e.target.value })} />
                              <Select
                                size="small"
                                className="!w-[130px] shrink-0"
                                classNames={{ popup: { root: POPUP } }}
                                value={sub.type || 'string'}
                                options={typeOptions(isTh, true)}
                                onChange={v => onUpdateSub(label.id, sub.id, { type: v })}
                              />
                              {removeBtn(() => onRemoveSub(label.id, sub.id), t('ลบ field ย่อย', 'Delete sub-field'))}
                            </div>
                            <input
                              type="text"
                              value={sub.aiPrompt || ''}
                              onChange={e => onUpdateSub(label.id, sub.id, { aiPrompt: e.target.value })}
                              placeholder={t('คำอธิบายคอลัมน์ เช่น "Column DESCRIPTION OF GOODS"', 'Column description, e.g. "Column DESCRIPTION OF GOODS"')}
                              className="w-full border-0 border-t border-dashed border-slate-200/80 px-2 py-1 text-xs italic bg-transparent text-slate-600 placeholder:text-slate-300 focus:outline-none focus:bg-slate-50 focus:not-italic"
                            />
                            <div className="px-3 pb-1.5">
                              <FieldExtras isTh={isTh} config={config} label={sub} parent={label} ds={ds} onChange={patch => onUpdateSub(label.id, sub.id, patch)} />
                            </div>
                          </div>
                        ))}
                        <button type="button" onClick={() => onAddSub(label.id)} className={`${addBtn} !self-stretch justify-center`}><Plus size={12} />{t('เพิ่ม Field ย่อย', 'Add Sub Field')}</button>
                      </div>
                    )}
                  </div>
                );
              })}

              <button type="button" onClick={() => onAdd(sect.key)} className={`${addBtn} !self-stretch justify-center !h-[28px]`}><Plus size={12} />{t('เพิ่ม Field', 'Add Field')}</button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
