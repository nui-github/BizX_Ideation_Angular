import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronRight, Image as ImageIcon, MapPin, RotateCcw, X } from 'lucide-react';
import { CommentRow, getCommentImage } from './commentStore';
import { currentPage, describePage, parsePage } from './viewBridge';
import { isBodyPanelSelector, unpackSelector } from './domAnchor';

/** screen name of a pin, saying when it sits inside a drawer / modal */
const describePin = (c: CommentRow): { where: string; here: boolean } => {
  const inDrawerPart = !!parsePage(c.page).parts.drawer;
  const viaClicks = unpackSelector(c.selector).steps.length > 0;
  // older pins saved no way to their drawer; only the compare settings ones are body panels
  if (!inDrawerPart && !viaClicks && isBodyPanelSelector(c.selector)) return { where: 'หน้าต่างตั้งค่ากฎเปรียบเทียบ', here: false };
  return { where: describePage(c.page) + (viaClicks ? ' › หน้าต่างย่อย' : ''), here: c.page === currentPage() };
};

// List of every pin on every screen, split into open / resolved and grouped by the day it was posted.

interface Props {
  rows: CommentRow[];
  unreadIds: string[];
  showResolved: boolean;
  onShowResolved: (on: boolean) => void;
  onPick: (c: CommentRow) => void;
  onToggleResolved: (c: CommentRow) => void;
  onClose: () => void;
  style: React.CSSProperties;
}

const dayKey = (iso: string) => new Date(iso).toDateString();

const dayLabel = (iso: string) => {
  const key = dayKey(iso);
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (key === today.toDateString()) return 'วันนี้';
  if (key === yesterday.toDateString()) return 'เมื่อวาน';
  return new Date(iso).toLocaleDateString('th-TH', { dateStyle: 'long' });
};

const timeLabel = (iso: string) => new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' });

export const PinListPanel: React.FC<Props> = ({ rows, unreadIds, showResolved, onShowResolved, onPick, onToggleResolved, onClose, style }) => {
  const [tab, setTab] = useState<'open' | 'resolved'>('open');
  // picture viewer: undefined = still loading, '' = this pin has no picture
  const [viewing, setViewing] = useState<CommentRow | null>(null);
  const [picture, setPicture] = useState<string | undefined>(undefined);
  useEffect(() => {
    if (!viewing) return;
    let alive = true;
    setPicture(undefined);
    getCommentImage(viewing.id).then(img => { if (alive) setPicture(img); }).catch(() => { if (alive) setPicture(''); });
    // Escape closes the picture first, not the list behind it
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); setViewing(null); } };
    window.addEventListener('keydown', onKey, true);
    return () => { alive = false; window.removeEventListener('keydown', onKey, true); };
  }, [viewing]);
  const openCount = rows.filter(r => !r.resolved).length;
  const list = rows
    .filter(r => r.resolved === (tab === 'resolved'))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const days: { key: string; label: string; items: CommentRow[] }[] = [];
  list.forEach(c => {
    const key = dayKey(c.createdAt);
    const last = days[days.length - 1];
    if (last?.key === key) last.items.push(c);
    else days.push({ key, label: dayLabel(c.createdAt), items: [c] });
  });

  const itemBtn = 'h-6 px-2 rounded-md inline-flex items-center gap-1 text-[11px] font-bold border border-solid cursor-pointer transition-colors';
  const tabCls = (on: boolean) => `flex-1 h-8 rounded-md text-xs font-bold transition-colors ${on ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`;

  return (
    <div
      role="dialog"
      aria-label="หมุดทั้งหมด"
      onPointerDown={e => e.stopPropagation()}
      className="absolute right-0 w-[360px] bg-white border border-slate-200 shadow-2xl rounded-xl flex flex-col overflow-hidden text-slate-800 select-none"
      style={{ cursor: 'auto', ...style }}
    >
      <div className="px-3 pt-3 pb-2 flex flex-col gap-2 border-b border-slate-100">
        <div className="flex items-center justify-between">
          <span className="text-sm font-black">หมุดทั้งหมด ({rows.length})</span>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-slate-700" aria-label="ปิดรายการหมุด"><X size={16} /></button>
        </div>
        <div className="flex gap-1 p-1 rounded-lg bg-slate-100" role="tablist">
          <button type="button" role="tab" aria-selected={tab === 'open'} onClick={() => setTab('open')} className={tabCls(tab === 'open')}>
            ยังไม่ Resolve ({openCount})
          </button>
          <button type="button" role="tab" aria-selected={tab === 'resolved'} onClick={() => setTab('resolved')} className={tabCls(tab === 'resolved')}>
            Resolve แล้ว ({rows.length - openCount})
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto">
        {days.length === 0 && (
          <div className="text-xs font-medium text-slate-400 text-center py-10">
            {tab === 'open' ? 'ไม่มีหมุดที่รอแก้ไข' : 'ยังไม่มีหมุดที่ Resolve'}
          </div>
        )}
        {days.map(day => (
          <section key={day.key}>
            <h3 className="sticky top-0 z-10 m-0 px-3 py-1.5 text-[11px] font-black text-slate-500 bg-slate-50 border-b border-slate-100">
              {day.label}
            </h3>
            {day.items.map(c => (
              <div key={c.id} className="relative border-0 border-b border-solid border-slate-100">
              <button
                type="button"
                onClick={() => onPick(c)}
                className="w-full text-left flex items-start gap-2.5 px-3 pt-2.5 pb-9 border-0 bg-white hover:bg-blue-50 transition-colors cursor-pointer"
                style={{ borderRadius: 0 }}
              >
                <span className={`mt-0.5 w-6 h-6 shrink-0 rounded-full flex items-center justify-center text-white ${c.resolved ? 'bg-slate-400' : 'bg-orange-500'}`}>
                  {c.resolved ? <Check size={13} strokeWidth={3} /> : <MapPin size={13} strokeWidth={2.5} />}
                </span>
                <span className="min-w-0 flex-1 flex flex-col gap-0.5">
                  <span className="flex items-center gap-1.5 text-xs">
                    <span className="font-black truncate">{c.author}</span>
                    <span className="shrink-0 text-[10px] font-black px-1.5 rounded bg-blue-50 text-[#1f5df9] border border-blue-100">{c.role}</span>
                    {unreadIds.includes(c.id) && <span className="shrink-0 text-[10px] font-black px-1.5 rounded bg-red-500 text-white">ใหม่</span>}
                    <span className="ml-auto shrink-0 text-[11px] font-medium text-slate-400">{timeLabel(c.createdAt)}</span>
                  </span>
                  <span className="text-[12px] leading-snug text-slate-700 break-words line-clamp-2">{c.body}</span>
                  <span className="text-[11px] font-medium text-slate-400 truncate">
                    {describePin(c).where}{describePin(c).here ? ' · หน้านี้' : ''}
                  </span>
                </span>
                <ChevronRight size={14} className="mt-1 shrink-0 text-slate-300" />
              </button>
              <div className="absolute left-[46px] bottom-2 flex gap-1.5">
                <button type="button" onClick={() => setViewing(c)} className={`${itemBtn} border-slate-300 bg-white text-slate-600 hover:border-[#1f5df9] hover:text-[#1f5df9]`}>
                  <ImageIcon size={12} /> ดูรูป
                </button>
                <button
                  type="button"
                  onClick={() => onToggleResolved(c)}
                  className={`${itemBtn} ${c.resolved ? 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50' : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-500 hover:border-emerald-500 hover:text-white'}`}
                >
                  {c.resolved ? <><RotateCcw size={12} /> เปิดอีกครั้ง</> : <><Check size={12} strokeWidth={3} /> Resolve</>}
                </button>
              </div>
              </div>
            ))}
          </section>
        ))}
      </div>

      <label className="flex items-center gap-2 px-3 py-2 border-t border-slate-200 text-[11px] font-bold text-slate-600 cursor-pointer m-0">
        <input type="checkbox" checked={showResolved} onChange={e => onShowResolved(e.target.checked)} />
        แสดงหมุดที่ Resolve แล้วบนหน้าจอด้วย
      </label>

      {viewing && createPortal(
        <div
          data-cm-ui=""
          onClick={() => setViewing(null)}
          onPointerDown={e => e.stopPropagation()}
          className="fixed inset-0 flex items-center justify-center p-6 bg-slate-900/70"
          style={{ zIndex: 2147483001, pointerEvents: 'auto' }}
        >
          <div
            role="dialog"
            aria-label="ภาพที่แคปไว้"
            onClick={e => e.stopPropagation()}
            className="w-full max-w-[760px] max-h-full flex flex-col bg-white rounded-xl shadow-2xl overflow-hidden text-slate-800"
          >
            <div className="flex items-start justify-between gap-3 px-4 py-3 border-b border-slate-100">
              <div className="min-w-0">
                <div className="text-[13px] font-black truncate">{viewing.author} ({viewing.role})</div>
                <div className="text-[11px] font-medium text-slate-400 truncate">{describePin(viewing).where}</div>
              </div>
              <button type="button" onClick={() => setViewing(null)} className="text-slate-400 hover:text-slate-700 shrink-0" aria-label="ปิดรูป"><X size={18} /></button>
            </div>
            <div className="flex-1 min-h-[160px] overflow-auto bg-slate-50 flex items-center justify-center p-3">
              {picture === undefined ? (
                <span className="text-xs font-medium text-slate-400">กำลังโหลดรูป...</span>
              ) : picture ? (
                <img src={picture} alt="ภาพของส่วนที่คอมเมนต์" className="block w-full h-auto max-h-[62vh] object-contain" />
              ) : (
                <span className="text-xs font-medium text-slate-400">หมุดนี้ไม่มีรูป</span>
              )}
            </div>
            <div className="px-4 py-3 border-t border-slate-100 flex items-start gap-3">
              <p className="m-0 flex-1 min-w-0 text-[13px] leading-relaxed whitespace-pre-wrap break-words max-h-[96px] overflow-y-auto">{viewing.body}</p>
              <button
                type="button"
                onClick={() => { const c = viewing; setViewing(null); onPick(c); }}
                className="shrink-0 h-8 px-3 rounded-md text-xs font-bold border-0 bg-[#1f5df9] text-white hover:bg-[#064bf9] cursor-pointer"
              >
                ไปที่หมุด
              </button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
};
