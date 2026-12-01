import React, { useEffect, useState } from 'react';
import systemFlowSvg from './docs/data-comparison-flow.svg?raw';
import jobStatusSvg from './docs/job-status.svg?raw';
import docStatusSvg from './docs/doc-status.svg?raw';
import userFlowSvg from './docs/user-flow.svg?raw';
import { DiagramFigure } from './design-process/DiagramFigure';
import { Workflow, MousePointerClick, ArrowLeftRight, ChevronRight, Info, ExternalLink, CheckCircle2, XCircle, Loader2, Check, Bug, SkipForward } from 'lucide-react';

// Standalone page, served at /docs (see index.tsx). Like /design-process it is not linked from the
// app's menu — open the URL directly. It holds the system documentation for Data Comparison as sub-pages
// (hash routes): the system flow for dev / QA and the screen-by-screen user flow. Diagrams are drawn with
// the diagram-design skill (profile "bizx"); sources live in docs/diagrams/*.html and the SVGs here are
// extracted from them with docs/diagrams/extract-svgs.py.

const NAVY = '#010136';

type PageId = 'system-flow' | 'user-flow';

const GROUP = 'Data Comparison';
const PAGES: { id: PageId; label: string; hint: string; icon: React.ElementType; title: string }[] = [
  { id: 'system-flow', label: 'Flow ของระบบ', hint: 'สำหรับ Dev / QA', icon: Workflow, title: 'Flow ของระบบ Data Comparison' },
  { id: 'user-flow', label: 'User flow', hint: 'Shipment → ปิดงาน', icon: MousePointerClick, title: 'User flow: Shipment → ปิดงาน' }
];

const pageFromHash = (): PageId => (window.location.hash.replace('#', '') === 'user-flow' ? 'user-flow' : 'system-flow');

// ---- content -------------------------------------------------------------------------------------

const FLOW_STEPS = [
  { n: 1, who: 'ผู้ใช้งาน', title: 'สร้าง Shipment', body: 'กด "สร้างรายการใหม่" เลือก Preset ของทีม (ล็อกลำดับงานย่อยไว้แล้ว) แล้วตั้งชื่อ Shipment อย่างเดียว หรือกำหนดงานย่อยเอง' },
  { n: 2, who: 'ระบบ', title: 'สร้างงานย่อยตามลำดับ', body: 'งานแรกเปิดเป็น "รอดำเนินการ" งานที่ 2 ขึ้นไปแสดง "ยังเริ่มไม่ได้" และกดเข้าไม่ได้จนงานก่อนหน้าทุกงานเสร็จสมบูรณ์' },
  { n: 3, who: 'ผู้ใช้งาน', title: 'อัปโหลดไฟล์', body: 'อัปโหลดต่อคอลัมน์เอกสารในหน้าเปรียบเทียบ (Replace & Merge) เลือกหน้าที่จะอ่านและ Template ได้ ติ๊ก "เริ่ม OCR ทันที" ไว้ เอกสารเป็น RECEIVED และงานถูกมอบให้ผู้ใช้ที่ลงมือก่อน' },
  { n: 4, who: 'ระบบ', title: 'อ่านไฟล์ (OCR)', body: 'เอกสารเป็น EXTRACTING ราว 5 วินาที แล้วเป็น OCR_DONE ระหว่างนี้งานแสดง "กำลังเปรียบเทียบข้อมูล"' },
  { n: 5, who: 'ระบบ', title: 'เปรียบเทียบตามกฎ', body: 'เมื่ออ่านเสร็จอย่างน้อย 2 ไฟล์และไม่มีไฟล์ค้างอ่าน ระบบเทียบให้เองใช้เวลา 3–5 วินาที ตามกฎใน Rule Matrix ต่อฟิลด์ ตรงครบกลับเป็น "รอดำเนินการ" ถ้ามีฟิลด์ไม่ตรงเป็น "รอตรวจสอบ"' },
  { n: 6, who: 'ผู้ใช้งาน', title: 'ตรวจสอบและแก้ไข', body: 'แก้ค่าที่ OCR อ่านมา กด "ยืนยันใช้ค่านี้" ตั้งข้ามการเปรียบเทียบบางฟิลด์ หรืออัปโหลดไฟล์ที่ถูกต้องมาแทน (วนกลับไปอ่านใหม่)' },
  { n: 7, who: 'ผู้ใช้งาน', title: 'กด "เสร็จสิ้น"', body: 'ก่อนกด ถ้าเป็นงานที่ 2 ขึ้นไปและพบว่างานก่อนหน้ายังผิด ให้กดตีกลับแทน (ใส่เหตุผล งานก่อนหน้าเป็น REJECTED แล้วกลับไปแก้งานนั้น) ถ้าไม่ตีกลับ กดได้เมื่อเอกสารที่มีไฟล์ตรงครบ (คอลัมน์ที่ยังไม่อัปโหลดไม่บล็อก) แล้วยืนยันในหน้าต่าง งานเป็น READY และปุ่มทั้งหมดของงานเป็นอ่านอย่างเดียว' },
  { n: 8, who: 'ระบบ', title: 'ปลดล็อกงานถัดไป', body: 'ย้ายไปงานถัดไปให้เอง พาเอกสารที่ใช้ซ้ำมาด้วย (ตรงแล้วคงเป็น MATCHED ที่เหลือกลับไปเทียบใหม่) และพาคอมเมนต์ไปด้วย ถ้าเป็นงานสุดท้ายก็ปิด Shipment' }
];

const JOB_STATUSES = [
  { code: '(คำนวณจากลำดับ)', th: 'ยังเริ่มไม่ได้', body: 'ไม่ใช่ค่าใน JobStatus แสดงเมื่อมีงานก่อนหน้าในลำดับที่ยังไม่ READY ปุ่มเปิดงานปิดอยู่' },
  { code: 'PENDING', th: 'รอดำเนินการ', body: 'งานที่เพิ่งเปิด หรือเทียบแล้วตรงครบแต่ยังไม่กด "เสร็จสิ้น" เป็นค่าที่คำนวณจากสถานะเอกสาร' },
  { code: 'PROCESSING', th: 'กำลังเปรียบเทียบข้อมูล', body: 'ตั้งแต่เริ่มอ่านไฟล์ (มีเอกสาร EXTRACTING) จนระบบเทียบเสร็จ' },
  { code: 'REVIEW', th: 'รอตรวจสอบ', body: 'ยังมีเอกสาร MISMATCHED เหลือ ต้องแก้ ยืนยัน หรือข้ามฟิลด์ให้ครบ' },
  { code: 'READY', th: 'เสร็จสมบูรณ์', body: 'ตั้งได้ทางเดียวคือกด "เสร็จสิ้น" แล้วยืนยัน ตรงครบอย่างเดียวยังไม่พอ' },
  { code: 'REJECTED', th: 'ถูกตีกลับ', body: 'งานถัดไปกดตีกลับพร้อมเหตุผล ปุ่ม "เสร็จสิ้น" ถูกปิดไว้ และงานหลังจากนั้นกลับเป็น "ยังเริ่มไม่ได้" ออกจากสถานะนี้เมื่ออัปโหลดไฟล์ใหม่แล้วระบบอ่านและเทียบซ้ำ ผลเป็น "รอดำเนินการ" หรือ "รอตรวจสอบ"' },
  { code: 'NEW', th: '(ใช้ภายใน)', body: 'ค่าเริ่มต้นตอนสร้างงาน หน้าจอแสดงเป็น PENDING เพราะคำนวณจากเอกสาร' }
];

const DOC_STATUSES = [
  { code: 'MISSING', th: 'ยังไม่มีไฟล์', body: 'คอลัมน์ยังไม่ถูกอัปโหลด ไม่บล็อกปุ่ม "เสร็จสิ้น"' },
  { code: 'RECEIVED', th: 'อัปโหลดแล้ว', body: 'รอกด "อ่านไฟล์" (หรือเริ่มเองถ้าติ๊ก OCR ทันที)' },
  { code: 'EXTRACTING', th: 'กำลังสกัดข้อมูล', body: 'OCR กำลังอ่าน ราว 5 วินาที' },
  { code: 'OCR_DONE', th: 'สกัดข้อมูลเสร็จ', body: 'รอเปรียบเทียบ เริ่มเองเมื่อมีอย่างน้อย 2 ไฟล์ที่อ่านเสร็จ' },
  { code: 'MATCHED', th: 'ตรงกัน', body: 'ข้อมูลตรงตามกฎ รวมถึงกรณีที่ผู้ใช้แก้ ยืนยัน หรือข้ามฟิลด์ที่ไม่ตรงครบแล้ว' },
  { code: 'MISMATCHED', th: 'ไม่ตรงกัน', body: 'ยังมีฟิลด์ที่ไม่ตรงและยังไม่ถูกจัดการ' },
  { code: 'ERROR / SKIPPED', th: 'ผิดพลาด / ข้าม', body: 'มีในชนิดข้อมูลและการแสดงผล แต่ flow ปัจจุบันยังไม่ตั้งค่าให้' }
];

// Statuses a single table cell can show on the compare page. Grouped by where they come from.
const CELL_STATUS_GROUPS: { title: string; hint: string; rows: { code: string; th: string; look: string; body: string }[] }[] = [
  {
    title: 'ผลการเปรียบเทียบ',
    hint: 'ได้จากการเทียบตามกฎของฟิลด์นั้น เซลล์ที่เทียบแล้วเป็นหนึ่งในค่าเหล่านี้',
    rows: [
      { code: 'WAITING', th: 'รอเปรียบเทียบ', look: 'วงกลมหมุน ตัวอักษรจาง', body: 'ยังไม่ได้เทียบ เช่นคอลัมน์ที่ยังไม่ผ่านการตรวจ เมื่อเทียบเสร็จเปลี่ยนเป็นค่าด้านล่าง' },
      { code: 'MATCH', th: 'ตรงกัน', look: 'พื้นเขียว ไอคอนถูก', body: 'ค่าตรงตามกฎ' },
      { code: 'SYNONYM', th: 'ตรงกัน (คำพ้อง)', look: 'พื้นเขียว ไอคอนถูก ป้ายชื่อกฎ', body: 'รูปต่างกันแต่ถือว่าตรงตามกฎ เช่น Fuzzy, Bilingual, ตามเงื่อนไข, เทียบตามกลุ่มค่า เอาเมาส์ชี้ป้ายชื่อกฎเพื่อดูเหตุผล' },
      { code: 'MISMATCH', th: 'ไม่ตรงกัน', look: 'พื้นชมพู ไอคอนกากบาท ค่าสีแดง', body: 'ค่าไม่ตรงตามกฎ ดับเบิลคลิกแก้ค่า OCR หรือกด "ยืนยันใช้ค่านี้" ได้ (ปิดเมื่องานเป็น READY)' },
      { code: 'NA', th: 'ไม่ได้เปรียบเทียบ', look: 'จางลง 50%', body: 'เซลล์ที่ไม่เข้าเงื่อนไขการเทียบ ไม่นับในผลรวม' },
    ],
  },
  {
    title: 'บทบาทของคอลัมน์ในแถวนั้น',
    hint: 'เกิดจากการตั้งว่าเอกสารไหนเป็นต้นทาง และเอกสารไหนมีหรือไม่มีฟิลด์นั้น',
    rows: [
      { code: 'Main', th: 'เอกสารหลัก', look: 'พื้นฟ้า ป้าย Main', body: 'เอกสารที่เป็นค่าอ้างอิงของแถวนั้น เอกสารอื่นเทียบกับค่านี้ (ในข้อมูลตัวอย่างคือ Invoice)' },
      { code: 'missingInMain', th: 'ไม่มีในเอกสารหลัก', look: 'พื้นฟ้า ข้อความเอียง ป้าย Main', body: 'แถวนี้พบในเอกสารอื่นแต่ไม่มีในเอกสารหลัก เช่นรายการใน Packing List ที่ Invoice ไม่มี' },
      { code: 'notInDoc', th: 'ไม่มีฟิลด์นี้ในเอกสาร', look: 'พื้นเทา ข้อความเอียง', body: 'เอกสารนั้นไม่มีฟิลด์นี้ ไม่นับว่าไม่ตรง' },
      { code: '(ไม่มีไฟล์)', th: '-', look: 'ขีดกลาง', body: 'คอลัมน์เอกสารยังไม่ถูกอัปโหลด (MISSING) ไม่บล็อกการเสร็จสิ้น' },
      { code: '(ไม่มีกฎ)', th: 'เซลล์ว่างพื้นเทา', look: 'พื้นเทา ไม่มีค่า', body: 'ฟิลด์ที่ยังไม่มีกฎเปรียบเทียบใน Compare rules จึงไม่ถูกเทียบ ต้นแบบนี้สุ่มให้เห็นตัวอย่าง 2–3 ฟิลด์ต่อส่วน' },
      { code: 'Summary', th: 'แถวสรุปยอด', look: 'พื้นม่วง', body: 'ค่าที่คำนวณรวม เช่น Total Quantity ไม่ผ่านกฎรายเอกสาร' },
    ],
  },
  {
    title: 'เกิดจากกฎที่ตั้งใน Compare rules',
    hint: 'ตั้งที่หน้า Compare rules (Rule Matrix) แล้วเห็นผลที่เซลล์ในหน้าเปรียบเทียบ',
    rows: [
      { code: 'mergedInfo', th: 'ค่าที่ได้จากการรวมค่า', look: 'ไอคอน i ข้างค่า', body: 'กฎ Merge field value รวมฟิลด์เดียวกันจากหลายแถวที่ key เหมือนกัน เอาเมาส์ชี้เพื่อดูสูตร เช่น 10 + 20 = 30' },
      { code: 'composedInfo', th: 'ค่าที่ประกอบจากหลายฟิลด์', look: 'ป้ายฟ้า', body: 'นำหลายฟิลด์ของเอกสารมาต่อกันตามลำดับที่เลือก เพื่อเทียบกับฟิลด์ปลายทาง' },
      { code: 'composedInto', th: 'รวมอยู่ใน <ฟิลด์>', look: 'พื้นเทา ป้ายฟ้า', body: 'ฟิลด์ต้นทางที่ถูกนำไปรวมในฟิลด์อื่นแล้ว และเทียบไปแล้วที่แถวนั้น' },
      { code: 'conditionalSource', th: 'ค่าเดิม: …', look: 'ค่าเดิมขีดฆ่า ป้ายชื่อกฎ', body: 'กฎตามเงื่อนไข ดึงค่าจากเอกสารต้นทางมาแทนค่าที่อ่านได้ และแสดงค่าเดิมไว้ให้ดู ผลเป็น SYNONYM' },
      { code: 'valueGroups', th: 'เทียบตามกลุ่มค่า', look: 'ป้ายชื่อกฎ', body: 'ถ้าค่าในเอกสารอ้างอิงอยู่ในกลุ่มหนึ่ง ค่าที่ตรวจต้องอยู่ในอีกกลุ่ม ผลเป็น SYNONYM หรือ MISMATCH' },
      { code: 'itemMatch', th: 'ใช้กับ N รายการ', look: 'ป้ายเขียวมะนาว', body: 'กฎจับคู่รายการตามชื่อ แถวนี้ใช้กับ N รายการของเอกสารอ้างอิง ถ้าจับคู่ไม่ได้ขึ้นเป็นป้ายแดง "จับคู่แถวไม่ได้"' },
      { code: 'groupedQty', th: 'ทั้งแถว N / ไม่เทียบรายรายการ', look: 'พื้นเทา ป้ายเขียวมะนาว', body: 'เอกสารที่รวมจำนวนหลายรายการไว้แถวเดียว จึงไม่เทียบจำนวนรายรายการ ยอดรวมทั้งหมดเทียบที่แถว Total Quantity' },
      { code: 'legacyCodes', th: 'รหัส HS ฉบับเก่า', look: 'ตัวเล็กสีเทา เช่น 1234 (HS 2017)', body: 'รหัสในฉบับ (ปี) เก่าที่ระบุไว้ในไฟล์ แสดงให้ดูอย่างเดียว ไม่ใช้เทียบ' },
    ],
  },
  {
    title: 'เกิดจากเครื่องมือในหน้า Compare',
    hint: 'ผู้ใช้ทำเองระหว่างตรวจผล สถานะนี้ทำให้เซลล์เปลี่ยนจาก MISMATCH หรือไม่ถูกนับในผล',
    rows: [
      { code: 'skip', th: 'ข้ามการเปรียบเทียบ', look: 'พื้นเทา ค่าขีดฆ่า ปุ่ม "ข้ามการเปรียบเทียบ"', body: 'ผู้ใช้ตั้งกฎข้ามให้ฟิลด์ของเอกสารนั้นในงานนี้ ไม่นับตอนเช็กว่าตรงครบ คลิกที่ปุ่มเพื่อแก้ไขหรือยกเลิก' },
      { code: 'edited', th: 'แก้ค่า OCR', look: 'ช่องพิมพ์ในเซลล์', body: 'ดับเบิลคลิกเซลล์ MISMATCH แก้ค่า กด Enter แล้วยืนยันในหน้าต่าง "ยืนยันการแก้ไขข้อมูล" (แสดงค่าเดิมและค่าใหม่) คลิกที่อื่นเพื่อยกเลิก ระบบเทียบเซลล์นั้นซ้ำด้วยค่าที่แก้และบันทึกลงประวัติงาน' },
      { code: 'confirmed', th: 'ยืนยันโดยผู้ใช้', look: 'ป้ายเขียวอ่อน เครื่องหมายถูก', body: 'กด "ยืนยันใช้ค่านี้" ในเซลล์ MISMATCH ถือว่าผ่าน นับเป็นตรง และกดยกเลิกการยืนยันได้ (ปิดเมื่องานเป็น READY)' },
      { code: 'bug', th: 'รายงานปัญหา (Bug report)', look: 'ไอคอนแมลง มุมขวาบน ตัวเลขจำนวนรายการ', body: 'เอาเมาส์ชี้เซลล์เพื่อเห็นไอคอน กดเพื่อเปิดลิ้นชักรายงาน ถ้ามีรายงานไอคอนเป็นสีแดงค้างไว้พร้อมตัวเลข แต่ละรายการแก้ไขและลบได้ และถูกบันทึกในประวัติงาน' },
    ],
  },
];

// Mini copies of the compare-table cell, built with the same classes the app uses, so the examples
// stay recognisable. Each entry is the cell's background and its content.
const PillRule: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="mt-1 px-1.5 py-0.5 bg-slate-100 text-slate-600 border border-slate-200 rounded-[20px] text-[11px] font-black tracking-tight shadow-sm w-fit max-w-full">{children}</div>
);
const MainBadge: React.FC = () => (
  <div className="mt-1 px-1.5 py-0.5 bg-blue-100 text-blue-700 border border-blue-200 rounded-[4px] text-[8px] font-black uppercase tracking-wider shadow-sm w-fit">Main</div>
);
const OkValue: React.FC<{ value: string }> = ({ value }) => (
  <div className="flex items-center gap-2"><span className="break-all">{value}</span><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /></div>
);
const BluePill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="px-1.5 py-1 bg-blue-50 text-[#1f5df9] border border-blue-200 rounded-[4px] text-[10px] font-bold leading-tight flex items-start gap-1 max-w-full text-left"><Info size={11} className="shrink-0 mt-px" /><span className="break-all">{children}</span></div>
);
const LimePill: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="px-1.5 py-1 bg-lime-50 text-lime-800 border border-lime-200 rounded-[4px] text-[10px] font-bold leading-tight flex items-start gap-1 max-w-full text-left"><Info size={11} className="shrink-0 mt-px" /><span>{children}</span></div>
);
const Muted: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="text-[11px] font-bold text-slate-400 italic">{children}</span>
);

const CELL_PREVIEWS: Record<string, { bg: string; text?: string; bug?: number; node: React.ReactNode }> = {
  WAITING: { bg: 'bg-white', node: <div className="flex items-center gap-1.5 text-[10px] font-black text-slate-300 uppercase tracking-widest"><Loader2 size={10} className="animate-spin opacity-60" />WAITING</div> },
  MATCH: { bg: 'bg-emerald-50', text: 'text-slate-600', node: <OkValue value="INV-2026-001" /> },
  SYNONYM: { bg: 'bg-emerald-50', text: 'text-slate-600', node: <><OkValue value="Bangkok" /><PillRule>Fuzzy 92%</PillRule></> },
  MISMATCH: { bg: 'bg-rose-50/30', text: 'text-rose-600', node: <><div className="flex items-center gap-2"><span>INV-2026-<span className="bg-rose-200 text-rose-800 rounded-[2px] font-bold px-0.5">0</span>01</span><XCircle size={14} className="text-rose-500 shrink-0" /></div><div className="mt-1 px-2.5 py-0.5 rounded bg-emerald-500 text-white font-extrabold text-[9px] uppercase tracking-wider shadow-sm flex items-center gap-1"><Check size={9} strokeWidth={4} />ยืนยันใช้ค่านี้</div></> },
  NA: { bg: 'bg-slate-50/10 opacity-50', text: 'text-slate-300', node: <span>N/A</span> },
  Main: { bg: 'bg-blue-50', text: 'text-slate-600', node: <><span>INV-2026-001</span><MainBadge /></> },
  missingInMain: { bg: 'bg-blue-50', node: <><Muted>ไม่มีในเอกสารหลัก</Muted><MainBadge /></> },
  notInDoc: { bg: 'bg-slate-50/60', node: <Muted>ไม่มีฟิลด์นี้ในเอกสาร</Muted> },
  '(ไม่มีไฟล์)': { bg: 'bg-slate-50/5', node: <span className="text-xs font-bold text-slate-400 font-mono">-</span> },
  '(ไม่มีกฎ)': { bg: 'bg-slate-100/60', node: <div className="h-6" /> },
  Summary: { bg: 'bg-purple-50', text: 'text-purple-700', node: <span>1,200</span> },
  mergedInfo: { bg: 'bg-emerald-50', text: 'text-slate-600', node: <div className="flex items-center gap-2"><span>30</span><CheckCircle2 size={14} className="text-emerald-500 shrink-0" /><Info size={13} className="text-[#1f5df9] shrink-0" /></div> },
  composedInfo: { bg: 'bg-emerald-50', text: 'text-slate-600', node: <><OkValue value="123 Sukhumvit, Bangkok" /><BluePill>123 Sukhumvit + Bangkok</BluePill></> },
  composedInto: { bg: 'bg-slate-50/60', node: <><Muted>ไม่มีฟิลด์นี้ในเอกสาร</Muted><BluePill>รวมอยู่ใน Address</BluePill></> },
  conditionalSource: { bg: 'bg-emerald-50', text: 'text-slate-600', node: <><OkValue value="TH BKK" /><span className="text-[10px] font-semibold text-slate-400 line-through decoration-slate-300">ค่าเดิม: Bangkok Port</span><PillRule>เปรียบเทียบตามเงื่อนไข</PillRule></> },
  valueGroups: { bg: 'bg-emerald-50', text: 'text-slate-600', node: <><OkValue value="CIF" /><PillRule>เทียบตามกลุ่มค่า</PillRule></> },
  itemMatch: { bg: 'bg-emerald-50', text: 'text-slate-600', node: <><OkValue value="8517.62" /><LimePill>ใช้กับ 3 รายการ</LimePill></> },
  groupedQty: { bg: 'bg-slate-50/60', node: <><Muted>ไม่เทียบรายรายการ</Muted><div className="px-1.5 py-0.5 bg-lime-50 text-lime-800 border border-lime-200 rounded-[4px] text-[9px] font-black tracking-tight w-fit">ทั้งแถว 120</div></> },
  legacyCodes: { bg: 'bg-emerald-50', text: 'text-slate-600', node: <><OkValue value="8517.62" /><span className="text-[10px] font-semibold text-slate-400 font-mono">8517.69 (HS 2017)</span></> },
  skip: { bg: 'bg-slate-100/70', node: <><span className="text-[11px] font-bold text-slate-400 line-through decoration-slate-300">INV-2026-001</span><div className="px-1.5 py-0.5 bg-slate-200 text-slate-600 border border-slate-300 rounded-[4px] text-[8px] font-black uppercase tracking-wider flex items-center gap-1"><SkipForward size={9} strokeWidth={3} />ข้ามการเปรียบเทียบ</div></> },
  edited: { bg: 'bg-rose-50/30', node: <div className="w-full flex flex-col items-center gap-1"><div className="w-full text-center text-[11px] font-black text-rose-700 bg-white border border-rose-300 rounded px-1.5 py-0.5 ring-2 ring-rose-400/30">INV-2026-001</div><span className="text-[9px] font-bold text-slate-400 leading-tight">กด Enter เพื่อใช้ค่านี้ · คลิกที่อื่นเพื่อยกเลิก</span></div> },
  confirmed: { bg: 'bg-emerald-50/10', text: 'text-emerald-700', node: <><span>INV-2026-0</span><div className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/60 rounded-[4px] text-[9px] font-black tracking-tight shadow-sm flex items-center gap-1"><Check size={9} className="text-emerald-600" strokeWidth={4} />ยืนยันโดยผู้ใช้</div></> },
  bug: { bg: 'bg-rose-50/30', text: 'text-rose-600', bug: 2, node: <div className="flex items-center gap-2"><span>INV-2026-0</span><XCircle size={14} className="text-rose-500 shrink-0" /></div> },
};

const CellPreview: React.FC<{ code: string }> = ({ code }) => {
  const c = CELL_PREVIEWS[code];
  if (!c) return null;
  return (
    <div className={`relative w-[200px] rounded-md border border-slate-200 overflow-hidden ${c.bg}`} aria-hidden="true">
      <div className={`px-4 py-4 text-[11px] font-black text-center flex flex-col items-center gap-1.5 ${c.text ?? ''}`}>
        {c.node}
      </div>
      {c.bug !== undefined && (
        <span className="absolute top-1 right-1 w-5 h-5 rounded-[4px] flex items-center justify-center border text-rose-500 bg-rose-50 border-rose-200">
          <Bug size={11} strokeWidth={2.5} />
          <span className="absolute -top-1.5 -right-1.5 min-w-[14px] h-[14px] px-[3px] rounded-full bg-rose-500 text-white text-[8px] font-black leading-none flex items-center justify-center shadow-sm">{c.bug}</span>
        </span>
      )}
    </div>
  );
};

const CellStatusTable: React.FC = () => (
  <div className="flex flex-col gap-5">
    {CELL_STATUS_GROUPS.map(group => (
      <div key={group.title} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100">
          <h3 className="text-sm font-black" style={{ color: NAVY }}>{group.title}</h3>
          <p className="text-[12px] text-slate-500 font-medium mt-0.5 leading-relaxed">{group.hint}</p>
        </div>
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="px-4 py-2 w-[210px]">ที่เซลล์</th>
              <th className="px-4 py-2 w-[236px]">ตัวอย่าง</th>
              <th className="px-4 py-2">ความหมาย</th>
            </tr>
          </thead>
          <tbody>
            {group.rows.map(r => (
              <tr key={r.code} className="border-t border-slate-100 align-top">
                <td className="px-4 py-3">
                  <div className="font-bold" style={{ color: NAVY }}>{r.th}</div>
                  <code className="font-mono text-[11px] font-bold text-[#1f5df9]">{r.code}</code>
                </td>
                <td className="px-4 py-3">
                  <CellPreview code={r.code} />
                  <div className="text-[11px] text-slate-400 font-medium mt-1.5 leading-snug w-[200px]">{r.look}</div>
                </td>
                <td className="px-4 py-3 text-slate-600 font-medium leading-relaxed">{r.body}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ))}
  </div>
);

const COMPARE_METHODS = [
  { code: 'EXACT', th: 'ตรงกัน', body: 'ตรงกันทุกตัวอักษร (ตัดช่องว่าง ไม่สนตัวพิมพ์เล็กใหญ่)' },
  { code: 'FUZZY', th: 'ใกล้เคียงกัน', body: 'วัดความคล้ายเป็นเปอร์เซ็นต์ ตั้งเกณฑ์ผ่านได้ 0–100' },
  { code: 'BILINGUAL', th: 'Bilingual', body: 'ให้ AI แปลความหมายก่อนเทียบ ข้ามภาษาได้' },
  { code: 'NUMBER_WORD', th: 'ตัวเลข / คำอ่าน', body: 'แปลงเป็นตัวเลขก่อนเทียบ รองรับเลขไทยและเครื่องหมายจุลภาค' },
  { code: 'EXISTENCE', th: 'ความมีอยู่', body: 'เช็กว่ามีข้อมูลหรือไม่ ไม่เทียบค่า' },
  { code: 'MASTER_LOOKUP', th: 'Master lookup', body: 'ตรวจความถูกต้องกับฐานข้อมูลหลัก (ลูกค้า สินค้า ผู้ขาย สกุลเงิน)' },
  { code: 'CONDITIONAL', th: 'ตามเงื่อนไข', body: 'เลือกวิธีเทียบตามค่าของฟิลด์อื่นก่อน' },
  { code: 'VALUE_GROUPS', th: 'เทียบตามกลุ่มค่า', body: 'ถ้าฟิลด์ในเอกสารอ้างอิงอยู่ในกลุ่มค่าหนึ่ง ฟิลด์ที่ตรวจต้องอยู่ในอีกกลุ่มที่กำหนด มีหลายเงื่อนไขและทางสำรอง' },
  { code: 'ITEM_MATCH', th: 'จับคู่รายการตามชื่อ', body: 'จับคู่แถวของเอกสารที่รวมรายการ (เช่น Form FTA) เข้ากับรายการของเอกสารอ้างอิงด้วยชื่อ แล้วเทียบทีละรายการ' },
  { code: 'DATE_NORMALIZATION', th: 'ปรับรูปแบบวันที่', body: 'ปรับ พ.ศ. / ค.ศ. และรูปแบบวันที่ให้ตรงกันก่อนเทียบ' },
  { code: 'NONE', th: 'ไม่ต้องเปรียบเทียบ', body: 'ข้ามฟิลด์นี้ในกฎ' }
];

const RULES = [
  'งานที่ N ใช้ได้ก็ต่อเมื่องานที่ 1 ถึง N-1 ทุกงานเป็น READY งานที่ถูกตีกลับจึงล็อกงานหลังจากนั้นอีกครั้งทันที',
  'ปุ่ม "เสร็จสิ้น" เปิดเมื่อเอกสารที่มีไฟล์ทุกคอลัมน์เป็น MATCHED (คอลัมน์ที่ไม่มีไฟล์ไม่นับ) และงานนั้นยังไม่ READY หรือ REJECTED',
  'เทียบอัตโนมัติเมื่อมีเอกสารที่อ่านเสร็จอย่างน้อย 2 ไฟล์และไม่มีไฟล์ค้างอ่าน (ทั้งหลังกดอ่านไฟล์ และหลังพาเอกสารไปงานถัดไป)',
  'ตีกลับได้เฉพาะงานที่ 2 ขึ้นไป และตีกลับได้ครั้งละหนึ่งขั้น คือส่งงานก่อนหน้ากลับมาแก้ ต้องระบุเหตุผล',
  'การลงมือครั้งแรกในงาน (อัปโหลด อ่านไฟล์ แก้ค่า ยืนยัน) มอบงานให้ผู้ใช้คนนั้นเป็นผู้รับผิดชอบล่าสุดอัตโนมัติ',
  'สถานะงานที่เห็นในรายการคือ getJobStatus() ซึ่งคำนวณจากสถานะเอกสาร ยกเว้น READY และ REJECTED ที่คงค่าที่ตั้งไว้'
];

const USER_STEPS = [
  { n: 1, you: 'เปิดรายการงาน กด "สร้างรายการใหม่"', sys: 'แสดงทุก Shipment พร้อมการ์ดสรุป กดการ์ดเพื่อกรองตาราง' },
  { n: 2, you: 'ตั้งชื่อ Shipment (เลือก Preset ถ้ามีหลายชุด)', sys: 'ดึงลำดับงานย่อยจาก Preset ให้ แก้ไม่ได้เมื่อใช้ Preset' },
  { n: 3, you: 'กด "ดูงานย่อย" แล้วเปิดงานแรก', sys: 'งานที่ 2 ขึ้นไปแสดง "ยังเริ่มไม่ได้" จนงานก่อนหน้าเสร็จ' },
  { n: 4, you: 'อยู่ที่หน้าเปรียบเทียบ ตารางยังว่าง', sys: 'แสดงคอลัมน์เอกสารที่งานนี้ต้องใช้ พร้อมปุ่มอัปโหลดต่อคอลัมน์' },
  { n: 5, you: 'อัปโหลดไฟล์ในหน้าต่าง Replace & Merge', sys: 'เลือก Template ให้ตามความเหมือน เริ่ม OCR ทันทีถ้าติ๊กไว้' },
  { n: 6, you: 'รอ', sys: 'อ่านไฟล์ราว 5 วินาที แล้วเทียบอัตโนมัติเมื่อมีอย่างน้อย 2 ไฟล์' },
  { n: 7, you: 'ถ้ามีฟิลด์ไม่ตรง ตรวจและจัดการทีละฟิลด์', sys: 'สถานะ "รอตรวจสอบ" ฟิลด์ไม่ตรงถูกเน้นสีแดง' },
  { n: 8, you: 'เมื่อตรงครบ กด "เสร็จสิ้น"', sys: 'เปิดปุ่มให้กดเมื่อทุกไฟล์ที่มีตรงกัน' },
  { n: 9, you: 'ยืนยันในหน้าต่าง', sys: 'งานเป็น "เสร็จสมบูรณ์" และพาไปงานถัดไป' },
  { n: 10, you: 'ทำงานถัดไปต่อ', sys: 'พาไฟล์ที่ใช้ซ้ำและคอมเมนต์มาให้ ทำซ้ำตั้งแต่ขั้น 4' },
  { n: 11, you: 'ถ้าพบว่างานก่อนหน้ายังผิด กดปุ่มตีกลับ ใส่เหตุผล', sys: 'งานก่อนหน้าเป็น "ถูกตีกลับ" งานหลังจากนั้นล็อกอีกครั้ง' }
];

// ---- small building blocks ---------------------------------------------------------------------

const Hero: React.FC<{ eyebrow: string; title: string; lead: string; sources: string[] }> = ({ eyebrow, title, lead, sources }) => (
  <section className="rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#1f5df9] text-[11px] font-black border border-blue-100">
      <Info size={12} /> {eyebrow}
    </div>
    <h1 className="text-3xl font-black tracking-tight mt-4 leading-tight" style={{ color: NAVY }}>{title}</h1>
    <p className="text-base text-slate-600 font-medium mt-3 leading-relaxed max-w-3xl">{lead}</p>
    <div className="flex flex-wrap gap-2 mt-5">
      {sources.map(s => (
        <code key={s} className="px-2 py-1 rounded-[6px] bg-slate-100 border border-slate-200 text-[11px] font-mono text-slate-500">{s}</code>
      ))}
    </div>
  </section>
);

const SectionTitle: React.FC<{ title: string; subtitle?: string }> = ({ title, subtitle }) => (
  <div className="mb-5">
    <h2 className="text-xl font-black tracking-tight" style={{ color: NAVY }}>{title}</h2>
    {subtitle && <p className="text-sm text-slate-500 font-medium mt-1 leading-relaxed max-w-3xl">{subtitle}</p>}
  </div>
);

const GlossaryTable: React.FC<{ rows: { code: string; th: string; body: string }[] }> = ({ rows }) => (
  <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
    <table className="w-full text-left text-[13px]">
      <thead>
        <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400">
          <th className="px-4 py-2.5 w-[210px]">ค่า (enum)</th>
          <th className="px-4 py-2.5 w-[200px]">ที่หน้าจอ</th>
          <th className="px-4 py-2.5">ความหมาย</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(r => (
          <tr key={r.code} className="border-t border-slate-100 align-top">
            <td className="px-4 py-2.5"><code className="font-mono text-[12px] font-bold text-[#1f5df9]">{r.code}</code></td>
            <td className="px-4 py-2.5 font-bold" style={{ color: NAVY }}>{r.th}</td>
            <td className="px-4 py-2.5 text-slate-600 font-medium leading-relaxed">{r.body}</td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

// ---- sub-pages ---------------------------------------------------------------------------------

const SystemFlowPage: React.FC = () => (
  <>
    <Hero
      eyebrow="Data Comparison · สำหรับ Dev / QA"
      title="Flow ของระบบ Data Comparison"
      lead="ตั้งแต่สร้าง Shipment จนปิดงาน ใครทำอะไร สถานะของงานและของเอกสารเปลี่ยนตอนไหน และกติกาที่ต้องรู้เวลาเขียนเทสต์ อ้างอิงจากโค้ดที่ใช้งานจริงในแอป ไม่ใช่จากแบบร่าง"
      sources={['components/DataComparison.tsx', 'components/CreateJobModal.tsx', 'components/RuleMatrix.tsx', 'types.ts']}
    />

    <section>
      <SectionTitle title="เส้นทางของ Shipment" subtitle="แบ่งเป็น 3 เลน คือผู้ใช้งาน ระบบ (OCR และเปรียบเทียบ) และลำดับงานใน Shipment เส้นประคือเส้นทางวนกลับ" />
      <DiagramFigure svg={systemFlowSvg} className="mb-6">
        เลขในกล่องตรงกับตารางด้านล่าง · ต้นฉบับ <code className="font-mono">docs/diagrams/data-comparison-flow.html</code>
      </DiagramFigure>
      <ol className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {FLOW_STEPS.map(step => (
          <li key={step.n} className="rounded-xl border border-slate-200 bg-white p-4 flex gap-3">
            <span className="w-7 h-7 shrink-0 rounded-[6px] border border-slate-300 text-[12px] font-mono font-bold flex items-center justify-center" style={{ color: NAVY }}>{step.n}</span>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-black" style={{ color: NAVY }}>{step.title}</h3>
                <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-slate-100 text-slate-500">{step.who}</span>
              </div>
              <p className="text-[13px] text-slate-600 font-medium leading-relaxed mt-1">{step.body}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>

    <section>
      <SectionTitle title="สถานะของงาน (Job status)" subtitle="งานย่อยหนึ่งงานเปลี่ยนสถานะตามผลการอ่านและเปรียบเทียบไฟล์" />
      <DiagramFigure svg={jobStatusSvg} className="mb-6">
        ต้นฉบับ <code className="font-mono">docs/diagrams/job-status.html</code>
      </DiagramFigure>
      <GlossaryTable rows={JOB_STATUSES} />
    </section>

    <section>
      <SectionTitle title="สถานะของเอกสาร (Document status)" subtitle="แต่ละคอลัมน์เอกสารในหน้าเปรียบเทียบมีสถานะของตัวเอง งานจะ REVIEW หรือ PENDING ตามสถานะของเอกสารรวมกัน" />
      <DiagramFigure svg={docStatusSvg} className="mb-6">
        ต้นฉบับ <code className="font-mono">docs/diagrams/doc-status.html</code>
      </DiagramFigure>
      <GlossaryTable rows={DOC_STATUSES} />
    </section>

    <section>
      <SectionTitle title="สถานะของเซลล์ในตารางเปรียบเทียบ (Cell status)" subtitle="ตารางผลเปรียบเทียบแสดงสถานะต่อเซลล์ (ฟิลด์ × เอกสาร) ซึ่งมาจากผลการเทียบ จากกฎที่ตั้งใน Compare rules และจากเครื่องมือที่ผู้ใช้ใช้ในหน้านี้ เซลล์หนึ่งมีได้หลายป้ายพร้อมกัน เช่น MATCH ที่มีป้ายรวมค่า และมีรายงานปัญหาติดอยู่" />
      <CellStatusTable />
    </section>

    <section>
      <SectionTitle title="วิธีเปรียบเทียบใน Rule Matrix" subtitle="ตั้งต่อฟิลด์ในหน้า Compare rules ตรงกับตัวเลือกในแอปตอนนี้" />
      <GlossaryTable rows={COMPARE_METHODS} />
    </section>

    <section>
      <SectionTitle title="กติกาที่ต้องรู้เวลาเขียนเทสต์" />
      <ul className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
        {RULES.map(rule => (
          <li key={rule} className="px-4 py-3 flex gap-3 text-[13px] text-slate-600 font-medium leading-relaxed">
            <ChevronRight size={16} className="shrink-0 mt-0.5 text-[#1f5df9]" />
            <span>{rule}</span>
          </li>
        ))}
      </ul>
    </section>
  </>
);

const UserFlowPage: React.FC = () => (
  <>
    <Hero
      eyebrow="Data Comparison · ผู้ใช้งาน"
      title="User flow: Shipment → ปิดงาน"
      lead="ขั้นตอนที่ผู้ใช้ทำจริงในแอปทีละหน้าจอ ตั้งแต่สร้าง Shipment อัปโหลดไฟล์ ตรวจผลเปรียบเทียบ จนกดเสร็จสิ้นและส่งต่อไปงานถัดไป ภาพทุกภาพแคปจากแอปจริง"
      sources={['components/DataComparison.tsx', 'components/CreateJobModal.tsx']}
    />

    <section>
      <SectionTitle title="ภาพรวม 4 ช่วง" subtitle="อ่านจากซ้ายไปขวา แถวถัดไปกลับทิศ ตามเลขกำกับ กดปุ่มมุมขวาบนของภาพเพื่อดูแบบเต็มจอและซูม" />
      <DiagramFigure svg={userFlowSvg} className="mb-6">
        ต้นฉบับ <code className="font-mono">docs/diagrams/user-flow-shipment-export.html</code> · ภาพหน้าจอ <code className="font-mono">public/docs/shots/</code>
      </DiagramFigure>
    </section>

    <section>
      <SectionTitle title="รายละเอียดทีละขั้น" subtitle="เลขตรงกับภาพด้านบน บอกว่าผู้ใช้ทำอะไร และระบบตอบสนองอย่างไร" />
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="px-4 py-2.5 w-14">#</th>
              <th className="px-4 py-2.5">ผู้ใช้ทำ</th>
              <th className="px-4 py-2.5">ระบบตอบสนอง</th>
            </tr>
          </thead>
          <tbody>
            {USER_STEPS.map(s => (
              <tr key={s.n} className="border-t border-slate-100 align-top">
                <td className="px-4 py-2.5 font-mono font-bold text-[#1f5df9]">{s.n}</td>
                <td className="px-4 py-2.5 font-bold" style={{ color: NAVY }}>{s.you}</td>
                <td className="px-4 py-2.5 text-slate-600 font-medium leading-relaxed">{s.sys}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  </>
);

// ---- page --------------------------------------------------------------------------------------

export const DocsPage: React.FC = () => {
  const [page, setPage] = useState<PageId>(pageFromHash);

  useEffect(() => {
    const onHash = () => { setPage(pageFromHash()); window.scrollTo({ top: 0 }); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  useEffect(() => {
    const previous = document.title;
    document.title = `${PAGES.find(p => p.id === page)?.title ?? 'Docs'} — BizX Docs`;
    return () => { document.title = previous; };
  }, [page]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700 font-sans">
      {/* Narrow screens: top bar. Desktop (lg+): fixed left menu below. */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-5 py-3 flex items-center gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <img src="/logo-bizx-mark.svg" alt="BizX" className="w-6 h-6" />
            <span className="font-black text-sm" style={{ color: NAVY }}>Docs</span>
          </div>
          <nav className="flex items-center gap-1 overflow-x-auto text-[12px] font-bold" aria-label="เมนูเอกสาร">
            {PAGES.map(p => (
              <a
                key={p.id}
                href={`#${p.id}`}
                aria-current={page === p.id ? 'page' : undefined}
                className={`px-2.5 py-1 rounded-[4px] whitespace-nowrap transition-colors ${page === p.id ? 'bg-blue-50 text-[#1f5df9]' : 'text-slate-500 hover:bg-blue-50 hover:text-[#1f5df9]'}`}
              >
                {p.label}
              </a>
            ))}
            <a href="/design-process" className="ml-2 px-2.5 py-1 rounded-[4px] text-[#1f5df9] hover:bg-blue-50 whitespace-nowrap transition-colors inline-flex items-center gap-1">
              Design Process <ExternalLink size={12} />
            </a>
          </nav>
        </div>
      </header>

      <div className="max-w-[1360px] mx-auto px-5 lg:flex lg:gap-10">
        <aside className="hidden lg:block w-60 shrink-0">
          <nav className="sticky top-0 h-screen overflow-y-auto py-10 flex flex-col gap-1" aria-label="เมนูเอกสาร">
            <div className="flex items-center gap-2 px-2 mb-5">
              <img src="/logo-bizx-mark.svg" alt="BizX" className="w-6 h-6" />
              <span className="font-black text-sm" style={{ color: NAVY }}>Docs</span>
            </div>
            <div className="px-3 mb-1 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400">
              <ArrowLeftRight size={12} /> {GROUP}
            </div>
            {PAGES.map(p => {
              const active = page === p.id;
              const Icon = p.icon;
              return (
                <a
                  key={p.id}
                  href={`#${p.id}`}
                  aria-current={active ? 'page' : undefined}
                  className={`ml-3 px-3 py-2 rounded-[4px] border-l-2 transition-colors ${
                    active ? 'bg-blue-50 text-[#1f5df9] border-[#1f5df9]' : 'text-slate-500 border-slate-200 hover:bg-blue-50/60 hover:text-[#1f5df9]'
                  }`}
                >
                  <span className="flex items-center gap-2 text-[13px] font-bold"><Icon size={14} /> {p.label}</span>
                  <span className="block text-[11px] font-medium text-slate-400 mt-0.5 pl-[22px]">{p.hint}</span>
                </a>
              );
            })}
            <div className="mt-4 pt-4 border-t border-slate-200">
              <a
                href="/design-process"
                className="px-3 py-1.5 rounded-[4px] text-[13px] font-bold text-[#1f5df9] hover:bg-blue-50 transition-colors flex items-center gap-1.5"
              >
                Design Process <ExternalLink size={12} />
              </a>
              <p className="px-3 mt-1 text-[11px] font-medium text-slate-400 leading-snug">วิธีออกแบบ BizX ด้วย vibe design กับ Claude</p>
            </div>
          </nav>
        </aside>

        <main className="flex-1 min-w-0 py-10 flex flex-col gap-12">
          {page === 'system-flow' ? <SystemFlowPage /> : <UserFlowPage />}
        </main>
      </div>
    </div>
  );
};
