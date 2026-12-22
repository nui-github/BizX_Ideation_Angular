import React, { useState } from 'react';
import { Check, ChevronRight, MapPin, X } from 'lucide-react';
import { CommentRow } from './commentStore';
import { currentPage, describePage } from './viewBridge';

// List of every pin on every screen, split into open / resolved and grouped by the day it was posted.

interface Props {
  rows: CommentRow[];
  unreadIds: string[];
  showResolved: boolean;
  onShowResolved: (on: boolean) => void;
  onPick: (c: CommentRow) => void;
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

export const PinListPanel: React.FC<Props> = ({ rows, unreadIds, showResolved, onShowResolved, onPick, onClose, style }) => {
  const [tab, setTab] = useState<'open' | 'resolved'>('open');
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

  const here = currentPage();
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
              <button
                key={c.id}
                type="button"
                onClick={() => onPick(c)}
                className="w-full text-left flex items-start gap-2.5 px-3 py-2.5 border-0 border-b border-solid border-slate-100 bg-white hover:bg-blue-50 transition-colors cursor-pointer"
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
                    {describePage(c.page)}{c.page === here ? ' · หน้านี้' : ''}
                  </span>
                </span>
                <ChevronRight size={14} className="mt-1 shrink-0 text-slate-300" />
              </button>
            ))}
          </section>
        ))}
      </div>

      <label className="flex items-center gap-2 px-3 py-2 border-t border-slate-200 text-[11px] font-bold text-slate-600 cursor-pointer m-0">
        <input type="checkbox" checked={showResolved} onChange={e => onShowResolved(e.target.checked)} />
        แสดงหมุดที่ Resolve แล้วบนหน้าจอด้วย
      </label>
    </div>
  );
};
