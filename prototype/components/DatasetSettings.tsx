import React, { useMemo, useState } from 'react';
import { Drawer, Select, Input, Modal, Popover, Tooltip, message } from 'antd';
import { Plus, Pencil, Trash2, Search, X, LayoutGrid, List, Info, Clock } from 'lucide-react';
import { Language } from '../types';
import {
  DatasetDefinition, DatasetField, DatasetFieldType, DATASET_FIELD_TYPES, SUM_FILTER_OPS, useDatasets,
} from './datasetStore';

// Settings > Datasets tab, modelled on the UAT site: a list of Datasets (card or table) and a drawer to
// edit the shared field names, the primary line-item table, extra tables and "sum" fields.

interface DraftCol { uid: string; key: string; type: DatasetFieldType; label?: string; description?: string }
interface DraftField {
  uid: string; key: string; type: DatasetFieldType; label?: string; description?: string;
  computed: boolean; sumOf: string; filterField: string; filterOp: 'equal' | 'contains' | 'regex'; filterValue: string;
  columns: DraftCol[];
}

let uidSeq = 0;
const uid = () => `d${Date.now().toString(36)}${(uidSeq++).toString(36)}`;

const blankField = (over: Partial<DraftField> = {}): DraftField => ({
  uid: uid(), key: '', type: 'string', computed: false, sumOf: '', filterField: '', filterOp: 'equal', filterValue: '', columns: [], ...over,
});
const toCol = (c: DatasetField): DraftCol => ({ uid: uid(), key: c.key, type: c.type, label: c.label, description: c.description });
const toDraft = (x: DatasetField, columns: DatasetField[] = []): DraftField => blankField({
  key: x.key, type: x.type, label: x.label, description: x.description, computed: x.computeType === 'sum', sumOf: x.sumOf || '',
  filterField: x.filterField || '', filterOp: x.filterOp || 'equal', filterValue: x.filterValue || '', columns: columns.map(toCol),
});

const dupes = (keys: string[]) => {
  const seen = new Set<string>(); const out = new Set<string>();
  keys.map(k => k.trim()).filter(Boolean).forEach(k => { if (seen.has(k)) out.add(k); seen.add(k); });
  return [...out];
};

const inputCls = 'font-sans text-sm text-[#010819] bg-white border border-[#d9d9d9] rounded-[6px] px-[11px] py-1 min-h-[32px] max-w-full focus:outline-none focus:border-[#1f5df9] focus:ring-2 focus:ring-[#1f5df9]/15';
const iconBtn = 'shrink-0 w-8 h-8 inline-flex items-center justify-center border border-transparent bg-transparent text-slate-500 rounded-[6px] cursor-pointer hover:text-blue-600 hover:bg-blue-50';
const dangerBtn = 'shrink-0 w-8 h-8 inline-flex items-center justify-center border border-transparent bg-transparent text-slate-500 rounded-[6px] cursor-pointer hover:text-red-600 hover:bg-red-50';

const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '-' : d.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
};

export const DatasetSettings: React.FC<{ language: Language }> = ({ language }) => {
  const isTh = language === 'TH';
  const t = (th: string, en: string) => (isTh ? th : en);
  const [datasets, saveAll] = useDatasets();
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'card' | 'list'>('card');
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fields, setFields] = useState<DraftField[]>([]);
  const [submitted, setSubmitted] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DatasetDefinition | null>(null);
  const [msg, msgCtx] = message.useMessage();

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? datasets.filter(d => d.name.toLowerCase().includes(q) || (d.description || '').toLowerCase().includes(q)) : datasets;
  }, [datasets, search]);

  const openDefinition = (d?: DatasetDefinition) => {
    setEditingId(d?.id ?? null);
    setName(d?.name ?? ''); setDescription(d?.description ?? ''); setSubmitted(false);
    const rows: DraftField[] = (d?.fields ?? []).map(x => toDraft(x));
    if (d?.lineItems) rows.push(toDraft({ key: d.lineItems.key, type: 'array' }, d.lineItems.columns));
    (d?.additionalRowArrays ?? []).forEach(a => rows.push(toDraft({ key: a.key, type: 'array' }, a.columns)));
    setFields(rows);
    setOpen(true);
  };

  const patchField = (id: string, p: Partial<DraftField>) => setFields(prev => prev.map(x => x.uid === id ? { ...x, ...p } : x));
  const patchCol = (id: string, cid: string, p: Partial<DraftCol>) => setFields(prev => prev.map(x => x.uid === id ? { ...x, columns: x.columns.map(c => c.uid === cid ? { ...c, ...p } : c) } : x));

  const arrays = fields.filter(x => x.type === 'array');
  const hasArray = arrays.length > 0;
  const sumSources = () => {
    const out: { value: string; label: string }[] = [];
    arrays.forEach((a, i) => {
      const k = a.key.trim();
      a.columns.filter(c => c.key.trim()).forEach(c => {
        const primary = i === 0 || !k;
        out.push({ value: primary ? c.key.trim() : `${k}.${c.key.trim()}`, label: primary ? (c.label || c.key) : `${k}: ${c.label || c.key}` });
      });
    });
    return out;
  };
  const filterOptions = (f: DraftField) => {
    const dot = f.sumOf.indexOf('.');
    const tableKey = dot < 0 ? null : f.sumOf.slice(0, dot);
    const target = arrays.find((a, i) => tableKey === null ? i === 0 : a.key.trim() === tableKey);
    return (target?.columns ?? []).filter(c => c.key.trim());
  };

  const fieldDupes = dupes(fields.map(x => x.key));
  const nameTrim = name.trim();
  const nameError = !nameTrim ? t('กรุณากรอกชื่อ', 'Please enter a name')
    : nameTrim.length > 200 ? t('ชื่อยาวเกิน 200 ตัวอักษร', 'Name is longer than 200 characters')
    : datasets.some(d => d.id !== editingId && d.name.trim().toLowerCase() === nameTrim.toLowerCase()) ? t('ชื่อนี้มีอยู่แล้ว', 'This name already exists') : '';
  const colDupes = fields.map(x => dupes(x.columns.map(c => c.key)));
  const invalid = !!nameError || fieldDupes.length > 0 || colDupes.some(d => d.length > 0) || fields.some(x => !x.key.trim() && (x.columns.length > 0));

  const toField = (x: { key: string; type: DatasetFieldType; label?: string; description?: string }, comp?: DraftField): DatasetField => {
    const out: DatasetField = { key: x.key.trim(), type: x.type };
    if (x.label?.trim()) out.label = x.label.trim();
    if (x.description?.trim()) out.description = x.description.trim();
    if (comp?.computed) {
      out.computeType = 'sum';
      if (comp.sumOf.trim()) out.sumOf = comp.sumOf.trim();
      if (comp.filterField.trim()) { out.filterField = comp.filterField.trim(); out.filterOp = comp.filterOp; if (comp.filterValue.trim()) out.filterValue = comp.filterValue.trim(); }
    }
    return out;
  };

  const save = () => {
    setSubmitted(true);
    if (invalid) { msg.warning(t('กรุณาตรวจสอบข้อมูลที่กรอก', 'Please check what you entered')); return; }
    const kept = fields.filter(x => x.key.trim());
    const plain = kept.filter(x => x.type !== 'array').map(x => toField(x, x));
    const arr = kept.filter(x => x.type === 'array');
    const tableOf = (a: DraftField) => ({ key: a.key.trim() || 'lineItems', columns: a.columns.filter(c => c.key.trim()).map(c => toField(c)) });
    const [first, ...rest] = arr;
    const def: DatasetDefinition = {
      id: editingId ?? `ds-${uid()}`,
      name: nameTrim,
      description: description.trim() || undefined,
      fields: plain,
      lineItems: first ? tableOf(first) : undefined,
      additionalRowArrays: rest.length ? rest.map(tableOf) : undefined,
      updatedAt: new Date().toISOString(),
    };
    saveAll(editingId ? datasets.map(d => d.id === editingId ? def : d) : [def, ...datasets]);
    msg.success(t('บันทึกแล้ว', 'Saved'));
    setOpen(false);
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    saveAll(datasets.filter(d => d.id !== deleteTarget.id));
    msg.success(t('ลบแล้ว', 'Deleted'));
    setDeleteTarget(null);
  };

  const badge = (n: string) => n.replace(/\s+/g, '').substring(0, 3).toUpperCase();
  const typeOptions = DATASET_FIELD_TYPES.map(o => ({ value: o.value, label: isTh ? o.th : o.en }));
  const columnTypeOptions = typeOptions.filter(o => o.value !== 'array');

  const typeHelp = (
    <dl className="m-0 max-w-[420px] flex flex-col gap-2 text-[12.5px]">
      {DATASET_FIELD_TYPES.map(o => (
        <div key={o.value}><dt className="font-bold text-slate-800">{isTh ? o.th : o.en}</dt><dd className="m-0 text-slate-500">{isTh ? o.helpTh : o.helpEn}</dd></div>
      ))}
    </dl>
  );

  const metaTags = (d: DatasetDefinition) => (
    <>
      <span className="px-2 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 rounded">{d.fields.length} {t('ฟิลด์', 'fields')}</span>
      {d.lineItems && <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-50 text-blue-600 border border-blue-100 rounded">{d.lineItems.key} · {d.lineItems.columns.length} {t('คอลัมน์', 'columns')}</span>}
    </>
  );

  return (
    <div className="flex flex-col gap-4 !mt-4 animate-in fade-in duration-300" id="dataset-tab-panel">
      {msgCtx}
      <p className="text-xs text-slate-500 font-medium m-0">
        {t('ชื่อฟิลด์กลางที่ใช้เขียนกฎเปรียบเทียบ — ตั้งครั้งเดียว แล้วให้แต่ละ Label Schema เลือกชื่อกลางให้ฟิลด์ของตัวเอง', 'Central field names used to write comparison rules. Set them once, then each Label Schema maps its own fields to them.')}
      </p>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <Input
            type="text"
            className="w-full text-xs font-semibold px-10 border border-slate-200/80 shadow-xs font-sans"
            style={{ height: '38px', borderRadius: '4px' }}
            placeholder={t('ค้นหา Dataset...', 'Search datasets...')}
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3.5 top-1/2 -translate-y-1/2 p-0.5 hover:bg-slate-100 rounded-[4px] text-slate-400 hover:text-slate-600 cursor-pointer"><X size={12} /></button>
          )}
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-slate-200/60 p-1 border border-slate-200/40 h-[38px] items-center" style={{ borderRadius: '4px' }}>
            {([['card', LayoutGrid, t('แบบการ์ด', 'Card view')], ['list', List, t('แบบรายการ', 'List view')]] as const).map(([k, Icon, tip]) => (
              <Tooltip key={k} title={tip}>
                <button type="button" aria-label={tip} onClick={() => setViewMode(k)}
                  className={`h-full px-2.5 transition-all flex items-center justify-center cursor-pointer ${viewMode === k ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
                  style={{ borderRadius: '2px' }}><Icon size={14} /></button>
              </Tooltip>
            ))}
          </div>
          <button type="button" onClick={() => openDefinition()}
            className="h-[38px] px-4 bg-[#1f5df9] hover:bg-[#104BE3] active:scale-95 text-white font-bold text-xs uppercase tracking-wider shadow-md shadow-blue-500/10 flex items-center gap-2 transition cursor-pointer" style={{ borderRadius: '4px' }}>
            <Plus size={15} strokeWidth={2.5} /><span>{t('เพิ่ม Dataset', 'Add dataset')}</span>
          </button>
        </div>
      </div>

      {shown.length === 0 ? (
        <div className="py-16 text-center text-sm text-slate-400">{search ? t('ไม่พบรายการที่ค้นหา', 'Nothing matches your search') : t('ยังไม่มี Dataset', 'No datasets yet')}</div>
      ) : viewMode === 'card' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {shown.map(d => (
            <div key={d.id} className="bg-white border border-slate-200/80 rounded-xl p-4 flex flex-col gap-3 hover:border-blue-200 transition">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="shrink-0 px-1.5 py-0.5 text-[10px] font-black bg-blue-50 text-blue-600 rounded">{badge(d.name)}</span>
                  <span className="font-black text-sm text-[#010136] truncate">{d.name}</span>
                </div>
                <div className="flex shrink-0">
                  <Tooltip title={t('แก้ไข', 'Edit')}><button type="button" aria-label={`${t('แก้ไข', 'Edit')} ${d.name}`} className={iconBtn} onClick={() => openDefinition(d)}><Pencil size={14} /></button></Tooltip>
                  <Tooltip title={t('ลบ', 'Delete')}><button type="button" aria-label={`${t('ลบ', 'Delete')} ${d.name}`} className={dangerBtn} onClick={() => setDeleteTarget(d)}><Trash2 size={14} /></button></Tooltip>
                </div>
              </div>
              {d.description && <p className="m-0 text-xs text-slate-500 leading-relaxed">{d.description}</p>}
              <div className="flex flex-wrap gap-1.5">{metaTags(d)}</div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-slate-400 mt-auto"><Clock size={11} />{formatDate(d.updatedAt)}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead><tr className="bg-slate-50 text-xs text-slate-500">
              <th className="px-4 py-3 font-bold">{t('ชื่อ', 'Name')}</th><th className="px-4 py-3 font-bold">{t('ฟิลด์', 'Fields')}</th><th className="px-4 py-3 font-bold">Line Items</th><th className="px-4 py-3 w-24" />
            </tr></thead>
            <tbody>
              {shown.map(d => (
                <tr key={d.id} className="border-t border-slate-100">
                  <td className="px-4 py-3"><strong className="text-[#010136]">{d.name}</strong>{d.description && <div className="text-xs text-slate-500">{d.description}</div>}</td>
                  <td className="px-4 py-3">{d.fields.length} {t('ฟิลด์', 'fields')}</td>
                  <td className="px-4 py-3">{d.lineItems ? <span className="px-2 py-0.5 text-[11px] font-semibold bg-blue-50 text-blue-600 border border-blue-100 rounded">{d.lineItems.key} · {d.lineItems.columns.length} {t('คอลัมน์', 'columns')}</span> : <span className="text-slate-300">—</span>}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <Tooltip title={t('แก้ไข', 'Edit')}><button type="button" aria-label={`${t('แก้ไข', 'Edit')} ${d.name}`} className={iconBtn} onClick={() => openDefinition(d)}><Pencil size={16} /></button></Tooltip>
                    <Tooltip title={t('ลบ', 'Delete')}><button type="button" aria-label={`${t('ลบ', 'Delete')} ${d.name}`} className={dangerBtn} onClick={() => setDeleteTarget(d)}><Trash2 size={16} /></button></Tooltip>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer
        open={open}
        onClose={() => setOpen(false)}
        maskClosable={false}
        size={960}
        title={editingId ? t('แก้ไข Dataset', 'Edit dataset') : t('เพิ่ม Dataset', 'Add dataset')}
        destroyOnHidden
        footer={<div className="flex justify-end gap-2">
          <button type="button" onClick={() => setOpen(false)} className="min-h-[32px] px-[15px] border border-[#d9d9d9] bg-white rounded-[6px] cursor-pointer hover:border-[#1f5df9] hover:text-[#1f5df9]">{t('ยกเลิก', 'Cancel')}</button>
          <button type="button" onClick={save} className="min-h-[32px] px-[15px] rounded-[6px] bg-[#1f5df9] hover:bg-[#064bf9] text-white cursor-pointer">{t('บันทึก', 'Save')}</button>
        </div>}
      >
        <div className="flex flex-col gap-5">
          <label className="flex flex-col gap-1.5">
            <span className="font-medium">{t('ชื่อ Dataset', 'Dataset name')} <span className="text-red-500">*</span></span>
            <input className={`${inputCls} w-full ${submitted && nameError ? '!border-red-400' : ''}`} value={name} maxLength={200} onChange={e => setName(e.target.value)} placeholder={t('เช่น Commercial Invoice', 'e.g. Commercial Invoice')} />
            <span className="flex justify-between text-xs"><span className="text-red-500">{submitted ? nameError : ''}</span><span className="text-slate-400">{name.length} / 200</span></span>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-medium">{t('คำอธิบาย', 'Description')} <span className="text-slate-400 font-normal">(optional)</span></span>
            <textarea className={`${inputCls} w-full min-h-[64px]`} value={description} maxLength={500} onChange={e => setDescription(e.target.value)} />
            <span className="text-right text-xs text-slate-400">{description.length} / 500</span>
          </label>

          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h4 className="m-0 text-sm font-black text-slate-800">{t('ฟิลด์กลาง', 'Central fields')}</h4>
              <Popover title={t('ประเภทฟิลด์แต่ละแบบคืออะไร', 'What each field type means')} content={typeHelp} placement="leftTop" trigger="click">
                <button type="button" className="inline-flex items-center gap-1.5 text-xs text-blue-600 cursor-pointer bg-transparent border-0"><Info size={13} />{t('ประเภทฟิลด์', 'Field types')}</button>
              </Popover>
            </div>

            {fields.map(fl => (
              <div key={fl.uid} className="border border-slate-200 rounded-lg p-3 flex flex-col gap-2">
                <div className="flex gap-2 items-center">
                  <input className={`${inputCls} flex-1 ${submitted && !fl.key.trim() ? '!border-red-400' : ''}`} value={fl.key} maxLength={200} placeholder={t('ชื่อฟิลด์กลาง เช่น invoiceNo', 'Central field name, e.g. invoiceNo')} onChange={e => patchField(fl.uid, { key: e.target.value })} />
                  <Select className="w-[200px]" value={fl.type} options={typeOptions} onChange={v => patchField(fl.uid, { type: v, computed: v === 'array' ? false : fl.computed, columns: v === 'array' ? fl.columns : [] })} />
                  <Tooltip title={t('ลบฟิลด์นี้', 'Remove this field')}><button type="button" aria-label={t('ลบฟิลด์นี้', 'Remove this field')} className={dangerBtn} onClick={() => setFields(prev => prev.filter(x => x.uid !== fl.uid))}><Trash2 size={14} /></button></Tooltip>
                </div>
                {submitted && !fl.key.trim() && <span className="text-xs text-red-500">{t('กรุณากรอกชื่อฟิลด์ — แถวที่เว้นว่างจะไม่ถูกบันทึก', 'Enter a field name. Blank rows are not saved.')}</span>}

                {fl.type !== 'array' && hasArray && (
                  <>
                    <label className="inline-flex items-center gap-2 cursor-pointer text-sm"><input type="checkbox" checked={fl.computed} onChange={e => patchField(fl.uid, { computed: e.target.checked })} />{t('คำนวณจากผลรวมรายการ', 'Calculated as a sum over the rows')}</label>
                    {fl.computed && (
                      <div className="pl-6 flex flex-col gap-2">
                        <div className="flex gap-2 items-center"><span className="text-xs text-slate-500 w-[150px]">{t('ผลรวมของ', 'Sum of')}</span>
                          <Select className="w-[260px]" value={fl.sumOf || undefined} placeholder={t('เลือกคอลัมน์', 'Pick a column')} options={sumSources()} onChange={v => patchField(fl.uid, { sumOf: v, filterField: '' })} /></div>
                        <div className="flex gap-2 items-center"><span className="text-xs text-slate-500 w-[150px]">{t('กรองเฉพาะ (ไม่บังคับ)', 'Only rows where (optional)')}</span>
                          <Select className="w-[260px]" allowClear value={fl.filterField || undefined} placeholder={t('ไม่กรอง', 'No filter')} options={filterOptions(fl).map(c => ({ value: c.key, label: c.label || c.key }))} onChange={v => patchField(fl.uid, { filterField: v || '' })} /></div>
                        {fl.filterField && (
                          <div className="flex gap-2 items-center pl-[158px]">
                            <Select className="w-[200px]" value={fl.filterOp} options={SUM_FILTER_OPS.map(o => ({ value: o.value, label: isTh ? o.th : o.en }))} onChange={v => patchField(fl.uid, { filterOp: v })} />
                            <input className={`${inputCls} w-[200px]`} value={fl.filterValue} maxLength={200} placeholder={t('ค่าที่ต้องตรง', 'Value to match')} onChange={e => patchField(fl.uid, { filterValue: e.target.value })} />
                          </div>
                        )}
                      </div>
                    )}
                  </>
                )}

                {fl.type === 'array' && (
                  <div className="pl-4 border-l-2 border-slate-100 flex flex-col gap-2 mt-1">
                    <span className="text-xs font-bold text-slate-600">{t('คอลัมน์ในตาราง', 'Columns in the table')}</span>
                    <span className="text-xs text-slate-500">
                      {arrays[0]?.uid === fl.uid
                        ? <>{t('ชื่อของฟิลด์นี้คือ key ของตาราง — ค่าเริ่มต้น ', 'This field name is the table key. The default ')}<code>lineItems</code>{t(' ตรงกับที่ OCR และไฟล์ Excel ส่งออกมาอยู่แล้ว กฎเดิมที่เขียนไว้จึงยังใช้ได้', ' matches what OCR and Excel exports already use, so existing rules keep working.')}</>
                        : t('ชุดข้อมูลเพิ่มเติม — ใช้สำหรับ "คำนวณจากผลรวมรายการ" ของฟิลด์อื่นเท่านั้น ไม่ใช้เปรียบเทียบทีละแถวแบบตารางหลัก', 'An extra table. It is only used as the source of a "sum" field, not compared row by row like the main table.')}
                    </span>
                    {fl.columns.map(c => (
                      <div key={c.uid} className="flex gap-2 items-center">
                        <input className={`${inputCls} flex-1`} value={c.key} maxLength={200} placeholder={t('ชื่อคอลัมน์ เช่น qty', 'Column name, e.g. qty')} onChange={e => patchCol(fl.uid, c.uid, { key: e.target.value })} />
                        <Select className="w-[200px]" value={c.type} options={columnTypeOptions} onChange={v => patchCol(fl.uid, c.uid, { type: v })} />
                        <button type="button" aria-label={t('ลบคอลัมน์', 'Remove column')} className={dangerBtn} onClick={() => patchField(fl.uid, { columns: fl.columns.filter(x => x.uid !== c.uid) })}><Trash2 size={14} /></button>
                      </div>
                    ))}
                    {colDupes[fields.indexOf(fl)]?.length > 0 && <span className="text-xs text-red-500">{t('ชื่อคอลัมน์ซ้ำ: ', 'Duplicate column names: ')}{colDupes[fields.indexOf(fl)].join(', ')}</span>}
                    <button type="button" className="self-start inline-flex items-center gap-1 text-xs min-h-[26px] px-2.5 border border-dashed border-slate-300 rounded-[6px] cursor-pointer bg-white hover:border-blue-500 hover:text-blue-600" onClick={() => patchField(fl.uid, { columns: [...fl.columns, { uid: uid(), key: '', type: 'string' }] })}><Plus size={12} />{t('เพิ่มคอลัมน์', 'Add column')}</button>
                  </div>
                )}
              </div>
            ))}

            {fieldDupes.length > 0 && <span className="text-xs text-red-500">{t('ชื่อฟิลด์ซ้ำ: ', 'Duplicate field names: ')}{fieldDupes.join(', ')} — {t('ชื่อที่ซ้ำจะมีอันหนึ่งเข้าไม่ถึง', 'one of the duplicates would be unreachable')}</span>}
            <button type="button" className="self-start inline-flex items-center gap-1 text-xs min-h-[26px] px-2.5 border border-dashed border-slate-300 rounded-[6px] cursor-pointer bg-white hover:border-blue-500 hover:text-blue-600" onClick={() => setFields(prev => [...prev, blankField()])}><Plus size={12} />{t('เพิ่มฟิลด์กลาง', 'Add central field')}</button>
          </section>
        </div>
      </Drawer>

      <Modal
        open={!!deleteTarget}
        centered
        destroyOnHidden
        onCancel={() => setDeleteTarget(null)}
        onOk={confirmDelete}
        okText={t('ลบ', 'Delete')}
        cancelText={t('ยกเลิก', 'Cancel')}
        okButtonProps={{ danger: true }}
        title={deleteTarget ? `${t('ลบ', 'Delete')} "${deleteTarget.name}"?` : ''}
      >
        <p className="m-0 text-slate-600">{t('ถ้ายังมี Label Schema ที่แปลงเข้ามาที่ Dataset นี้อยู่ ระบบจะไม่ให้ลบ', 'If a Label Schema still converts into this dataset, it cannot be deleted.')}</p>
      </Modal>
    </div>
  );
};
