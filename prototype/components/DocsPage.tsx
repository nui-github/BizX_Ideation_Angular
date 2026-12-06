import React, { useEffect, useState } from 'react';
import systemFlowSvg from './docs/data-comparison-flow.svg?raw';
import jobStatusSvg from './docs/job-status.svg?raw';
import docStatusSvg from './docs/doc-status.svg?raw';
import userFlowSvg from './docs/user-flow.svg?raw';
import adminFlowSvg from './docs/admin-flow.svg?raw';
import { DiagramFigure } from './design-process/DiagramFigure';
import { ConfigProvider, Button as AButton, Input as AInput, Select as ASelect, Switch as ASwitch, Checkbox as ACheckbox, Radio as ARadio, Tag as ATag, Table as ATable, Alert as AAlert, Modal as AModal, Drawer as ADrawer, Tabs as ATabs, message as amessage, notification as anotification } from 'antd';
import { Workflow, MousePointerClick, ArrowLeftRight, ChevronRight, Info, ExternalLink, Check, X, HelpCircle, Loader2, Bug, Undo2, AlertTriangle, Settings, History, GitCommitHorizontal, Palette, Search, Plus, Pencil, Trash2, Upload, Download, FileText, Bell } from 'lucide-react';

// Standalone page, served at /docs (see index.tsx). Like /design-process it is not linked from the
// app's menu — open the URL directly. It holds the system documentation for Data Comparison as sub-pages
// (hash routes): the system flow for dev / QA and the screen-by-screen user flow. Diagrams are drawn with
// the diagram-design skill (profile "bizx"); sources live in docs/diagrams/*.html and the SVGs here are
// extracted from them with docs/diagrams/extract-svgs.py.

const NAVY = '#010136';

type PageId = 'system-flow' | 'user-flow' | 'admin-flow' | 'design-system' | 'change-logs';

const GROUP = 'Data Comparison';
const LOG_GROUP = 'โปรเจกต์';
const PAGES: { id: PageId; label: string; hint: string; icon: React.ElementType; title: string; group: string }[] = [
  { id: 'system-flow', label: 'Flow ของระบบ', hint: 'สำหรับ Dev / QA', icon: Workflow, title: 'Flow ของระบบ Data Comparison', group: GROUP },
  { id: 'user-flow', label: 'User flow', hint: 'Shipment → ปิดงาน', icon: MousePointerClick, title: 'User flow: Shipment → ปิดงาน', group: GROUP },
  { id: 'admin-flow', label: 'Admin flow', hint: 'ตั้งค่าระบบก่อนใช้งาน', icon: Settings, title: 'Admin flow: ตั้งค่าระบบ', group: GROUP },
  { id: 'design-system', label: 'Design system', hint: 'ฟอนต์ ไอคอน สี และชุดคอมโพเนนต์', icon: Palette, title: 'Design system', group: LOG_GROUP },
  { id: 'change-logs', label: 'Change logs', hint: 'รายการแก้ไขล่าสุดจาก GitHub', icon: History, title: 'Change logs', group: LOG_GROUP }
];

const pageFromHash = (): PageId => {
  const h = window.location.hash.replace('#', '');
  return h === 'user-flow' || h === 'admin-flow' || h === 'design-system' || h === 'change-logs' ? h : 'system-flow';
};

// ---- content -------------------------------------------------------------------------------------

const FLOW_STEPS = [
  { n: 1, who: 'ผู้ใช้งาน', title: 'สร้าง Shipment', body: 'กด "สร้างรายการใหม่ (Shipment)" ตั้งชื่อ Shipment (ชื่อซ้ำไม่ได้) ระบบเลือกชุด (Preset) ที่ผูกกับทีมให้ ลำดับงานย่อยถูกล็อก ใส่ได้แค่ชื่อกับเลขที่ควบคุมของงานแรก (เช่น CN-TH-2026-80942) ถ้าทีมไม่มีชุด สร้างลำดับเอง เลือก Workflow ของแต่ละงานย่อย ลากสลับลำดับ และระบบเตือนเมื่อ Workflow ที่ต่อกันส่งงานต่อให้กันไม่ได้' },
  { n: 2, who: 'ระบบ', title: 'สร้างงานแรกของ Shipment', body: 'กดสร้างแล้วระบบสร้างเฉพาะงานแรกและเปิดหน้างานนั้นให้ งานถัดไปในลำดับยังไม่ถูกสร้าง แสดงในหน้ากลุ่มงานเป็น "ยังไม่ได้สร้าง" พร้อม "ยังเริ่มไม่ได้"' },
  { n: 3, who: 'ผู้ใช้งาน', title: 'อัปโหลดไฟล์', body: 'อัปโหลดต่อคอลัมน์เอกสารในหน้างาน รองรับ PDF รูปภาพ XML และ Excel เลือกหน้าที่จะอ่านและ Template ได้ (ระบบแนะนำให้จาก layout) ถ้าคอลัมน์มีไฟล์อยู่แล้ว เลือก "ทับชุดเดิม" หรือ "รวมกับชุดเดิม" ได้ ติ๊ก "เริ่มกระบวนการสกัดข้อมูล (OCR) ทันที" ไว้ (ติ๊กไว้เป็นค่าเริ่มต้น เมื่อ Workflow มีขั้น Extract) ไม่เช่นนั้นเอกสารเป็น RECEIVED รอกด "Extract Document"' },
  { n: 4, who: 'ระบบ', title: 'อ่านไฟล์ (Extract)', body: 'เอกสารเป็น EXTRACTING แล้วเป็น EXTRACTED เมื่อสำเร็จ หรือ EXTRACT_FAILED ถ้าอ่านไม่ได้ (กด "Extract อีกครั้ง") ระหว่างนี้ปุ่ม "เสร็จสิ้น" ถูกบล็อก' },
  { n: 5, who: 'ระบบ', title: 'เปรียบเทียบตามกฎ', body: 'ทุกครั้งที่ Extract เสร็จ ระบบรันเปรียบเทียบใหม่เองตามชุดกฎ (Comparison rule set) ที่ผูกกับงาน ผลเทียบมาจากเอกสารที่อ่านเสร็จแล้วเท่านั้น และอัปเดตเองเมื่อมีเอกสารอ่านเสร็จเพิ่ม ถ้ามีฟิลด์ไม่ตรง งานเป็น "รอตรวจสอบ"' },
  { n: 6, who: 'ผู้ใช้งาน', title: 'ตรวจสอบและแก้ไข', body: 'ดับเบิลคลิกแก้ค่าที่ OCR อ่านมา กด "ยืนยันใช้ค่านี้" (รายเซลล์ ทั้งเอกสาร หรือเฉพาะบางฟิลด์) แจ้งปัญหาที่เซลล์ หรืออัปโหลดไฟล์ที่ถูกต้องมาแทน (วนกลับไปอ่านใหม่)' },
  { n: 7, who: 'ผู้ใช้งาน', title: 'กด "เสร็จสิ้น"', body: 'ก่อนกด ถ้างานนี้มีงานก่อนหน้าและพบว่างานก่อนหน้ายังผิด ให้กดตีกลับแทน (ใส่เหตุผล งานก่อนหน้าเป็นถูกตีกลับ แล้วระบบพาไปหน้ากลุ่มงาน) ถ้าไม่ตีกลับ กดได้เมื่อมีไฟล์อย่างน้อย 1 ไฟล์ อ่านไฟล์เสร็จแล้ว ผลเทียบรันแล้ว และไม่มีฟิลด์ไม่ตรงที่ยังไม่ยืนยันหรือแก้ แล้วยืนยันในหน้าต่าง' },
  { n: 8, who: 'ระบบ', title: 'เปิดงานถัดไป', body: 'หลังส่งงาน ระบบไปหางานถัดไปในสายงานให้ งานถัดไปถูกสร้างที่หลังบ้าน (ถ้ายังไม่ขึ้น หน้าเว็บรอแล้วลองใหม่สูงสุด 3 ครั้ง) เปิดหน้างานนั้นให้ ถ้าไม่มีงานถัดไปหรือเปิดแก้ไขไม่ได้ จะพาไปหน้ากลุ่มงานหรือรายการงานแทน' }
];

const JOB_STATUSES = [
  { code: 'WAITING', th: 'รอไฟล์ครบ', body: 'ขั้นรับไฟล์ ยังรอไฟล์ตามที่กำหนดให้ครบ' },
  { code: 'READY', th: 'รอดำเนินการ', body: 'อัปโหลดเอกสารครบแล้วแต่ยังไม่เริ่มอ่านไฟล์หรือเปรียบเทียบ ให้กด "อ่านไฟล์" ที่การ์ดเอกสารเพื่อเริ่ม' },
  { code: 'EXTRACTING', th: 'กำลัง Extract', body: 'ขั้น Extract ระบบกำลังดึงข้อมูลจากเอกสาร ระหว่างนี้ปุ่ม "เสร็จสิ้น" ถูกบล็อกจนอ่านเสร็จ' },
  { code: 'REVIEWING', th: 'รอตรวจสอบ', body: 'พบข้อมูลที่ไม่ตรงกัน (Mismatch) ให้ผู้ใช้ตรวจในหน้างานแล้วแก้หรือยืนยันให้ถูกต้อง' },
  { code: 'COMPARING', th: 'กำลังเปรียบเทียบข้อมูล', body: 'ระบบ AI กำลังเปรียบเทียบข้อมูล สถานะอัปเดตเองเมื่อเสร็จ' },
  { code: 'SENDING', th: 'กำลังส่งไฟล์', body: 'ขั้นส่งไฟล์ ส่งข้อมูลออกสู่ระบบ' },
  { code: 'DONE', th: 'ส่งออกแล้ว', body: 'ส่งออกข้อมูลเรียบร้อย ข้อมูลยังอยู่บนงานเพื่อความโปร่งใส และปุ่มทั้งหมดเป็นอ่านอย่างเดียว' },
  { code: 'COMPLETED', th: 'เสร็จสมบูรณ์', body: 'เอกสารทั้งหมดเปรียบเทียบแล้วตรงกัน (Matched) พร้อมส่งออกข้อมูล (Export)' },
  { code: 'REJECTED', th: 'ถูกตีกลับ', body: 'งานถัดไปในสายงานกดตีกลับมาพร้อมเหตุผล ให้กดไอคอนข้างสถานะเพื่อดูเหตุผล แก้ไขแล้วกด "เสร็จสิ้น" อีกครั้ง' },
  { code: 'OPEN / APPROVED / CLOSED', th: 'รอดำเนินการ / อนุมัติแล้ว / ปิดแล้ว', body: 'ค่าที่เว็บมีชื่อแสดงให้ ไม่อยู่ใน Status Guide COMPLETED, DONE, APPROVED และ CLOSED นับเป็นงานจบ ปุ่มแก้ไขถูกปิด' }
];

const DOC_STATUSES = [
  { code: '(ไม่มีสถานะ)', th: 'ยังไม่มีไฟล์', body: 'คอลัมน์ยังไม่มีไฟล์ ปุ่มที่หัวคอลัมน์เป็น "อัปโหลดไฟล์"' },
  { code: 'RECEIVED', th: 'อัปโหลดแล้ว', body: 'มีไฟล์แล้วแต่ยังไม่อ่าน ปุ่มที่หัวคอลัมน์เป็น "Extract Document" เปิดดูหรือแก้ข้อมูลได้' },
  { code: 'EXTRACTING', th: 'กำลังอ่านไฟล์', body: 'ทั้งคอลัมน์เป็นพื้นฟ้า แสดง "กำลังอ่านไฟล์..." ป้ายเทียบกับเอกสารหลักเป็น PROCESSING และปุ่ม "เสร็จสิ้น" ถูกบล็อก (แจ้ง "กำลังอ่านข้อมูลจากเอกสาร … — รอให้เสร็จก่อน")' },
  { code: 'EXTRACTED', th: 'สกัดข้อมูลแล้ว', body: 'หลังบ้านตอบ COMPLETED ระบบแจ้ง "Extract เสร็จแล้ว" และรันการเปรียบเทียบใหม่ทันที ดับเบิลคลิกเซลล์เพื่อแก้ค่าได้ (เมื่อมีสิทธิ์แก้)' },
  { code: 'EXTRACT_FAILED', th: 'Extract ไม่สำเร็จ', body: 'หลังบ้านตอบ FAILED หรือ ERROR มีแถบแจ้ง "Extract ไม่สำเร็จ: …" ปุ่มเป็น "Extract อีกครั้ง" (บอกจำนวนไฟล์ที่ต้องอ่านซ้ำ) ชี้ดูรายละเอียดข้อผิดพลาดได้' },
  { code: 'PENDING_REVIEW', th: '(แสดงเหมือน EXTRACTED)', body: 'หน้าเว็บปฏิบัติกับสถานะนี้เหมือน EXTRACTED ในส่วนปุ่มที่หัวคอลัมน์และการแก้ข้อมูล' },
  { code: 'PROCESSING', th: 'ป้ายเทียบ: กำลังเทียบ', body: 'ป้ายบนหัวคอลัมน์ขณะไฟล์ยังเป็น EXTRACTING ยังเทียบกับเอกสารหลักไม่ได้' },
  { code: 'MATCHED', th: 'ป้ายเทียบ: ตรงกัน', body: 'ทุกฟิลด์ของเอกสารนี้ตรงกับเอกสารหลักแล้ว (ฟิลด์ที่ผู้ใช้ยืนยันนับว่าตรง)' },
  { code: 'UNMATCHED', th: 'ป้ายเทียบ: ไม่ตรง', body: 'ยังมีฟิลด์ที่ไม่ตรงกับเอกสารหลักและยังไม่ยืนยัน ชี้ป้ายเพื่อดูจำนวน มีปุ่มยืนยันทั้งเอกสาร (และยกเลิกการยืนยันทั้งเอกสาร)' }
];

// Statuses a single cell can show in the compare table of the live web app (workflow-monitor job
// detail). Taken from the app's own front-end code: result statuses MATCH / MISMATCH / PENDING_REVIEW /
// NOT_COMPARED, the cp-cell--* classes and their colours, and the labels and tooltips in the cell template.
const CELL_STATUS_GROUPS: { title: string; hint: string; rows: { code: string; th: string; look: string; body: string }[] }[] = [
  {
    title: 'ผลการเปรียบเทียบ',
    hint: 'สถานะที่ระบบคำนวณให้ต่อเซลล์ (คอลัมน์ที่ไม่ใช่เอกสารหลัก) กำหนดสีพื้นและไอคอนของเซลล์',
    rows: [
      { code: 'MATCH', th: 'ตรงกัน', look: 'พื้นเขียวอ่อน ไอคอนถูกสีเขียว', body: 'ค่าตรงตามกฎของฟิลด์นั้น' },
      { code: 'MISMATCH', th: 'ไม่ตรงกัน', look: 'พื้นชมพูอ่อน ไอคอนกากบาท ตัวอักษรที่ต่างไฮไลต์ชมพู ("ทำไม?" เห็นเฉพาะบางคน)', body: 'ค่าไม่ตรงกับเอกสารหลัก ตัวอักษรที่ต่างถูกไฮไลต์ มีปุ่ม "ยืนยันใช้ค่านี้" ดับเบิลคลิกเพื่อแก้ค่าได้ (เมื่อมีสิทธิ์แก้และงานยังไม่เสร็จ) และลิงก์ "ทำไม?" ให้ดูสาเหตุที่ OCR อ่านผิด ลิงก์นี้เห็นเฉพาะรายคนที่ถูกกำหนดไว้ (allowlist เช่น QA ไว้ debug งาน) ไม่ได้กำหนดตาม role' },
      { code: 'PENDING_REVIEW', th: 'รอตรวจสอบ', look: 'พื้นเหลืองอ่อน ไอคอนเครื่องหมายคำถามสีส้ม', body: 'ระบบยังไม่ฟันธง และ MISMATCH ที่กำลังให้ AI ตรวจซ้ำก็นับเป็นรอตรวจสอบ ในหัวรายการแสดงเป็น "N รอตรวจสอบ"' },
      { code: 'NOT_COMPARED', th: 'แสดงคู่กัน (ไม่ตัดสิน)', look: 'พื้นเทาจาง ไม่มีไอคอน ไม่ไฮไลต์', body: 'ฟิลด์ที่ตั้งกฎให้แสดงค่าเทียบกันเฉย ๆ ไม่ตัดสินว่าตรงหรือไม่ จึงไม่นับในจำนวนที่เทียบ' },
      { code: 'processing', th: 'กำลังตรวจสอบ', look: 'พื้นเทา สปินเนอร์', body: 'หลังผู้ใช้แก้ค่า ระบบเทียบเซลล์นั้นใหม่ ระหว่างนั้นยังไม่มีปุ่มให้กด' },
      { code: 'reading', th: 'กำลังอ่านข้อมูล', look: 'พื้นเทา สปินเนอร์ ทั้งคอลัมน์', body: 'คอลัมน์ของเอกสารที่ OCR ยังอ่านไม่เสร็จ แถบด้านบนแจ้ง "กำลังอ่านเอกสารอีก N ฉบับ" และผลจะอัปเดตเองเมื่อครบ' },
      { code: 'empty', th: '—', look: 'พื้นเทาจาง ขีดกลาง', body: 'ไม่มีค่าและไม่มีสถานะ เช่นเอกสารไม่มีฟิลด์นั้น ถ้าทั้งเอกสารไม่มีค่าให้เทียบ แถบเหลืองแจ้ง "<เอกสาร> ยังไม่ถูกตรวจ — ไม่พบค่าให้เทียบ"' },
    ],
  },
  {
    title: 'บทบาทของเซลล์ในแถว',
    hint: 'ขึ้นกับว่าคอลัมน์เป็นเอกสารหลักของกฎ หรือแถวนั้นเป็นแถวสรุป',
    rows: [
      { code: 'base', th: 'Main (เอกสารหลัก)', look: 'พื้นฟ้าอ่อน ป้าย Main', body: 'คอลัมน์ที่เป็นค่าอ้างอิงของกฎนั้น เอกสารอื่นเทียบกับค่านี้ จึงไม่มีสถานะหรือไอคอนผลเปรียบเทียบ' },
      { code: 'unpaired', th: 'ไม่มีในเอกสารหลัก', look: 'พื้นฟ้าอ่อน ป้าย Main ข้อความแทนค่า', body: 'แถวที่มีแต่ในเอกสารอื่นและจับคู่กับเอกสารหลักไม่ได้ ช่อง Main แสดงข้อความนี้ และแถบเตือนบอกจำนวน "N รายการที่จับคู่กับเอกสารหลักไม่ได้"' },
      { code: 'summary', th: 'สรุปยอดรวม', look: 'พื้นม่วงอ่อน ป้ายสรุปยอดรวม', body: 'เซลล์ของกฎในส่วน Summary เป็นค่าที่คำนวณรวมของเอกสาร' },
    ],
  },
  {
    title: 'เกิดจากกฎเปรียบเทียบและการรวมแถว',
    hint: 'ตั้งที่ Compare rules และเครื่องมือ "รวมแถวรายการ" ในหน้าเปรียบเทียบ แล้วเห็นผลเป็นป้ายหรือข้อความเสริมในเซลล์',
    rows: [
      { code: 'mergeTip', th: 'ค่าที่ได้จากการรวมค่า', look: 'ไอคอน i สีฟ้าข้างค่า', body: 'ค่านี้เกิดจากการรวมแถวที่ key เหมือนกันแล้วบวกฟิลด์ตัวเลข (รวมอัตโนมัติ หรือผู้ใช้ปรับการรวมเอง) เอาเมาส์ชี้เพื่อดูว่ารวมจากกี่แถวและสูตร เช่น 10 + 20 = 30' },
      { code: 'VALUE_GROUPS', th: 'เทียบตามกลุ่มค่า', look: 'ป้ายเม็ดยาสีเทา', body: 'ฟิลด์ที่ใช้กฎเทียบตามกลุ่มค่า ชี้ป้ายเพื่อดูเงื่อนไขและค่าของเอกสารหลักที่ใช้เลือกกลุ่ม' },
      { code: 'hsCodeHint', th: 'รหัส HS อีกชุด', look: 'ตัวอักษรเล็กสีเทา เช่น 8517.69 (HS 2012)', body: 'รหัส HS อีกชุดที่ระบุไว้ในไฟล์ใต้หัวคอลัมน์อื่น แสดงให้ดูอย่างเดียว ไม่ใช้เทียบ' },
      { code: 'spread', th: 'หลายรายการเข้าได้เท่ากัน / ยอดรวมกลุ่มไม่ตรง', look: 'ข้อความเล็กสีเทาใต้ค่า', body: 'กรณีหนึ่งรายการของเอกสารหลักตรงกับหลายรายการ ระบบบอกว่ามีผู้เข้าชิงกี่รายการ และเตือนเมื่อยอดรวมของกลุ่มไม่ตรงกับเอกสารหลัก' },
      { code: 'message', th: 'ข้อความจากกฎ', look: 'ข้อความสีเทาใต้ค่า', body: 'คำอธิบายผลที่กฎส่งมา แสดงใต้ค่า และซ่อนเมื่อเซลล์ถูกยืนยันแล้ว' },
    ],
  },
  {
    title: 'เกิดจากเครื่องมือในหน้าเปรียบเทียบ',
    hint: 'ผู้ใช้ทำเองระหว่างตรวจผล',
    rows: [
      { code: 'confirmed', th: 'ผ่านการตรวจสอบแล้ว', look: 'พื้นเขียวอ่อน ป้ายสีเขียว ปุ่ม "ยกเลิก"', body: 'กด "ยืนยันใช้ค่านี้" ในเซลล์ MISMATCH ระบบนับเป็นตรง กด "ยกเลิก" เพื่อย้อนได้ ยืนยันได้ทั้งเอกสาร ทั้งคอลัมน์ หรือเฉพาะบางฟิลด์ (และยกเลิกทั้งเอกสารได้) ปิดเมื่องานเสร็จสิ้น' },
      { code: 'stale', th: 'การยืนยันก่อนหน้า… ไม่ตรงกับผลเทียบนี้แล้ว', look: 'ข้อความสีส้มพร้อมไอคอนเตือน เซลล์กลับเป็น MISMATCH', body: 'เคยยืนยันไว้ แต่ค่าหรือผลเทียบเปลี่ยนไปภายหลัง (เช่นแก้ข้อมูลหรืออ่านไฟล์ใหม่) การยืนยันเดิมจึงไม่มีผล แสดงผู้ยืนยันและเวลา และต้องยืนยันใหม่' },
      { code: 'editing', th: 'แก้ค่า OCR', look: 'ช่องพิมพ์กรอบสีน้ำเงินในเซลล์', body: 'ดับเบิลคลิกเซลล์ที่แก้ได้ พิมพ์ค่าใหม่ กด Enter แล้วยืนยันในหน้าต่างที่แสดงค่าเดิมกับค่าใหม่ กด Esc หรือคลิกที่อื่นเพื่อยกเลิก หลังบันทึกเซลล์เป็น "กำลังตรวจสอบ" แล้วเทียบใหม่' },
      { code: 'bug', th: 'แจ้งปัญหาฟิลด์นี้ (Bug report)', look: 'ไอคอนแมลง ถ้ามีรายงานเป็นสีแดงพร้อมตัวเลขจำนวน', body: 'กดไอคอนเพื่อเปิดรายการแจ้งปัญหาของเซลล์ เพิ่มรายงานใหม่ พร้อมระบุ "ค่าที่ควรจะเป็น" ได้ แก้ไขและลบได้ และดูรวมของทั้งงานได้ที่รายการแจ้งปัญหา' },
    ],
  },
];

// Mini copies of the compare-table cell, drawn with the colours the live app uses (see the notes above),
// so the examples stay recognisable. Each entry is the cell's background and its content.
const MUTED = '#8c8c8c';
const VALUE_STYLE: React.CSSProperties = { fontSize: 14, fontWeight: 500, color: '#262626', wordBreak: 'break-word', textAlign: 'center' };
const Val: React.FC<{ children: React.ReactNode; icon?: 'ok' | 'bad' | 'help' }> = ({ children, icon }) => (
  <div className="flex items-center justify-center gap-[5px] w-full">
    <span style={VALUE_STYLE}>{children}</span>
    {icon === 'ok' && <Check size={14} color="#52c41a" strokeWidth={3} />}
    {icon === 'bad' && <X size={14} color="#ff4d4f" strokeWidth={3} />}
    {icon === 'help' && <HelpCircle size={14} color="#faad14" strokeWidth={2.5} />}
  </div>
);
const Diff: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span style={{ backgroundColor: '#fecdd3', color: '#9f1239', borderRadius: 2 }}>{children}</span>
);
const Tag: React.FC<{ bg: string; color: string; border?: string; children: React.ReactNode; pill?: boolean }> = ({ bg, color, border, children, pill }) => (
  <span style={{ backgroundColor: bg, color, border: border ? `1px solid ${border}` : undefined, borderRadius: pill ? 999 : 4, padding: pill ? '2px 10px' : '2px 8px', fontSize: pill ? 12 : 10, fontWeight: 700, lineHeight: 1.4, whiteSpace: 'nowrap' }}>{children}</span>
);
const ForceButton: React.FC = () => (
  <span style={{ padding: '3px 12px', fontSize: 12, fontWeight: 600, color: '#389e0d', background: '#f6ffed', border: '1px solid #b7eb8f', borderRadius: 14 }}>ยืนยันใช้ค่านี้</span>
);
const Small: React.FC<{ children: React.ReactNode; size?: number; mono?: boolean; color?: string }> = ({ children, size = 12, mono, color = MUTED }) => (
  <span style={{ fontSize: size, color, textAlign: 'center', lineHeight: 1.3, fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : undefined, fontWeight: mono ? 600 : 400 }}>{children}</span>
);
const Spinner: React.FC = () => (
  <span style={{ fontSize: 11, fontWeight: 600, color: MUTED }} className="inline-flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" />{' '}</span>
);

const CELL_PREVIEWS: Record<string, { bg: string; bug?: number; node: React.ReactNode }> = {
  MATCH: { bg: '#f6ffed', node: <Val icon="ok">INV-2026-001</Val> },
  MISMATCH: { bg: '#fff2f0', node: <><Val icon="bad">INV-2026-<Diff>0</Diff>01</Val><ForceButton /><span style={{ fontSize: 12, color: '#0644e0' }}>ทำไม?</span></> },
  PENDING_REVIEW: { bg: '#fffbe6', node: <Val icon="help">INV-2026-001</Val> },
  NOT_COMPARED: { bg: '#f1f5f999', node: <Val>INV-2026-001</Val> },
  processing: { bg: '#fafafa', node: <span style={{ ...VALUE_STYLE, color: MUTED }} className="inline-flex items-center gap-1.5"><Loader2 size={13} className="animate-spin" /><span style={{ fontSize: 11, fontWeight: 600 }}>กำลังตรวจสอบ</span></span> },
  reading: { bg: '#fafafa', node: <span style={{ ...VALUE_STYLE, color: MUTED }} className="inline-flex items-center gap-1.5"><Loader2 size={13} className="animate-spin" /><span style={{ fontSize: 11, fontWeight: 600 }}>กำลังอ่านข้อมูล</span></span> },
  empty: { bg: '#f1f5f999', node: <Val>—</Val> },
  base: { bg: '#eff6ff', node: <div className="flex items-center justify-center gap-[5px]"><span style={VALUE_STYLE}>INV-2026-001</span><Tag bg="#dbeafe" color="#1677ff" border="#bfdbfe">Main</Tag></div> },
  unpaired: { bg: '#eff6ff', node: <div className="flex items-center justify-center gap-[5px]"><span style={VALUE_STYLE}>ไม่มีในเอกสารหลัก</span><Tag bg="#dbeafe" color="#1677ff" border="#bfdbfe">Main</Tag></div> },
  summary: { bg: '#f9f0ff', node: <div className="flex items-center justify-center gap-[5px]"><span style={VALUE_STYLE}>1,200</span><Tag bg="#f9f0ff" color="#722ed1">สรุปยอดรวม</Tag></div> },
  mergeTip: { bg: '#f6ffed', node: <div className="flex items-center justify-center"><Val icon="ok">30</Val><Info size={14} color="#1f5df9" style={{ marginLeft: 6 }} /></div> },
  VALUE_GROUPS: { bg: '#f6ffed', node: <><Val icon="ok">CIF</Val><Tag bg="#f1f5f9" color="#6b707b" border="#e2e8f0" pill>เทียบตามกลุ่มค่า</Tag></> },
  hsCodeHint: { bg: '#f6ffed', node: <><Val icon="ok">8517.62</Val><Small size={10} mono color="#a6a6a6">8517.69 (HS 2012)</Small></> },
  spread: { bg: '#fff2f0', node: <><Val icon="bad">120</Val><Small size={11}>หลายรายการใน Packing List เข้าได้เท่ากัน: ITEM A (120), ITEM B (120)</Small></> },
  message: { bg: '#fff2f0', node: <><Val icon="bad">TH BKK</Val><Small>ไม่ตรงกับค่าในเอกสารหลัก</Small></> },
  confirmed: { bg: '#f6ffed', node: <><Val icon="ok">INV-2026-0</Val><div className="flex items-center gap-2"><span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700, color: '#389e0d', background: '#f6ffed', border: '1px solid #b7eb8f', padding: '2px 9px', borderRadius: 12 }}><Check size={12} strokeWidth={3} />ผ่านการตรวจสอบแล้ว</span><span className="inline-flex items-center gap-0.5" style={{ fontSize: 12, color: MUTED }}><Undo2 size={11} />ยกเลิก</span></div></> },
  stale: { bg: '#fff2f0', node: <><Val icon="bad">INV-2026-0</Val><span className="inline-flex items-start gap-1 text-left" style={{ fontSize: 12, color: '#ad6800' }}><AlertTriangle size={12} className="shrink-0 mt-0.5" />การยืนยันก่อนหน้า โดย Nui P. เมื่อ 1 ธ.ค. 2026 10:30 ไม่ตรงกับผลเทียบนี้แล้ว</span><ForceButton /></> },
  editing: { bg: '#fff2f0', node: <div style={{ width: '100%', boxSizing: 'border-box', padding: '3px 6px', textAlign: 'center', border: '1px solid #1677ff', borderRadius: 4, background: '#fff', fontSize: 14 }}>INV-2026-001</div> },
  bug: { bg: '#fff2f0', bug: 2, node: <Val icon="bad">INV-2026-0</Val> },
};

const CellPreview: React.FC<{ code: string }> = ({ code }) => {
  const c = CELL_PREVIEWS[code];
  if (!c) return null;
  return (
    <div className="relative w-[240px] rounded-md border border-slate-200" style={{ background: c.bg }} aria-hidden="true">
      <div className="px-3 py-3 flex flex-col items-center gap-1.5">{c.node}</div>
      {c.bug !== undefined && (
        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-[4px] flex items-center justify-center border" style={{ color: '#e5484d', background: '#fff5f5', borderColor: '#f5a5a8' }}>
          <Bug size={11} strokeWidth={2.5} />
          <span className="absolute -top-2 -right-2 min-w-[14px] h-[14px] px-[3px] rounded-full text-white text-[8px] font-black leading-none flex items-center justify-center" style={{ background: '#e5484d' }}>{c.bug}</span>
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
              <th className="px-4 py-2 w-[276px]">ตัวอย่าง</th>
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
                  <div className="text-[11px] text-slate-400 font-medium mt-1.5 leading-snug w-[240px]">{r.look}</div>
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
  { code: 'EXACT', th: 'Exact Match', body: 'ตรงกันทุกตัวอักษร ตัดช่องว่างหัวท้ายก่อนเทียบ ลิ้นชักตั้งค่ามี 2 ช่องติ๊ก ปิดเป็นค่าเริ่มต้นทั้งคู่ คือ "พิจารณาตัวพิมพ์เล็ก-ใหญ่" (ถ้าเปิด ABC ไม่เท่ากับ abc ทันที ไม่มี tolerance) และ "ไม่สนใจเครื่องหมายและช่องว่าง" (ถ้าเปิด 6116.93 เท่ากับ 611693 เหมาะกับรหัสอย่าง HS Code ที่เขียนต่างรูปแบบ)' },
  { code: 'BILINGUAL_AI', th: 'Bilingual AI', body: 'AI เทียบข้อความไทย-อังกฤษที่ความหมายเดียวกัน ตั้งค่า threshold ความมั่นใจ (ค่าเริ่มต้น 80 ปุ่มลัด 50 / 70 / 80 / 90 / 100) ความมั่นใจ ≥ threshold เป็นตรง ต่ำกว่าเป็น "รอตรวจสอบ"' },
  { code: 'NUMBER_TEXT', th: 'ตัวเลข / คำอ่าน', body: 'แปลงค่าทั้งสองฝั่งเป็นตัวเลขก่อนเทียบ รองรับ comma เช่น 12,500 ตั้งความคลาดเคลื่อนที่ยอมรับได้ (ค่าเริ่มต้น 0) มีช่องติ๊ก "รองรับตัวเลขไทย (๑, ๒, ๓…)" และ "ข้ามเครื่องหมาย/สกุลเงิน (USD, THB, ฿, $)" ซึ่งเปิดเป็นค่าเริ่มต้นทั้งคู่ แปลงไม่ได้เป็น "รอตรวจสอบ"' },
  { code: 'EXISTENCE', th: 'ความมีอยู่ (Existence)', body: 'ไม่เทียบค่า ดูแค่มีหรือไม่ มีค่า (ไม่ว่าง ไม่ null) เป็นตรง ไม่มีค่า (ว่าง / null) เป็นไม่ตรง ไม่มีตัวเลือกเพิ่ม' },
  { code: 'MASTER_LOOKUP', th: 'Master Lookup', body: 'เลือกตาราง Master Data (บังคับ รายการตารางโหลดสูงสุด 200 ตาราง) แล้วค้นค่าในตารางนั้น พบ 1 ค่าเป็นตรงอัตโนมัติและแสดงชื่อเต็ม พบหลายค่าหรือไม่พบเป็น "รอตรวจสอบ" ตารางที่เลือกแสดงเป็นป้าย "ชื่อ (รหัส)" ใต้วิธีเทียบในตารางกฎ' },
  { code: 'CONDITIONAL', th: 'เปรียบเทียบตามเงื่อนไข', body: 'ตั้งฟิลด์เงื่อนไข (เลือกจากฟิลด์ของ Label Schema ทุกประเภทเอกสาร ล้างได้) และค่าเงื่อนไข 1 ค่า ถ้าฟิลด์เงื่อนไขมีค่าเท่ากับค่านั้น ข้ามฟิลด์ปกติ แล้วใช้ฟิลด์พิเศษเทียบแทน โดยเลือกประเภทเอกสาร Label Schema และฟิลด์ที่จะใช้ ถ้าไม่ตรงเงื่อนไขใช้ฟิลด์ปกติ ทั้งสองกรณีเทียบแบบ Exact Match (ช่องวิธีเทียบถูกล็อกอัตโนมัติ) ตารางกฎแสดงสรุปเป็น If / = / Use' },
  { code: 'VALUE_GROUPS', th: 'เทียบตามกลุ่มค่า', body: 'กำหนดกรณีของค่า ใช้กรณีแรกที่ตรง แต่ละกรณีบอกว่า "ถ้า <ฟิลด์เงื่อนไข> เป็น (ใส่ได้หลายค่า) ให้ <เอกสารหลัก> ต้องมีคำใดคำหนึ่ง (ใส่ได้หลายค่า)" ฟิลด์เงื่อนไขเลือกจากเอกสารและฟิลด์ที่ต้องการ (ฟิลด์ตารางขึ้นเป็น ชื่อตาราง.ชื่อคอลัมน์) ถ้าไม่เลือกเอกสาร ใช้ค่าของคอลัมน์นี้เอง (ถ้าเลือกเอกสารแล้วต้องเลือกฟิลด์ด้วย) มีช่องติ๊ก "จับคู่แบบมีคำนี้อยู่ในข้อความ" สำหรับเอกสารที่พิมพ์ติดกัน เช่น FOBSHA ถือว่ามี FOB (ค่ายาวไม่เกิน 30 ตัวอักษร ค่ายาวกว่านั้นตรวจเป็นคำเต็ม) ถ้าไม่ติ๊กตรวจเป็นคำเต็ม และไม่สนตัวพิมพ์เล็ก-ใหญ่ ต้องมีอย่างน้อย 1 กรณี และทุกกรณีต้องใส่ทั้งค่าเงื่อนไขและค่าที่ต้องมีอย่างน้อย 1 ค่า ถ้าค่าเงื่อนไขไม่ตรงกรณีไหนเลย ถือว่าไม่ตรง' },
  { code: 'DATE_FORMAT', th: 'ปรับรูปแบบวันที่', body: 'ปรับวันที่ทั้งสองฝั่งเป็น YYYY-MM-DD ก่อนเทียบ รองรับ DD/MM/YYYY, DD-MM-YYYY, DD/MMM/YYYY และ MMM DD YYYY เลือกการแปลงปีได้ 3 แบบ ไม่แปลง (ค่าเริ่มต้น) / พ.ศ. → ค.ศ. / ค.ศ. → พ.ศ. แปลงไม่ได้เป็น "รอตรวจสอบ"' },
  { code: 'HS_CODE', th: 'เทียบรหัส HS (HS CODE)', body: 'เทียบเฉพาะหลักแรกของพิกัด HS ทั้งสองฝั่ง เลือก 6 หลัก (ระดับประเภทย่อย ค่าเริ่มต้น) หรือ 8 หลัก (พิกัดศุลกากรไทย) อ่านข้ามจุด ช่องว่าง และเลข 0 นำหน้าที่ระบบศุลกากรเติมมา เช่น "000062034300" = "6203.43" = "620343" ตัวเลือกนี้ขึ้นเฉพาะบัญชีที่เปิดฟีเจอร์เทียบรหัส HS' },
  { code: 'QUANTITY_ROLLUP', th: 'รวมยอดตามรายการ', body: 'รวมจำนวนของสินค้าเดียวกันในเอกสารทั้งสองใบแล้วเทียบผลรวมต่อผลรวม เช่น Invoice เขียน 35 PC บรรทัดเดียว ส่วน Packing List กระจายเป็น 20 + 9 + 6 ST ตั้งได้ 4 ข้อ: (1) จับกลุ่มด้วยฟิลด์ใด ทั้งฝั่งเอกสารหลักและฝั่งที่เทียบ เลือกให้ตรงลำดับกัน เช่น รหัสสินค้าแล้วตามด้วยชื่อ หรือปล่อยให้ระบบเดา (2) ถ้ารหัสสองใบเขียนไม่เหมือนกัน เลือกต้องตรงกันพอดี หรือขึ้นต้นเหมือนกันก็ถือว่าใช่ (3) หน่วย: หน่วยฐาน (ค่าเริ่มต้น PC) หน่วยที่เรียกต่างกันแต่เป็นของเดียวกัน (ค่าเริ่มต้น ST→PC, PCS→PC, KAR→CAR) และตารางแปลงหน่วย (ค่าเริ่มต้น DZ = 12) หน่วยที่ไม่ได้ระบุไว้ไม่ถูกเดาเป็น 1 (4) ยอมรับต่างได้ไม่เกิน (ค่าเริ่มต้น 0) และตั้งเพิ่มได้ในส่วน "ตั้งค่าเพิ่มเติม" เช่น คอลัมน์หน่วยของแต่ละฝั่ง เลขที่ invoice ของแถว คอลัมน์ที่พิมพ์ค่าแปลงหน่วย และเลขบรรทัด' },
  { code: 'ITEM_MATCH', th: 'จับคู่รายการตามชื่อ (ITEM MATCH)', body: 'ใช้กับฟิลด์ที่เป็นรายการแถว เมื่อเอกสารอ้างอิงมีรายละเอียดต่อท้ายชื่อ (สี ไซส์ รุ่น งวด) ระบบจับคู่แถวให้ ตารางเทียบมีแถวเท่ากับรายการในเอกสารอ้างอิง ตั้งได้ 3 ข้อ: (1) แถวในตารางเทียบยึดจากเอกสารหลักและฟิลด์ของกฎนี้ (เปลี่ยนที่แถวของกฎ) (2) จับคู่ชื่อรายการอย่างไร เลือกได้ 3 แบบ มีคำในชื่อครบไม่สนลำดับ (แนะนำ ค่าเริ่มต้น เช่น "Item A Black" จับคู่กับ "Item A White / Black" ได้) / ชื่อรายการอ้างอิงขึ้นต้นด้วยชื่อในเอกสารนี้ (เข้มกว่า) / ชื่อเหมือนกันทุกตัวอักษร ทุกแบบไม่สนตัวพิมพ์เล็ก-ใหญ่และช่องว่างซ้ำ (3) ถ้าหาแถวที่จับคู่ไม่เจอ เลือก "ให้ผู้ตรวจสอบเช็กเอง" (ค่าเริ่มต้น) หรือ "ข้ามรายการนั้น" (เว้นว่างไว้ ไม่นับเป็นไม่ตรงกัน) นอกจากนี้ตรวจจำนวนรวมได้ (ไม่บังคับ) โดยเลือกฟิลด์จำนวนทั้งสองฝั่ง ถ้าจำนวนรวมของกลุ่มไม่เท่ากัน ทุกรายการในกลุ่มนั้นขึ้นเป็นไม่ตรง ต้องเลือกทั้งสองช่องระบบจึงจะตรวจ' },
  { code: 'NO_COMPARE', th: 'ไม่เปรียบเทียบ (แสดงคู่กัน)', body: 'แสดงค่าของสองฝั่งคู่กันโดยไม่ตัดสิน เซลล์ขึ้นเป็น "แสดงคู่กัน (ไม่ตัดสิน)"' }
];

// Options at the rule-set level (not per field), from the live app's rule-set editor.
const RULE_SET_OPTIONS = [
  { code: 'combineFromPrevFlow', th: 'รวมข้อมูลจากโฟลว์ก่อนหน้า', body: 'เลือกเอกสารจากโฟลว์ก่อนหน้ามารวมเป็นเอกสารเดียวกับเอกสารหลัก เอกสารที่เลือกไม่ถูกนำมาเปรียบเทียบ แต่ถูกอ่านเป็นข้อมูลของเอกสารหลัก ต้องเลือกอย่างน้อย 1 รายการ (เอกสารหลักอย่างเดียวไม่นับเป็นการรวม)' },
  { code: 'AUTO / ALIGNED', th: 'วิธีจับคู่แถวของฟิลด์แบบตาราง', body: 'อัตโนมัติ หาคีย์เองจากค่าในตาราง ไม่ต้องตั้ง key แถวที่ยืนยันไม่ได้ถูกรายงานว่าจับคู่ไม่ได้ ไม่เดา ส่วน ALIGNED จับคู่ด้วย key แต่เรียงตามลำดับแถว key ซ้ำจับคู่แยกกัน แถวที่ไม่มีคู่ถูกรายงานแทนที่จะเลื่อนแถวถัดไป' },
  { code: 'rowLevel', th: 'ระดับแถวที่เทียบ', body: 'ใช้เมื่อ Invoice พิมพ์แถวหลัก (รหัสสินค้า) ปนแถวย่อย (ไซส์) เลือกอัตโนมัติ (แนะนำ) เฉพาะแถวหลัก หรือเฉพาะแถวย่อย อัตโนมัติคือเทียบทุกระดับที่ทั้งสองเอกสารมี แต่ละระดับเทียบกับระดับเดียวกันเท่านั้น' },
  { code: 'dataset', th: 'ชื่อกลาง (Dataset)', body: 'ใช้ชื่อกลางเดียวกันทุก Doc Type ในชุดกฎ ใช้ได้กับทุก Layout ระบบหาที่หัวเอกสารก่อน ถ้าไม่เจอจะแยกจากแถวในตารางให้เอง' }
];

const RULES = [
  'ปุ่ม "เสร็จสิ้น" ใช้ได้เมื่อ (1) อัปโหลดอย่างน้อย 1 ไฟล์ (2) ไม่มีคอลัมน์ที่กำลัง EXTRACTING (3) ผลเปรียบเทียบรันเสร็จแล้ว และ (4) ไม่มีฟิลด์ที่ไม่ตรงและยังไม่ได้ยืนยันหรือแก้ไข ถ้าไม่ครบ หน้าเว็บบอกเหตุผลที่ปุ่มปิดอยู่ และงานที่จบแล้วกดซ้ำไม่ได้',
  'กด "เสร็จสิ้น" แล้วยืนยัน ระบบส่งงาน แล้วเปิดงานถัดไปในสายงานให้เลย ถ้าไม่มีงานถัดไป หรือเปิดงานนั้นแก้ไขไม่ได้ จะพาไปหน้ากลุ่มงาน (job group) หรือรายการงานแทน',
  'หลัง Extract เสร็จ ระบบรันเปรียบเทียบใหม่ให้เอง (rerun) การเปรียบเทียบอ่านชุดกฎ (Comparison rule set) ที่ผูกกับงาน ถ้างานไม่มีชุดกฎ จะแจ้งว่าไม่มีชุดกฎที่กำหนดสำหรับงานนี้',
  'ตีกลับได้เฉพาะงานที่มีงานก่อนหน้า (parent) ใส่เหตุผลในหน้าต่าง "ตีกลับไปยังขั้นตอนก่อนหน้า" งานก่อนหน้าเป็นถูกตีกลับและบล็อกขั้นตอนถัดไปจนกว่าจะแก้และเสร็จสิ้นอีกครั้ง เสร็จแล้วระบบพาไปหน้ากลุ่มงาน',
  'งานที่จบแล้ว (COMPLETED, DONE, APPROVED, CLOSED) แก้ไขไม่ได้ ผู้ที่ไม่มีสิทธิ์แก้เห็นงานแบบดูอย่างเดียว',
  'สถานะงานคำนวณและเปลี่ยนที่หลังบ้าน หน้าเว็บอ่านค่ามาแสดงและเรียงตามแถบ Progress'
];

const USER_STEPS = [
  { n: 1, you: 'เปิดรายการงาน กด "สร้างรายการใหม่ (Shipment)"', sys: 'แสดงการ์ดสรุป (งานทั้งหมด / รอดำเนินการ / กำลังทำ / เสร็จสิ้น / ถูกตีกลับ) ช่องค้นหาเลข Shipment และตาราง Shipment พร้อมความคืบหน้า เช่น เสร็จ 2 จาก 5' },
  { n: 2, you: 'ตั้งชื่อ Shipment ใส่เลขที่ควบคุมของงานแรก แล้วกด "สร้าง SHIPMENT และรายการย่อย"', sys: 'เลือกชุดของทีมให้เอง (ลำดับงานย่อยแก้ไม่ได้) ถ้าทีมไม่มีชุดก็กำหนดลำดับเองได้ ตั้งชื่อซ้ำไม่ได้ สร้างเสร็จจะมีเฉพาะงานแรก และเปิดหน้างานนั้นให้ทันที' },
  { n: 3, you: 'กด "ดูงานย่อย" เพื่อดูทั้ง Shipment (กดตอนไหนก็ได้)', sys: 'หน้ากลุ่มงานแสดงงานที่สร้างแล้ว และงานถัดไปที่ยังไม่ถูกสร้าง ซึ่งขึ้นว่า "ยังไม่ได้สร้าง" และ "ยังเริ่มไม่ได้"' },
  { n: 4, you: 'อยู่ที่หน้างาน ตารางผลเปรียบเทียบยังว่างอยู่', sys: 'แสดงแถบความคืบหน้า และคอลัมน์เอกสารที่งานนี้ต้องใช้ พร้อมปุ่ม "อัปโหลดไฟล์" ที่หัวคอลัมน์' },
  { n: 5, you: 'อัปโหลดไฟล์ในหน้าต่าง "อัปโหลดไฟล์" แล้วกด "ยืนยันการอัปโหลด"', sys: 'รับไฟล์ PDF รูปภาพ XML และ Excel เลือก Template และหน้าที่จะอ่านได้ ถ้ามีไฟล์เดิมอยู่แล้วเลือก "ทับชุดเดิม" หรือ "รวมกับชุดเดิม" ได้ ถ้าติ๊ก "เริ่มอ่านทันที" ไว้ ระบบจะเริ่มอ่านไฟล์เอง ถ้าไม่ติ๊ก เอกสารจะขึ้น "อัปโหลดแล้ว" และต้องกด "Extract Document" เอง' },
  { n: 6, you: 'รอสักครู่', sys: 'คอลัมน์ขึ้น "กำลังอ่านไฟล์" แล้วเป็น "สกัดข้อมูลแล้ว" เมื่ออ่านสำเร็จ ทุกครั้งที่อ่านเสร็จ ระบบจะเทียบใหม่ให้เอง ถ้าอ่านไม่สำเร็จจะขึ้น "Extract ไม่สำเร็จ" และกด "Extract อีกครั้ง" ได้' },
  { n: 7, you: 'ถ้ามีฟิลด์ไม่ตรง ตรวจและจัดการทีละฟิลด์', sys: 'งานขึ้น "รอตรวจสอบ" ช่องที่ไม่ตรงเป็นสีชมพู กด "ยืนยันใช้ค่านี้" แก้ค่าที่ระบบอ่านมา หรือแจ้งปัญหาได้ หรืออัปโหลดไฟล์ที่ถูกต้องมาแทน (ระบบจะอ่านใหม่)' },
  { n: 8, you: 'เมื่อไม่เหลือฟิลด์ที่ไม่ตรง กด "เสร็จสิ้น"', sys: 'ปุ่มใช้ได้เมื่อมีไฟล์อย่างน้อย 1 ไฟล์ อ่านไฟล์เสร็จ เทียบเสร็จ และไม่มีฟิลด์ที่ไม่ตรงค้างอยู่ (ยืนยันหรือแก้แล้วทั้งหมด) ถ้ายังไม่ครบ หน้าเว็บจะบอกว่าติดอะไร' },
  { n: 9, you: 'กดยืนยันในหน้าต่าง "ยืนยันการเสร็จสิ้นงาน"', sys: 'ระบบส่งงาน แจ้ง "เสร็จสิ้นงานแล้ว" แล้วเปิดงานถัดไปในสายงานให้ ถ้าไม่มีงานถัดไป หรือเปิดไม่ได้ จะพาไปหน้ากลุ่มงานหรือรายการงานแทน' },
  { n: 10, you: 'ทำงานถัดไปต่อ', sys: 'ระบบสร้างงานถัดไปให้ (ถ้ายังไม่ขึ้น หน้าเว็บจะรอแล้วลองใหม่ได้สูงสุด 3 ครั้ง) แล้วเปิดหน้างานนั้นให้ จากนั้นทำซ้ำตั้งแต่ขั้น 4' },
  { n: 11, you: 'ถ้าพบว่างานก่อนหน้ายังผิด กดปุ่มตีกลับ ใส่เหตุผล แล้วกด "ยืนยันตีกลับ"', sys: 'ปุ่มนี้มีเฉพาะงานที่มีงานก่อนหน้า งานก่อนหน้าจะขึ้น "ถูกตีกลับ" และขั้นถัดไปจะทำต่อไม่ได้จนกว่าจะแก้และกดเสร็จสิ้นอีกครั้ง จากนั้นระบบพาไปหน้ากลุ่มงาน' }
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
      lead="ภาพรวมตั้งแต่สร้าง Shipment จนปิดงาน ใครทำอะไร สถานะของงานและเอกสารเปลี่ยนตอนไหน และกติกาที่ต้องรู้เวลาทดสอบ ข้อมูลตรงกับเว็บจริง ส่วนที่เป็นต้นแบบจะบอกไว้ในหัวข้อนั้น"
      sources={['components/DataComparison.tsx', 'components/CreateJobModal.tsx', 'components/RuleMatrix.tsx', 'types.ts']}
    />

    <section>
      <SectionTitle title="เส้นทางของ Shipment" subtitle="แบ่งเป็น 3 เลน คือผู้ใช้งาน ระบบ (Extract และเปรียบเทียบ) และลำดับงานใน Shipment เส้นประคือเส้นทางที่วนกลับ" />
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
      <SectionTitle title="สถานะของงาน (Job status)" subtitle="เรียงตามแถบความคืบหน้า (Progress) ของหน้างาน ชื่อและความหมายตรงกับคู่มือสถานะ (Status Guide) ของเว็บ สถานะเปลี่ยนโดยหลังบ้าน หน้าเว็บแสดงให้ดูอย่างเดียว" />
      <DiagramFigure svg={jobStatusSvg} className="mb-6">
        ต้นฉบับ <code className="font-mono">docs/diagrams/job-status.html</code>
      </DiagramFigure>
      <GlossaryTable rows={JOB_STATUSES} />
    </section>

    <section>
      <SectionTitle title="สถานะของเอกสาร (Document status)" subtitle="แต่ละคอลัมน์เอกสารในหน้างานมีสถานะของไฟล์ และมีป้ายบอกผลเทียบกับเอกสารหลักแยกกัน" />
      <DiagramFigure svg={docStatusSvg} className="mb-6">
        ต้นฉบับ <code className="font-mono">docs/diagrams/doc-status.html</code>
      </DiagramFigure>
      <GlossaryTable rows={DOC_STATUSES} />
    </section>

    <section>
      <SectionTitle title="สถานะของแต่ละช่องในตารางเปรียบเทียบ (Cell status)" subtitle="ตารางผลเปรียบเทียบแสดงสถานะต่อช่อง (ฟิลด์ × เอกสาร) ตามผลเทียบ ตามกฎที่ตั้งไว้ และตามสิ่งที่ผู้ใช้ทำในหน้านี้ ช่องหนึ่งมีได้หลายป้ายพร้อมกัน ข้อมูล ณ 1 ธ.ค. 2026" />
      <CellStatusTable />
    </section>

    <section>
      <SectionTitle title="วิธีเปรียบเทียบในกฎเปรียบเทียบ (Compare rules)" subtitle="ตั้งต่อฟิลด์ในชุดกฎ ผลของแต่ละวิธีออกมาเป็น ตรง / ไม่ตรง / รอตรวจสอบ / แสดงคู่กัน ตามสถานะด้านบน วิธีที่ใช้ได้ขึ้นกับฟิลด์ เช่น ITEM_MATCH ใช้ได้กับฟิลด์แบบตารางเท่านั้น" />
      <GlossaryTable rows={COMPARE_METHODS} />
      <h3 className="text-sm font-black mt-6 mb-3" style={{ color: NAVY }}>ตัวเลือกระดับชุดกฎ</h3>
      <GlossaryTable rows={RULE_SET_OPTIONS} />
    </section>

    <section>
      <SectionTitle title="กติกาที่ต้องรู้เวลาทดสอบ" />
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
      lead="ขั้นตอนที่ผู้ใช้ทำจริงทีละหน้าจอ ตั้งแต่สร้าง Shipment อัปโหลดไฟล์ ตรวจผลเปรียบเทียบ จนกดเสร็จสิ้นและส่งต่อไปงานถัดไป ภาพหน้าจอมาจากต้นแบบ ส่วนคำอธิบายตามเว็บจริง จึงมีบางจุดที่หน้าตาไม่เหมือนกัน"
      sources={['components/DataComparison.tsx', 'components/CreateJobModal.tsx']}
    />

    <section>
      <SectionTitle title="ภาพรวม 4 ช่วง" subtitle="อ่านจากซ้ายไปขวา ส่วนแถวถัดไปอ่านกลับทิศ ตามเลขกำกับ กดปุ่มมุมขวาบนของภาพเพื่อดูเต็มจอและซูม" />
      <DiagramFigure svg={userFlowSvg} className="mb-6">
        ต้นฉบับ <code className="font-mono">docs/diagrams/user-flow-shipment-export.html</code> · ภาพหน้าจอ <code className="font-mono">public/docs/shots/</code>
      </DiagramFigure>
    </section>

    <section>
      <SectionTitle title="รายละเอียดทีละขั้น" subtitle="เลขตรงกับภาพด้านบน บอกว่าผู้ใช้ทำอะไร และระบบตอบอะไรกลับ" />
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="px-4 py-2.5 w-14">#</th>
              <th className="px-4 py-2.5">ผู้ใช้ทำ</th>
              <th className="px-4 py-2.5">ระบบตอบกลับ</th>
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

// ---- admin flow content (live web app, UAT; read from its front-end bundle) ----------------------------

const ADMIN_ORDER = [
  { n: 1, name: 'Doc Type', url: '/doc-type-settings · แท็บ Doc Type', needs: '—', sets: 'ชื่อประเภทเอกสาร คำอธิบายให้ AI แยกประเภท (Hint) และรูปแบบชื่อไฟล์', usedBy: 'Label Schema, Workflow (โหนด Job / Classify), Rule Set' },
  { n: 2, name: 'Dataset', url: '/doc-type-settings · แท็บ Datasets', needs: '— (ไม่บังคับ แต่ควรทำก่อน Label Schema ถ้าจะใช้ชื่อกลาง)', sets: 'ชื่อกลางของฟิลด์ และชนิดข้อมูล', usedBy: 'Label Schema เลือกชื่อกลางให้ฟิลด์ของตัวเอง, Rule Set ใช้ชื่อกลางเขียนกฎ' },
  { n: 3, name: 'Label Schema', url: '/doc-type-settings · แท็บ Label Schemas', needs: 'Doc Type (และ Dataset ถ้าใช้)', sets: 'ฟิลด์ที่ต้องดึงของแต่ละประเภทเอกสาร วิธีดึงข้อมูล และเอกสารตัวอย่าง', usedBy: 'โหนด Extract ของ Workflow' },
  { n: 4, name: 'Rule Set', url: '/comparison-rules', needs: 'Doc Type อย่างน้อย 2 ประเภท (ต้องมี Master Data ด้วยถ้าใช้ Master Lookup)', sets: 'ฟิลด์ที่ต้องเทียบ และวิธีเทียบของแต่ละฟิลด์', usedBy: 'โหนด Comparison ของ Workflow (จะเลือกหรือไม่ก็ได้)' },
  { n: 5, name: 'Workflow', url: '/workflow-designer', needs: 'Doc Type, Label Schema, Rule Set', sets: 'ลำดับขั้น Job → Extract → Comparison และการส่งงานต่อไปยัง Workflow อื่น', usedBy: 'งาน (Job) ที่ผู้ใช้ทำ และชุด Shipment เริ่มต้น' },
  { n: 6, name: 'ชุด Shipment เริ่มต้น', url: '/shipment-setup', needs: 'Workflow ที่เปิดใช้งานแล้ว', sets: 'ลำดับ Workflow และทีมที่ทำแต่ละขั้น ต่อหนึ่งชุด', usedBy: 'หน้าต่าง "สร้างรายการใหม่ (Shipment)" ของทีมที่เลือก' }
];

const ADMIN_TOPICS: { n: string; title: string; route: string; sets: { h: string; items: string[] }[]; notes: string[] }[] = [
  {
    n: '1', title: 'Doc Type (ประเภทเอกสาร)', route: '/doc-type-settings · แท็บ Doc Type',
    sets: [
      { h: 'หน้ารายการ', items: [
        'ค้นหาตามชื่อ (ระบบค้นหลังหยุดพิมพ์ครู่หนึ่ง และค้นฝั่งเซิร์ฟเวอร์) สลับมุมมองการ์ด (Card View) / รายการ (List View) แบ่งหน้าละ 15 รายการ',
        'มุมมองรายการแสดงคอลัมน์: ชื่อประเภทเอกสาร, คำนำทางเพื่อแยกแยะ (Classifier Hint), รูปแบบชื่อไฟล์ (Filename Patterns), โครงสร้างฟิลด์ข้อมูล (Schema) และปุ่มจัดการ (แก้ไข ลบ) มุมมองการ์ดแสดงข้อมูลชุดเดียวกัน',
        'คอลัมน์โครงสร้างฟิลด์ข้อมูล (Schema) เป็นข้อมูลอ่านอย่างเดียว ดึงจากฟิลด์ใน Label Schema ที่ใช้ประเภทนี้ แสดงชื่อฟิลด์เป็นป้ายสูงสุด 3 ป้าย พร้อมชนิดข้อมูล (ตัวอักษร, ตัวเลข, ทศนิยม, วันที่, Boolean, รายการ) และจำนวนที่เหลือ ถ้ายังไม่มี Label Schema ใช้ประเภทนี้ ก็ยังไม่มีฟิลด์ให้เห็น ต้องไปเพิ่มที่แท็บ Label Schemas',
        'ถ้ายังไม่มี Doc Type เลย ขึ้น "ยังไม่มี Doc Type กรุณาเพิ่มรายการแรก" ค้นแล้วไม่เจอขึ้น "ไม่พบรายการที่ค้นหา"'
      ] },
      { h: 'กด "เพิ่ม Doc Type" แล้วกรอกในลิ้นชัก (แก้ไขใช้ฟอร์มเดียวกัน)', items: [
        'ชื่อ Doc Type (บังคับ ไม่เกิน 200 ตัวอักษร) เช่น Invoice, Bill of Lading ชื่อซ้ำกับของอื่นไม่ได้ (แจ้ง "ชื่อนี้มีอยู่แล้ว" ตอนพิมพ์และตอนเซิร์ฟเวอร์ตอบซ้ำ) ตอนแก้ไขไม่นับชื่อของตัวเองว่าซ้ำ',
        'Hint (คำอธิบาย) (บังคับ ไม่เกิน 500 ตัวอักษร) เขียนอธิบายลักษณะเอกสารให้ AI จำแนกประเภทแม่นขึ้น เช่น เอกสารแสดงราคาสินค้า มักมีคำว่า Invoice No., Unit Price',
        'Filename Patterns (ไม่บังคับ) พิมพ์แล้วกด Enter หรือเครื่องหมายจุลภาค เพิ่มได้หลายรูปแบบ เช่น INV_*, INVOICE_* รายการแสดงเป็น "-" ถ้าไม่ใส่',
        'กดบันทึกโดยยังกรอกไม่ครบ จะขึ้นแถบเตือน "กรุณากรอกข้อมูลในช่องที่จำเป็นให้ครบถ้วน" พร้อมจำนวนช่องที่เหลือ สำเร็จแล้วขึ้น "เพิ่ม Doc Type สำเร็จ" หรือ "อัปเดต Doc Type สำเร็จ"'
      ] },
      { h: 'ลบ Doc Type', items: [
        'ก่อนลบ ระบบตรวจว่า Doc Type นี้ถูกใช้ใน Workflow หรือไม่ (ปุ่มลบหมุนระหว่างตรวจ)',
        'ถ้าไม่ถูกใช้ ขึ้นหน้าต่างยืนยัน "Doc Type นี้ไม่ได้ถูกใช้งานในเวิร์กโฟลว์ใดๆ" ถ้าตรวจไม่สำเร็จก็ขึ้นหน้าต่างยืนยันธรรมดา',
        'ถ้าถูกใช้ ขึ้นแจ้งเตือนพร้อมรายชื่อเวิร์กโฟลว์ทั้งหมดที่ใช้ว่าถ้ายืนยันการลบ จะส่งผลกระทบทันที โดยโหนดที่อ้างอิงถึงประเภทเอกสารนี้จะแสดงสถานะไม่สมบูรณ์ (incomplete) ยังลบได้ถ้ากด "ยืนยันการลบ"',
        'ลบแล้วระบบโหลดรายการ Doc Type และ Label Schema ใหม่'
      ] },
      { h: 'ถูกนำไปใช้ที่ไหน', items: [
        'Label Schema: เลือกประเภทเอกสารที่ Schema ครอบคลุม (หัวข้อ 3)',
        'Workflow: โหนด Job เลือกเป็น Required doc types ส่วนโหนด Classify ใช้ชื่อ คำอธิบาย และรูปแบบชื่อไฟล์ช่วยจำแนก (หัวข้อ 5)',
        'Rule Set: เลือกเป็นคอลัมน์เอกสารที่นำมาเทียบ อย่างน้อย 2 ประเภท (หัวข้อ 4)'
      ] }
    ],
    notes: ['ฟอร์ม Doc Type มีแค่ชื่อ Hint และรูปแบบชื่อไฟล์ ฟิลด์ข้อมูลที่ต้องดึงตั้งที่ Label Schema ไม่ได้ตั้งที่นี่ (เอกสารรุ่นก่อนเขียนผิดว่าตั้งที่นี่)', 'ชื่อและ Hint ต้องเขียนให้แยกแยะระหว่างประเภทได้ชัด เพราะ AI ใช้จำแนกเอกสาร', 'ลบประเภทที่ถูกใช้ใน Workflow ได้ แต่ระบบเตือนรายชื่อ Workflow ก่อน และโหนดที่อ้างถึงจะแสดงสถานะไม่สมบูรณ์ทันที', 'ในรายการ แต่ละประเภทมีป้ายย่อ 3 ตัวอักษรแรกของชื่อ (ตัวพิมพ์ใหญ่ ไม่รวมช่องว่าง) ไว้แยกในมุมมองการ์ด']
  },
  {
    n: '2', title: 'Dataset (ฟิลด์กลาง)', route: '/doc-type-settings · แท็บ Datasets',
    sets: [
      { h: 'เพื่ออะไร', items: [
        'ตั้งชื่อฟิลด์กลาง (ชื่อกลาง) ไว้ครั้งเดียว แล้วให้แต่ละ Label Schema เลือกชื่อกลางให้ฟิลด์ของตัวเอง กฎเปรียบเทียบใน Rule Set จึงเขียนด้วยชื่อกลางได้ ใช้ได้กับทุก Layout โดยไม่ผูกกับ layout ของเอกสารแต่ละแบบ',
        'ใช้ที่ Label Schema (แปลงเข้า Dataset เติมฟิลด์จาก Dataset) และ Rule Set (รายการแนะนำฟิลด์กลุ่ม "ชื่อกลาง (Dataset)" กับ "ค่าต่อ Invoice") ดูหัวข้อ 3 และ 4'
      ] },
      { h: 'หน้ารายการ', items: [
        'ค้นหาตามชื่อ (หน่วงเล็กน้อยหลังหยุดพิมพ์) สลับมุมมองการ์ด (Card View) / รายการ (List View) แบ่งหน้าละ 15 รายการ',
        'การ์ดแสดงป้ายย่อ 3 ตัวอักษรแรกของชื่อ คำอธิบาย และป้ายของตารางหลัก เช่น "lineItems · 5 คอลัมน์" ถ้ายังไม่มี Dataset ขึ้น "ยังไม่มี Dataset" ค้นแล้วไม่เจอขึ้น "ไม่พบรายการที่ค้นหา"'
      ] },
      { h: 'กด "เพิ่ม Dataset" แล้วกรอกในลิ้นชัก (แก้ไขใช้ฟอร์มเดียวกัน)', items: [
        'ชื่อ Dataset (บังคับ ไม่เกิน 200 ตัวอักษร) เช่น Commercial Invoice ชื่อซ้ำไม่ได้ (เทียบแบบไม่สนตัวพิมพ์เล็ก-ใหญ่ ไม่นับช่องว่างหัวท้าย และแจ้งซ้ำเมื่อเซิร์ฟเวอร์ตอบซ้ำ ตอนแก้ไม่นับชื่อของตัวเอง) คำอธิบาย (ไม่เกิน 500 ตัวอักษร)',
        'ฟิลด์กลาง กด "เพิ่มฟิลด์กลาง" แต่ละฟิลด์ใส่ ชื่อฟิลด์กลาง (key บังคับ ไม่เกิน 200 ตัวอักษร เช่น invoiceNo ซ้ำกันไม่ได้) ประเภทฟิลด์ ป้ายชื่อ (ไม่เกิน 200) และคำอธิบาย (ไม่เกิน 500)',
        'ประเภทฟิลด์ที่เลือกได้ มี 6 แบบ คือ ข้อความ (Text), ตัวเลข (Number เก็บจำนวนเต็ม ถ้ามีทศนิยมให้เลือก Float), ทศนิยม (Float), ใช่/ไม่ใช่ (Yes/No), วันที่ (Date ระบบช่วยตรวจและแปลงรูปแบบวันที่ให้) และชุดข้อมูล (Array) มีปุ่มช่วยอธิบายแต่ละแบบในฟอร์ม ประเภทสกุลเงิน เครื่องหมายหีบห่อ กลุ่มคำนวณ ผลรวมเป็นประเภทของฟิลด์ใน Label Schema ไม่ใช่ของ Dataset'
      ] },
      { h: 'ฟิลด์แบบตาราง (Array) และคอลัมน์', items: [
        'ฟิลด์ประเภท Array มีคอลัมน์ย่อย เพิ่มคอลัมน์ได้ (ชื่อคอลัมน์ เช่น qty ซ้ำกันไม่ได้) ฟิลด์ Array ตัวแรกคือตารางหลักของเอกสาร ชื่อของมันคือ key ของตาราง ค่าเริ่มต้น lineItems ตรงกับที่ OCR และไฟล์ Excel ส่งออกมาอยู่แล้ว กฎเดิมที่เขียนไว้จึงยังใช้ได้',
        'ฟิลด์ Array ตัวที่สองเป็นต้นไปเป็นชุดข้อมูลเพิ่มเติม ใช้สำหรับผลรวมของฟิลด์อื่นเท่านั้น ไม่ใช้เปรียบเทียบทีละแถวแบบตารางหลัก',
        'ชื่อที่ซ้ำกันจะมีอันหนึ่งเข้าไม่ถึง ระบบจึงเตือน "ชื่อฟิลด์ซ้ำ" และ "ชื่อคอลัมน์ซ้ำ" และไม่ให้บันทึกจนแก้'
      ] },
      { h: 'ฟิลด์ที่คำนวณจากผลรวมรายการ', items: [
        'ติ๊ก "คำนวณจากผลรวมรายการ" ที่ฟิลด์ แล้วเลือก "ผลรวมของ" คอลัมน์ที่จะบวก (คอลัมน์ของตารางหลักใช้ชื่อคอลัมน์ ส่วนของตารางเพิ่มเติมขึ้นเป็น ชื่อตาราง.ชื่อคอลัมน์)',
        'กรองเฉพาะ (ไม่บังคับ) เลือกคอลัมน์ที่ใช้กรอง วิธีกรอง (เท่ากับ equal / มีข้อความ contains / รูปแบบ regex) และค่าที่ต้องตรง ใช้นับรวมเฉพาะรายการที่ตรงเงื่อนไข',
        'ใน Label Schema ฟิลด์ประเภทผลรวม (Sum) มีตัวเลือกคล้ายกัน แต่เป็นคนละที่กับของ Dataset'
      ] },
      { h: 'บันทึกและลบ', items: [
        'กดบันทึก ถ้าฟอร์มไม่ผ่านขึ้น "กรุณาตรวจสอบข้อมูลที่กรอก" สำเร็จแล้วขึ้น "บันทึกแล้ว" และโหลดรายการใหม่ ถ้าชื่อซ้ำขึ้น "ชื่อ Dataset นี้มีอยู่แล้ว"',
        'ลบ: ระบบถามยืนยัน และไม่ให้ลบถ้ายังมี Label Schema ที่แปลงเข้ามาที่ Dataset นี้ ขึ้น "ลบไม่สำเร็จ — อาจยังมี Label Schema ที่ใช้อยู่" ถ้าลบแล้วหน้านั้นว่าง ระบบย้อนไปหน้าก่อนหน้า'
      ] }
    ],
    notes: ['ประเภทฟิลด์ของ Dataset มี 6 แบบ ไม่ใช่ 10 แบบเหมือน Label Schema (เอกสารรุ่นก่อนเขียนปนกัน)', 'ตั้งชื่อกลางให้สื่อความหมายและคงที่ เพราะกฎใน Rule Set อ้างอิงด้วยชื่อนี้', 'ลบ Dataset ไม่ได้ถ้ายังมี Label Schema ใช้ ต้องไปเอา Dataset นี้ออกจาก Label Schema ก่อน (ที่ "แปลงเข้า Dataset")', 'Dataset ไม่บังคับ ถ้าไม่ใช้ชื่อกลาง ยังเขียนกฎด้วย path ของ Layout ได้ แต่ใช้ได้เฉพาะ Layout นั้น']
  },
  {
    n: '3', title: 'Label Schema', route: '/doc-type-settings · แท็บ Label Schemas',
    sets: [
      { h: 'หน้ารายการ', items: [
        'ค้นหาตามชื่อ สลับมุมมองการ์ด/รายการ แบ่งหน้า คอลัมน์: ชื่อสคีมาและรายละเอียด, ประเภทเอกสารและจำนวน Label, จำนวนเวิร์กโฟลว์ที่ผูก, เวลาแก้ไขล่าสุด',
        'จำนวน Label = ฟิลด์ทั้งหมดรวมฟิลด์ย่อยของทุกประเภทเอกสารใน Schema ป้ายสีเปลี่ยนตามจำนวน (0, 1–5, 6–15, มากกว่า 15) การ์ดแสดงแต่ละประเภทเอกสารพร้อมจำนวน Label ของประเภทนั้น และรายชื่อเวิร์กโฟลว์ที่ผูกไว้ (มีจุดสีบอกว่าเวิร์กโฟลว์นั้นเปิดใช้งานอยู่หรือไม่) ถ้ายังไม่เชื่อมกับ Flow ใดขึ้น "ยังไม่ได้เชื่อมต่อกับ Flow ใดๆ"',
        'เพิ่ม แก้ไข ทำสำเนา และลบจากแถวในรายการ ฟอร์มเปิดเป็นลิ้นชักด้านขวา'
      ] },
      { h: 'ข้อมูลหลัก (กด "เพิ่ม Label Schema")', items: [
        'ชื่อ Schema (บังคับ ไม่เกิน 200 ตัวอักษร ชื่อซ้ำไม่ได้) และคำอธิบาย (ไม่เกิน 500 ตัวอักษร)',
        'ตัวอย่างเอกสาร (ไม่บังคับ) อัปโหลดได้หลังบันทึก Schema แล้ว รองรับภาพ PNG, JPEG, WEBP ไม่เกิน 5 MB หรือ Excel (.xlsx, .xlsm, .xls) ไม่เกิน 15 MB ถ้าเป็น Excel เลือกชีตที่จะเปิดเป็นตัวอย่าง เปลี่ยนหรือลบได้ ผู้อัปโหลดเอกสารเปิดดูตัวอย่าง layout ของ Template นี้ได้ ลบแล้วจะดูไม่ได้',
        'จัดการประเภทเอกสาร: เลือกประเภทแล้วกด "เพิ่ม" (ประเภทที่เพิ่มแล้วไม่ขึ้นให้เลือกซ้ำ) ต้องมีอย่างน้อย 1 ประเภท ลบประเภทออกได้ ระบบเตือนว่าการตั้งค่าชื่อกลางของประเภทนั้นจะถูกลบไปด้วย เอกสารที่อ่านไว้แล้วข้อมูลเดิมยังอยู่ แต่เอกสารใหม่จะไม่ถูกแปลงอีก'
      ] },
      { h: 'ต่อแต่ละประเภทเอกสาร', items: [
        'ใช้เป็น Template เริ่มต้นของประเภทนี้ ใช้เมื่อผู้ใช้อัปโหลดโดยไม่เลือก Template ถ้าประเภทนี้มี Template อื่นตั้งเป็นค่าเริ่มต้นอยู่แล้ว ระบบแจ้งชื่อและขอให้ไปเอาติ๊กออกจากอันนั้นก่อน ถ้ามีหลาย Template แต่ไม่มีค่าเริ่มต้น ระบบไม่เดาให้ และอ่านไฟล์ไม่สำเร็จ',
        'วิธีดึงข้อมูล: AI อ่านเอกสาร (LLM), อ่านจากไฟล์ XML, หรืออ่านจากไฟล์ Excel (ระบบจำวิธีจากที่ฟิลด์ระบุตำแหน่งไว้)',
        'Excel: เลือกไฟล์ตัวอย่างแล้วคลิกเซลล์เพื่อระบุตำแหน่งของแต่ละฟิลด์ (เลื่อนไปฟิลด์ถัดไปเอง) "ไฟล์นี้มี 1 ใบต่อ 1 ชีต" อ่านทุกชีตเป็นคนละเอกสารด้วยตำแหน่งเซลล์ชุดเดียวกัน ชีตที่ไม่มีข้อมูลตรงตำแหน่งถูกข้าม',
        'วิธีอ่านไฟล์ Excel: อ่านข้อมูลอัตโนมัติด้วย AI, อ่านด้วย AI (เน้นวิเคราะห์โครงสร้างตาราง) หรืออ่านตามแบบฟอร์มเทมเพลต (อ่านตามตำแหน่งเซลล์ เลือกเมื่อกำหนดตำแหน่งครบและตรวจแล้ว แบบอื่นช้ากว่าแต่อ่านกล่องข้อความ โลโก้ และไฟล์ที่ยังไม่ได้เลือกตำแหน่งได้)',
        'ปุ่ม "แนะนำการแมปด้วย AI" ให้ AI หาว่าแต่ละฟิลด์อยู่เซลล์ใดในชีต แล้วเติมเฉพาะช่องที่ยังว่าง (ถ้าค่าที่อ่านได้ไม่ตรงกับเซลล์ ระบบไม่เติมให้) และ "บันทึกหัวคอลัมน์อ้างอิง" จำชื่อหัวคอลัมน์ไว้ เพื่อให้ตามคอลัมน์ได้เมื่อไฟล์รอบหน้าสลับหรือแทรกคอลัมน์',
        'XML: เลือกไฟล์ XML ตัวอย่าง แล้วคลิก tag หรือ attribute เพื่อใช้เป็น path ของฟิลด์ ฟิลด์ตารางใส่ path ของแถว เช่น GoodsShipment.Detail และคอลัมน์ใส่ path ต่อแถว เช่น TariffInfo.Code'
      ] },
      { h: 'เลือกตำแหน่งจากไฟล์ตัวอย่าง (Excel)', items: [
        'ต้องเลือกไฟล์ Excel ตัวอย่างของประเภทนั้นก่อน (ถ้ายังไม่เลือกขึ้น "กรุณาเลือกไฟล์ Excel ตัวอย่างของเอกสารนี้ก่อน") อ่านทีละชีต สลับชีตได้ ระบบจำชีตที่เปิดแล้ว',
        'หน้าต่างเลือกมี 3 โหมดตามสิ่งที่กด: ฟิลด์ธรรมดา คลิกเซลล์ที่เก็บค่า ระบบเก็บเป็นตำแหน่ง (มีชื่อชีตนำหน้า) | ฟิลด์ตาราง ลากคลุมแถวสินค้าเพื่อกำหนดขอบเขต เช่น A12:G375 และคลิกเซลล์เดียวเพื่อตั้งเป็นคอลัมน์หลัก | คอลัมน์ของตาราง คลิกเซลล์ในคอลัมน์ ระบบเก็บเป็นตัวอักษรคอลัมน์',
        'คลิกแล้วระบบเลื่อนไปฟิลด์ถัดไปที่ยังไม่มีตำแหน่งให้เอง เลือกต่อได้เลย ตำแหน่งที่ตั้งไว้แล้วแสดงเป็นเครื่องหมายพร้อมชื่อฟิลด์บนตัวอย่าง',
        'หัวคอลัมน์อ้างอิง: เมื่อเลือกหรือพิมพ์คอลัมน์ ระบบอ่านหัวคอลัมน์ที่อยู่เหนือแถวแรกของขอบเขตตารางมาเก็บเป็นหัวอ้างอิง ใช้ตามคอลัมน์เมื่อไฟล์รอบหน้าสลับหรือแทรกคอลัมน์ ปุ่ม "บันทึกหัวคอลัมน์อ้างอิง" เติมให้ทุกคอลัมน์ที่มีตำแหน่งแต่ยังไม่มีหัว (ถ้าอ่านไม่เจอแจ้งให้ตรวจชีตและขอบเขตตาราง)',
        'ปุ่ม "แนะนำการแมปด้วย AI" ส่งไฟล์และรายชื่อฟิลด์ไปวิเคราะห์ แล้วเติมเฉพาะช่องที่ยังว่างของชีตที่เปิดอยู่ ฟิลด์ธรรมดาเติมเมื่อค่าที่ AI อ่านตรงกับค่าในเซลล์ (ถ้าไม่ตรง ข้ามและนับแยก) ฟิลด์ตารางเติมขอบเขต (จากแถวข้อมูลแรกและคอลัมน์ที่พบ) คอลัมน์หลัก เงื่อนไขจบตาราง ตำแหน่งและหัวของแต่ละคอลัมน์ ผลสรุปบอกจำนวนที่เติม และให้ตรวจก่อนบันทึก (ถ้ายังไม่มีฟิลด์ให้วิเคราะห์ ขึ้น "ยังไม่มีฟิลด์สำหรับวิเคราะห์ กรุณาเพิ่มฟิลด์ก่อน")'
      ] },
      { h: 'เลือก path จากไฟล์ตัวอย่าง (XML)', items: [
        'ต้องเลือกไฟล์ XML ตัวอย่างก่อน (ถ้ายังไม่เลือกขึ้น "กรุณาเลือกไฟล์ XML ตัวอย่างของเอกสารนี้ก่อน") แล้วค้นหา tag, attribute หรือค่าในไฟล์ คลิกเพื่อเลือก path ระบบตัดเลขลำดับ [n] ออกให้',
        'ฟิลด์ตารางตั้ง path ของแถวก่อน ถ้ายังไม่ตั้งขึ้น "กรุณาตั้งค่า XML path ของฟิลด์ตาราง (array) ก่อน" คอลัมน์ของตารางเก็บเป็น path ต่อแถว (สัมพัทธ์กับ path ของแถว) ถ้าเลือก tag ที่อยู่นอกแถวขึ้น "กรุณาเลือก tag ที่อยู่ภายในแถวของตาราง"'
      ] },
      { h: 'ฟิลด์ (แบ่งเป็นส่วนหัว Header / รายละเอียด Detail / ส่วนท้าย Footer ลากสลับลำดับได้)', items: [
        'ต่อฟิลด์: ชื่อ (บังคับ ชื่อซ้ำไม่ได้) ประเภท คำอธิบายสำหรับ OCR (ไม่เกิน 5,000 ตัวอักษร) ชื่อกลางจาก Dataset (เลือกได้หลายชื่อ) และตำแหน่งตามวิธีดึงข้อมูล (path XML หรือเซลล์ Excel)',
        'ประเภทข้อมูล: ข้อความ, ตัวเลข, ทศนิยม, ใช่/ไม่ใช่, วันที่, สกุลเงิน, เครื่องหมายหีบห่อ (Shipping Mark), ชุดข้อมูล (Array), กลุ่มคำนวณ (Group), ผลรวม (Sum) ประเภท Array และ Group มีฟิลด์ย่อย ประเภท Sum เลือกฟิลด์ที่จะบวกและกรองรายการด้วย equal / contains / regex ได้',
        'ถ้าไม่ใช่ XML แต่ละประเภทเอกสารมีฟิลด์ Array (ตาราง) ได้เพียง 1 รายการ ระบบไม่ให้เลือก Array เพิ่มและกันตอนบันทึก ส่วน XML ไม่จำกัด',
        'ตาราง Excel: ขอบเขตตาราง เช่น A12:G375 (ลากคลุมแถวสินค้าในไฟล์ตัวอย่าง) คอลัมน์หลักที่ตัดสินว่าแถวนั้นเป็นรายการสินค้าจริง (แถวที่ช่องนี้ว่างถูกข้าม) และ "จบตารางเมื่อ" รูปแบบ regex เช่น ^TOTAL',
        'รวมแถว (collapse): เมื่อ AI อ่านเอกสาร รวมทุกแถวของตารางเป็น 1 แถว โหมดตั้งต้น รวมข้อความ / บวกตัวเลข / เอาค่าแรก / เอาค่าสุดท้าย แต่ละคอลัมน์เลือกโหมดของตัวเองได้ ("ตามตาราง" = ใช้โหมดของตาราง) XML และ Excel แบบอ่านตามเซลล์ไม่มีผล'
      ] },
      { h: 'ชื่อกลางจาก Dataset (ต่อประเภทเอกสาร)', items: [
        'เลือก Dataset ที่จะแปลงเข้า แล้วกด "เติมฟิลด์จาก Dataset" ระบบสร้างฟิลด์ตามชื่อกลางทั้งหมดพร้อมผูกชื่อกลางให้ (ฟิลด์ที่มีอยู่แล้วไม่ถูกแตะ ถ้าครบแล้วแจ้งว่าไม่มีอะไรให้เพิ่ม)',
        'ค่าคงที่ของชื่อกลาง ใช้เมื่อไม่มี field ไหนมีค่า เช่นสกุลเงินที่เอกสารไม่ได้พิมพ์ ช่องที่ว่างหมายถึงยังไม่มี field ไหนเลือกชื่อนี้และจะไม่มีค่าในผลลัพธ์',
        'ค่าสำรองของ dataset ใช้เมื่อค่าหลักว่างหรือเป็น 0 เลือกฟิลด์ของ dataset แล้วเลือกฟิลด์ที่อ่านได้ตามลำดับที่จะใช้ (ลากเรียงได้) ระบบใช้ค่าแรกในรายการที่ไม่ว่างและไม่ใช่ 0 ถ้าไม่มีเลยจะแสดงว่าง ค่าที่ได้เป็นของเอกสารนั้นเอง ไม่ถูกบวกรวมกับเอกสารอื่นในงาน',
        'การแบ่งแถวหลัก / แถวย่อย เลือกคอลัมน์รหัสสินค้าและโหมด (ถ้าเปิดแล้วไม่เลือกคอลัมน์ จะไม่บันทึกการแบ่งแถว) โหมดอัตโนมัติ ระบบตรวจโครงสร้างรหัสของแต่ละเอกสารเอง (แถวย่อย = มีแถวอื่นที่รหัสเป็นคำนำหน้า) และแบ่งก็ต่อเมื่อโครงสร้างสม่ำเสมอ โหมด "กำหนดเอง (regex / หลายเงื่อนไข)" ขึ้นว่า "เร็วๆ นี้" ยังเลือกไม่ได้',
        'การแปลงค่าต่อฟิลด์: ตัดช่องว่างส่วนเกิน, ตัวพิมพ์ใหญ่, ตัวพิมพ์เล็ก, จัดรูปตัวเลข (1,234.50 THB → 1234.5), จัดรูปวันที่ (01/02/2026 → 2026-02-01), ตัดเครื่องหมายวรรคตอน, ดึงเฉพาะตัวเลข, จับคำที่กำหนดเอง (FOBSHA, FOB SHANGHAI → FOB ใช้คำที่ยาวที่สุดที่เจอ ถ้าเจอคนละคำที่ยาวเท่ากันหรือไม่เจอเลย ค่าเดิมไม่เปลี่ยน ค่าที่ยาวเกิน 100 ตัวอักษรไม่ถูกแปลง)',
        'การตั้งค่าชื่อกลางบันทึกหลัง Schema ถ้าบันทึกไม่สำเร็จ ระบบแจ้งว่า Schema บันทึกแล้ว ให้กดบันทึกอีกครั้ง'
      ] },
      { h: 'ผูกฟิลด์กับชื่อกลางแบบละเอียด (ต่อประเภทเอกสาร)', items: [
        'แต่ละประเภทเอกสารเป็นแผงพับในลิ้นชัก หัวแผงแสดงชื่อ รหัสย่อ และปุ่มลบ เลือก Dataset ได้ต่อประเภท (ตัวเลือก "ไม่แปลง — ใช้ชื่อ field ตามที่ตั้งไว้") ฟิลด์ที่ตั้งชื่อกลางไว้ แต่ละชื่อกลางมีช่องตั้งค่าเฉพาะของมันเอง',
        'ฟิลด์ตาราง (Array) ผูกกับตารางหลักของ Dataset (lineItems) หรือกับตารางเพิ่มเติมตัวใดตัวหนึ่งได้ และแต่ละคอลัมน์เลือกชื่อกลางของคอลัมน์ตามตารางที่ผูก',
        'การแปลงค่า: เลือกได้หลายแบบต่อหนึ่งชื่อกลาง (ทั้งชื่อกลางของฟิลด์หัวเอกสารและของคอลัมน์ในตาราง) ไม่เลือก = "ไม่ต้องแปลงค่า" มีปุ่มช่วยอธิบายรายการแปลงทั้ง 8 แบบ ถ้ามีหลายฟิลด์ต้นทางชี้เข้าชื่อกลางเดียวกัน ระบบแสดงรายชื่อฟิลด์ต้นทางให้ดู',
        'ถ้าเลือก "จับคำที่กำหนดเอง" มีปุ่ม "ยังไม่ได้ใส่คำ · ตั้งค่า" (หรือจำนวนคำที่ใส่ไว้) เปิดลิ้นชักให้พิมพ์คำหลายคำ ค่าที่ขึ้นต้นด้วยคำเหล่านั้น หรือมีคำนั้นเป็นคำเต็มจะถูกแทนด้วยคำนั้น ใช้คำที่ยาวที่สุดที่เจอ',
        'ค่าคงที่ของชื่อกลางที่ไม่มีฟิลด์ไหนเลือก (และของตารางเพิ่มเติม) ตั้งได้ที่ส่วนค่าคงที่ ช่องที่มีค่าคือค่าคงที่ที่ใช้อยู่จริง ลบทิ้งได้จากตรงนั้น',
        'การผูกชื่อกลางของ Schema หนึ่ง ๆ กับประเภทเอกสารหนึ่ง ๆ เป็นของคู่นั้น ถ้าประเภทเอกสารเดียวกันมี Schema หลายตัว แต่ละตัวมีการผูกของตัวเอง'
      ] },
      { h: 'เอกสารหลายหน้า', items: [
        'กฎรวมหน้าเอกสาร (ไม่บังคับ): รวมหลายหน้าที่ต่อเนื่องกันเป็นเอกสารเดียวเมื่อค่าฟิลด์ที่เลือกตรงกัน (คนละเรื่องกับการจับคู่แถวตอนเปรียบเทียบ ซึ่งตั้งที่ Rule Set) แต่ละกฎเลือกฟิลด์ที่ไม่ใช่ Array วิธีเทียบ (เท่ากับ / มีข้อความ / รูปแบบ regex ที่ต้องระบุ Pattern / ใกล้เคียง ที่ระบุ Tolerance) ติ๊กไม่สนตัวพิมพ์เล็ก-ใหญ่ (เปิดเป็นค่าเริ่มต้น) และเลือกว่าถ้าไม่พบค่า ให้ join (รวมต่อ) หรือ split (แยกใหม่)',
        'การรวมค่าเมื่อเอกสารมีหลายหน้า (Merge Policy) ต้องมีกฎรวมหน้าอย่างน้อย 1 ข้อจึงทำงาน (ยังบันทึกไว้ก่อนได้) ถ้าไม่ตั้ง ระบบใช้ค่าแรกที่พบของแต่ละฟิลด์หัวเอกสาร และเรียงแถวของทุกหน้าต่อกัน',
        'ตัวเลือก: ฟิลด์หัวเอกสารที่ใช้ค่าจากหน้าสุดท้าย (เช่นชื่อและที่อยู่ของ Third-party operator), รวมแถวที่ถูกตัดขึ้นหน้าใหม่ (คอลัมน์ที่มีค่าทุกแถว เช่น ItemNo, คอลัมน์ข้อความที่ยาวข้ามหน้า, อ่านบรรทัดเหนือแถวแรกของหน้าถัดไปด้วยรูปแบบ regex ต่อคอลัมน์), ดึงรายละเอียดจากหน้าแนบ (แถวที่มีข้อความ เช่น AS PER ATTACHMENT แล้วเติมคอลัมน์จากแถวในหน้าแนบ ก่อนลบแถวหน้าแนบ), เติมช่องว่างจากแถวที่จับคู่กันได้ (ถ้าค่าของแถวเหล่านั้นไม่ตรงกัน เว้นว่างไว้), เติมช่องว่างด้วยค่าจากแถวบน, ประกอบข้อความจากหลายคอลัมน์ (เขียนทับคอลัมน์ผลลัพธ์ตามลำดับที่เลือก ถ้าคอลัมน์ต้นทางว่างแม้คอลัมน์เดียว ใช้ค่าเดิม)'
      ] },
      { h: 'ตรวจ Merge Policy ก่อนบันทึก', items: [
        'ส่วนที่เปิดสวิตช์แล้วต้องกรอกครบ ไม่งั้นระบบไม่ให้บันทึกและบอกว่าขาดอะไร: รวมแถวที่ถูกตัดขึ้นหน้าใหม่ ต้องเลือกคอลัมน์ที่มีค่าทุกแถว | เปิดอ่านบรรทัดเหนือแถวแรก ต้องเลือกคอลัมน์ข้อความที่รับบรรทัดอื่น (ต้องเป็นหนึ่งในคอลัมน์ข้อความที่ยาวข้ามหน้า) และใส่คอลัมน์ที่รับค่ากับรูปแบบอย่างน้อย 1 แถว | ดึงรายละเอียดจากหน้าแนบ ต้องใส่ทั้งข้อความและคอลัมน์ | เติมช่องว่างจากแถวที่จับคู่ ต้องเลือกคอลัมน์ที่ใช้จับคู่และคอลัมน์ที่จะเติมอย่างน้อย 1 คอลัมน์ (เลือกคอลัมน์ที่ถ้าว่างทั้งหมดให้ลบแถวนั้นได้) | ประกอบข้อความ ต้องเลือกคอลัมน์ผลลัพธ์และคอลัมน์ต้นทางอย่างน้อย 2 คอลัมน์ ผลลัพธ์ต้องไม่อยู่ในต้นทางของตัวเอง และแต่ละคอลัมน์ผลลัพธ์มีกฎเดียว',
        'ระบบเก็บเฉพาะส่วนที่เปิดและกรอกครบ ส่วนที่ปิดไม่ถูกเก็บ',
        'ถ้ามีการตั้ง Merge Policy แต่ยังไม่มีกฎรวมหน้าเอกสาร ระบบเตือนว่าการตั้งค่านี้ยังไม่ทำงาน (บันทึกไว้ก่อนได้)'
      ] },
      { h: 'บันทึก ทำสำเนา ลบ', items: [
        'กดบันทึกแล้วระบบบันทึก Schema ก่อน แล้วบันทึกการผูกชื่อกลางตามหลัง ถ้าบันทึกใหม่สำเร็จ ฟอร์มเปลี่ยนเป็นโหมดแก้ไขของ Schema นั้นทันที (จึงอัปโหลดตัวอย่างเอกสารได้) ถ้าการผูกชื่อกลางไม่สำเร็จ ลิ้นชักยังเปิดอยู่ให้กดบันทึกซ้ำ',
        'ก่อนบันทึกระบบตรวจ: ฟอร์มครบ, มีประเภทเอกสารอย่างน้อย 1 ประเภท, ไม่มีฟิลด์ Array เกินที่ได้ (ยกเว้น XML), กฎ regex มี Pattern, และ Merge Policy ถูกต้อง ชื่อซ้ำขึ้นเป็นข้อผิดพลาดที่ช่องชื่อ',
        'ทำสำเนา ตั้งชื่อ "<ชื่อ> (สำเนา)" หรือ "(สำเนา 2)" ถ้าชื่อซ้ำ สำเนาไม่เป็น Template เริ่มต้นของประเภทใด และถ้าประเภทเอกสารของต้นฉบับยังไม่เป็นค่าเริ่มต้นและไม่มี Schema อื่นใช้ ระบบตั้งต้นฉบับเป็นค่าเริ่มต้นให้ก่อน',
        'ลบ: ถ้ามีเวิร์กโฟลว์ใช้อยู่ ระบบแสดงรายชื่อและเตือนก่อน โหนดที่อ้างถึงจะแสดงสถานะไม่สมบูรณ์ ถ้าไม่มีใช้ ขึ้นหน้าต่างยืนยันธรรมดา'
      ] }
    ],
    notes: ['ถ้าประเภทเอกสารมีหลาย Template และไม่มีอันไหนตั้งเป็นค่าเริ่มต้น ระบบไม่เดาให้ และอ่านไฟล์ไม่สำเร็จ', 'ฟิลด์ที่ตั้งชื่อกลางไว้ใช้เขียนกฎใน Rule Set ได้โดยไม่ผูกกับ layout (หัวข้อ 2 และ 4)', 'Label Schema ต้องผูกไว้ที่โหนด Extract ของ Workflow จึงมีผลกับเอกสารที่อัปโหลด (หัวข้อ 5)', 'ฟอร์มเปิดเป็นลิ้นชัก ต้องกดบันทึกเพื่อให้การเปลี่ยนมีผล']
  },
  {
    n: '4', title: 'Rule Set (ชุดกฎเปรียบเทียบ)', route: '/comparison-rules',
    sets: [
      { h: 'สร้างชุดกฎ: กด "สร้างชุดกฎเกณฑ์" ในหน้ารายการ', items: [
        'ชื่อ Rule Set (บังคับ ไม่เกิน 200 ตัวอักษร) คำอธิบาย (ไม่บังคับ ไม่เกิน 500) และสถานะเปิดการใช้งาน',
        'ประเภทเอกสารที่เกี่ยวข้อง เลือกอย่างน้อย 2 รายการ (ถ้ายังไม่มีให้เพิ่มที่หน้า Doc Type ก่อน)',
        'กด "สร้าง Rule Set" ระบบพาเข้าหน้ารายละเอียดชุดกฎ รายการแสดงชื่อ คำอธิบาย สถานะ และประเภทเอกสารที่เกี่ยวข้อง'
      ] },
      { h: 'หน้ารายการชุดกฎ (/comparison-rules)', items: [
        'การ์ดของแต่ละชุด แบ่งหน้าละ 20 ชุด คลิกการ์ดเพื่อเปิดหน้ารายละเอียด',
        'สวิตช์เปิด/ปิดการใช้งานบนการ์ด เปลี่ยนแล้วบันทึกทันที ถ้าบันทึกไม่สำเร็จ สวิตช์ย้อนกลับและแจ้งเตือน (ชุดที่ปิดอยู่ไม่ถูกเลือกในโหนด Comparison)',
        'ปุ่มแก้ไขบนการ์ด เปิดหน้าต่างเดียวกับตอนสร้าง (ชื่อ คำอธิบาย สถานะ ประเภทเอกสาร) ประเภทเอกสารเลือกด้วยช่องติ๊ก ต้องติ๊กอย่างน้อย 2 รายการ แก้แล้วกฎเดิมยังอยู่',
        'ลบ: ระบบตรวจก่อนว่าชุดนี้ถูกใช้ในโหนดเปรียบเทียบของ Workflow ไหน ถ้ามีขึ้นรายชื่อพร้อมเตือน (ยังลบได้) ถ้าไม่มีหรือตรวจไม่สำเร็จ ขึ้นหน้าต่างยืนยันธรรมดา'
      ] },
      { h: 'ส่วนหัวของหน้ารายละเอียด', items: [
        'ชื่อและคำอธิบายแก้ได้ที่หน้านี้เลย มีสวิตช์เปิด/ปิดการใช้งานและป้ายสถานะ',
        '"จับคู่เอกสารด้วยฟิลด์" (ไม่บังคับ) เลือกชื่อฟิลด์ที่บอกว่าไฟล์นี้เป็นเอกสารใบไหน เช่น invoiceNo ใช้ชื่อกลางเดียวกันทุก Doc Type ระบบหาที่หัวเอกสารก่อน ถ้าไม่เจอจะแยกจากแถวในตารางให้เอง ถ้าไม่ระบุ 1 ไฟล์ = 1 เอกสาร',
        '"นับรายการจาก" (ไม่บังคับ) เลือกเอกสารที่หน้าเปรียบเทียบใช้นับรายการสินค้า การ์ดชุดแรกคือบรรทัดของใบนี้ทั้งหมด แถวของใบอื่นที่จับคู่ไม่ได้ไปต่อท้ายพร้อมบอกว่ามาจากใบไหน ถ้าไม่ระบุ ระบบเดาจากใบที่มีกฎอ้างถึงมากที่สุด ซึ่งเปลี่ยนเองเมื่อเพิ่มกฎ'
      ] },
      { h: 'คอลัมน์เอกสาร', items: [
        'กด "Add Doc Type" เลือกประเภทเอกสารที่ยังไม่อยู่ในชุด (ติ๊กได้หลายประเภท) เมื่อเพิ่ม ระบบเลือก Label Schema ตัวแรกของประเภทนั้นให้',
        'ชี้หัวคอลัมน์เพื่อสลับซ้าย/ขวา หรือลบ (ต้องยืนยัน) ถ้าลบคอลัมน์ที่เป็นเอกสารหลักของกฎ ระบบให้เป้าหมายแรกของกฎนั้นขึ้นเป็นเอกสารหลักแทน ส่วนกฎอื่นที่เทียบกับคอลัมน์ที่ลบจะเสียเป้าหมายนั้นไป',
        'ไอคอนเตือนที่หัวคอลัมน์แปลว่า Doc Type นั้นยังไม่มีชื่อกลาง ให้ไปตั้งที่ Label Schema',
        '"รวมข้อมูลทุกเอกสารจากโฟลว์ก่อนหน้า" ติ๊กได้ตอนเพิ่มหรือแก้กฎ ที่คอลัมน์ซึ่งเลือกเป็นเอกสารหลัก แล้วเลือกเอกสารที่จะรวมในลิ้นชัก (ต้องเลือกอย่างน้อย 1 รายการ เอกสารหลักถูกรวมอยู่แล้ว) เอกสารที่เลือกไม่ถูกนำมาเปรียบเทียบ แต่ถูกอ่านเป็นข้อมูลของเอกสารหลัก ช่องของเอกสารเหล่านั้นในตารางขึ้นป้าย "รวมข้อมูล"'
      ] },
      { h: 'เพิ่มกฎ: ตารางแบ่งเป็นส่วนหัว คำอธิบาย ส่วนท้าย ส่วนสรุป กดเพิ่มในส่วนที่ต้องการ', items: [
        'ชื่อกฎ (FIELD NAME บังคับ) เลือกเอกสารหลักของกฎ (MAIN) และหมายเหตุ (ไม่บังคับ)',
        'ต่อทุกคอลัมน์ใส่ฟิลด์ โดยช่องมีรายการแนะนำสองกลุ่ม คือ "ชื่อกลาง (Dataset) — ใช้ได้กับทุก Layout" และ "ค่าต่อ Invoice" หรือพิมพ์ path เอง เช่น invoiceNo, lineItems.qty',
        'คอลัมน์ที่ไม่ใช่เอกสารหลักเลือกวิธีเทียบได้ เมื่อเลือกลิ้นชักตั้งค่าของวิธีนั้นเปิดขึ้นเอง ตั้งค่าเสร็จแล้วบันทึกลงกฎ คอลัมน์ที่ไม่เลือกวิธีจะไม่ถูกนำไปเทียบ',
        'วิธีที่เลือกได้ขึ้นกับฟิลด์: ฟิลด์แบบตารางมี ITEM_MATCH เพิ่ม และ HS_CODE ขึ้นเฉพาะบัญชีที่เปิดฟีเจอร์เทียบรหัส HS ส่วนรายละเอียด 12 วิธีดูในหน้า Flow ของระบบ',
        'หลังเพิ่มแล้วแก้ไขแถวหรือลบกฎได้ในตาราง ใต้วิธีเทียบของแต่ละช่องแสดงสรุปที่ตั้งไว้ เช่น Case-Sensitive, Threshold %, Tolerance, If / Use ของ Conditional, พ.ศ. → ค.ศ., HS 6 หรือ 8 หลัก, จับกลุ่มของรวมยอด, ชื่อตาราง Master'
      ] },
      { h: 'ฟิลด์แบบตาราง (Array Item Matching)', items: [
        'เมื่อฟิลด์หลักของกฎเป็นฟิลด์แบบตาราง ระบบแสดงตัวเลือกจับคู่แถว: AUTO, Aligned หรือ By index',
        'AUTO หาคีย์เองจากค่าในตาราง ไม่ต้องตั้ง key แถวที่ยืนยันไม่ได้ถูกรายงานว่าจับคู่ไม่ได้ ไม่เดา ส่วน Aligned จับคู่ด้วย key แต่เรียงตามลำดับแถว key ซ้ำจับคู่แยกกัน แถวที่ไม่มีคู่ถูกรายงานแทนที่จะเลื่อนแถวถัดไป',
        'Aligned ตั้ง Primary key ได้ (เลือกหลายช่อง = composite) และ key สำรอง มีตัวเลือก Fallback to index และ Lookahead (1–20 ค่าเริ่มต้น 3)',
        '"ระดับแถวที่เทียบ": อัตโนมัติ (แนะนำ) เฉพาะแถวหลัก หรือเฉพาะแถวย่อย ใช้เมื่อ Invoice พิมพ์แถวหลัก (รหัสสินค้า) ปนแถวย่อย (ไซส์) อัตโนมัติคือเทียบทุกระดับที่ทั้งสองเอกสารมี แต่ละระดับเทียบกับระดับเดียวกันเท่านั้น',
        'ปุ่ม "ใช้ค่านี้กับทุกกฎในชุดนี้" นำค่าที่ตั้งไปใช้กับทุกกฎ'
      ] },
      { h: 'ชื่อกลาง (Dataset) และการบันทึก', items: [
        'ถ้ามีฟิลด์ในกฎที่ยังใช้ชื่อของ Layout เดิม ระบบแสดงแถบ "มี N ฟิลด์ในกฎที่ยังใช้ชื่อของ Layout เดิม — ใช้ได้เฉพาะ Layout นั้น" กด "เปลี่ยนเป็นชื่อกลาง" เพื่อดูแผน (ช่องที่จะเปลี่ยน และช่องที่ไม่เปลี่ยนพร้อมเหตุผล) แล้วยืนยัน ทำได้กับชุดกฎที่บันทึกแล้ว',
        'กด "บันทึกกฎเกณฑ์" กฎที่เพิ่มหรือแก้ยังไม่ถูกบันทึกจนกว่าจะกด ต้องมีชื่อชุดกฎ ชุดใหม่บันทึกแล้วกลับหน้ารายการ ชุดเดิมขึ้น "Saved"'
      ] }
    ],
    notes: ['ชุดกฎมีผลกับงานเมื่อผูกไว้ที่โหนด Comparison ของ Workflow (หัวข้อ 5)', 'ผลของแต่ละวิธีเทียบออกมาเป็น ตรง / ไม่ตรง / รอตรวจสอบ / แสดงคู่กัน ตามสถานะเซลล์ในหน้า Flow ของระบบ', 'ลบชุดกฎที่ถูกใช้ใน Workflow ได้ แต่ระบบเตือน และโหนดเปรียบเทียบที่อ้างถึงจะแสดงสถานะไม่สมบูรณ์ (incomplete)', 'วิธี Master Lookup ต้องมีตาราง Master Data ก่อน (หัวข้อ 7)', 'ชุดกฎที่ยังไม่มีชื่อกลางในบาง Doc Type ยังเขียนกฎด้วย path ของ Layout ได้ แต่ใช้ได้เฉพาะ Layout นั้น']
  },
  {
    n: '5', title: 'Workflow (จัดการเวิร์กโฟลว์)', route: '/workflow-designer',
    sets: [
      { h: 'หน้ารายการเวิร์กโฟลว์', items: [
        'ค้นหาตามชื่อ กรองสถานะ (ร่าง / ใช้งาน / ปิดใช้งาน) เรียงตามวันที่สร้าง อัพเดตล่าสุด ชื่อ สถานะ หรือจำนวนโหนด (สลับน้อย → มากได้) แบ่งหน้า และล้างตัวกรอง',
        'แต่ละแถวแสดงสถานะ จำนวนโหนด วันที่สร้างและอัพเดตล่าสุด สวิตช์เปิด/ปิดใช้งาน (ใช้ได้เมื่อไม่ใช่สถานะร่าง สถานะร่างต้องเปิดจากหน้าออกแบบ) และปุ่ม ตั้งค่า (เปิดหน้าออกแบบ), ดู Job ของ Workflow นี้, คัดลอกเป็นเวิร์กโฟลว์ใหม่, ลบ',
        'คัดลอก: ตั้งชื่อใหม่ (ค่าตั้งต้น "สำเนาของ …" บังคับต้องมีชื่อ) และคำอธิบาย ได้เวิร์กโฟลว์ใหม่สถานะร่างเสมอ จากโหนดและเส้นเชื่อมเดิมพร้อมค่าตั้งของทุกโหนด (รวมข้อมูลเชื่อมต่อกล่องอีเมลที่ตั้งไว้ด้วย จึงควรตรวจก่อนนำไปใช้ต่อ)',
        'ลบ: ถ้าเปิดใช้งานอยู่ ระบบบอกให้ปิดการใช้งานก่อน มีปุ่ม "ปิดการใช้งาน" แล้วต่อไปหน้าต่างยืนยันลบ การลบรวมโหนด layout และการตั้งค่าทั้งหมด กู้คืนไม่ได้'
      ] },
      { h: 'หน้าออกแบบ (canvas)', items: [
        'หัวหน้า: ชื่อ Workflow (บังคับ) คำอธิบาย ป้ายสถานะ (ร่าง / ใช้งาน / ปิดใช้งาน) สวิตช์เปิด/ปิดใช้งาน ปุ่มบันทึก ปุ่มซูมเข้า/ออก/พอดีหน้าจอ และปุ่มประวัติการรัน',
        'เพิ่มโหนด: ลากจากแถบเลือกโหนดมาวาง หรือกดปุ่มเพิ่มที่โหนดหนึ่ง โหนดใหม่ถูกวางด้านขวาและเชื่อมต่อให้อัตโนมัติ',
        'โหนดที่เลือกได้ จัดเป็น 5 กลุ่ม: Input (เอกสารใหม่, รับอีเมล, ตามกำหนดเวลา, เริ่มด้วยตนเอง), Filter (Hybrid Mail Filter, กรองไฟล์แนบ), Classify (จำแนกเอกสาร), Job (Job, สกัดข้อมูล, เปรียบเทียบ), Output (ส่งต่อไปยัง Workflow อื่น)',
        'เชื่อมโหนดด้วยการลากเส้น เชื่อมวนซ้ำและเชื่อมซ้ำคู่เดิมไม่ได้ โหนด Comparison รับเส้นจาก Extract เท่านั้น โหนด Hybrid Mail Filter รับเส้นจาก Email Ingest หรือโหนดใน Mail Pipeline เท่านั้น คลิกเส้นเพื่อเลือกแล้วลบได้',
        'ลบโหนดที่มีเส้นเชื่อม ระบบถามยืนยัน และลบเส้นที่ต่ออยู่ด้วย',
        'โหนดต้นทางที่ไม่ใช่ตัวเริ่ม (Input) แสดงเตือน "โหนดนี้ไม่มี Trigger — Workflow จะไม่ทำงานโดยอัตโนมัติ" และโหนดที่ตั้งค่าไม่ครบมีป้ายเตือน'
      ] },
      { h: 'โหนดบนผืนผ้าใบ ละเอียดเพิ่ม', items: [
        'ตัวเริ่ม (Trigger) มี 4 แบบ คือ เอกสารใหม่, รับอีเมล, ตามกำหนดเวลา, เริ่มด้วยตนเอง โหนดที่ไม่มีเส้นเข้าและไม่ใช่ตัวเริ่ม ถือว่าไม่มี Trigger ระบบเตือน รับอีเมลเป็นตัวเริ่มที่ต้องตั้งค่าด้วย ส่วนอีก 3 แบบไม่ต้องตั้งค่า',
        'ชุดโหนดฝั่งอีเมล (Mail Pipeline) คือ รับอีเมล, Hybrid Mail Filter และกรองไฟล์แนบ โหนด Hybrid Mail Filter รับเส้นเข้าจากสามแบบนี้เท่านั้น',
        'ชื่อโหนดเริ่มต้นตามชนิดโหนด (เช่น "Job", "สกัดข้อมูล") แก้ได้ที่ช่องชื่อโหนดในลิ้นชักตั้งค่า โหนดใหม่ที่ลากมาวางไม่ได้เชื่อมกับอะไรจนกว่าจะลากเส้นเอง',
        'ตอนบันทึก ระบบจดไว้ที่โหนด Job ว่ามีโหนดใดต่อออกจาก Job โดยตรง จากกลุ่ม Extract, Comparison, ส่งต่อไป Workflow อื่น (ใช้แสดงเป็นส่วนเสริมของ Job) จึงต่อ Extract และ Workflow Connect ออกจาก Job ได้ ส่วน Comparison ต่อได้เฉพาะจาก Extract',
        'โหนดแต่ละชนิดแสดงสรุปการตั้งค่าบนตัวโหนด: Job (Number, Team, Match key, Required types), Classify (Doc types, Auto-accept), Extract (Schema bindings), Comparison (Rule Set), ส่งต่อไป Workflow อื่น (Workflow และทีมปลายทาง), Hybrid Mail Filter (Keywords, Model, Confidence Threshold), กรองไฟล์แนบ (สรุปการกรอง) ถ้ายังไม่ตั้งค่าขึ้น "ยังไม่ได้ตั้งค่า"',
        'ซูมได้ 20%–300% (ทีละ 10%) และปุ่มพอดีหน้าจอ'
      ] },
      { h: 'โหนด Job (ตั้งค่า Job)', items: [
        'ชื่อโหนด (บังคับ) และรูปแบบเลข Job (บังคับ) ใช้ตัวแปร {yyyy} ปี {mm} เดือน {dd} วัน เช่น JOB-{yyyy}-{mm}-{dd}- ระบบต่อท้ายด้วย {ref} (เลขอ้างอิงงาน) ให้อัตโนมัติ',
        'ทีมที่รับผิดชอบ (ค้นหาและเลือกทีม)',
        'Match key ใช้จับคู่อีเมลหรือไฟล์เข้ากับงาน แต่ละกฎเลือกจาก From, Mail title หรือ Attachment name รูปแบบ Wildcard หรือ Regex และ pattern',
        'Required doc types เลือกจากรายการ Doc Type ที่มีในระบบ (เลือกได้หลายรายการ) เป็นประเภทเอกสารที่งานนี้ต้องมี และเป็นรายการที่โหนด Extract ปลายทางใช้ผูก Label Schema',
        'File versioning เปิดเป็นค่าเริ่มต้น เก็บทุก version ไม่ทับของเดิม ส่วน "Behavior เมื่อ job มีปัญหา" ในฟอร์มระบุว่า "จะเพิ่มในรอบถัดไป" (ยังใช้ไม่ได้)'
      ] },
      { h: 'โหนด Extract, Comparison, Workflow Connect, Classify', items: [
        'Extract (สกัดข้อมูล): Schema Bindings ระบบแสดงทุก Doc Type ที่รับมาจากโหนด Job (Required doc types) หรือ Classify ให้เลือก Label Schema ต่อประเภท โดยแสดงเฉพาะ Schema ที่มีประเภทนั้น ถ้า Doc Type ไหนไม่มี Label Schema ต้องไปสร้างก่อน ถ้าไม่ได้ต่อจาก Job หรือ Classify ใช้ "เพิ่ม Binding" เลือกเอง เมื่อแก้ Required doc types ที่โหนด Job ระบบตัด binding ของประเภทที่ไม่มีแล้วออกจาก Extract ปลายทาง',
        'Comparison (ตั้งค่า Comparison Gate): ชื่อโหนด และ Comparison Rule Set (ไม่บังคับ) แสดงเฉพาะชุดกฎที่เปิดใช้งานอยู่ ต้องต่อจาก Extract ถึงจะเปิดตั้งค่าได้ โหนดนี้หยุด Workflow ไว้ให้ทีมตรวจด้วยมือ ชุดกฎกำหนดว่าจะเทียบฟิลด์ไหนระหว่างเอกสาร ทีมส่งผลเปรียบเทียบแล้ว Workflow จึงไปต่อ',
        'ส่งต่อไปยัง Workflow อื่น (Workflow Connect): ชื่อโหนด Workflow ปลายทาง และทีมปลายทาง ต้องเลือกครบทั้งสอง',
        'Classify (จำแนกเอกสาร): กด "เพิ่ม Doc Type" เลือกหรือพิมพ์ Doc Type Value ใส่ชื่อเรียก คำอธิบาย/Signature (hint ช่วยจำแนกสำหรับ Ollama เช่น ใบแจ้งหนี้จากผู้ขาย มักมีคำว่า INVOICE) และรูปแบบชื่อไฟล์ เช่น INV_* พร้อม Confidence Threshold (1–100 ค่าเริ่มต้น 80) คะแนนสูงกว่าหรือเท่ากับเกณฑ์ จำแนกอัตโนมัติ ต่ำกว่าไปที่ Human Review (ถ้าตั้ง 1 หรือต่ำกว่า ทุกเอกสารต้องผ่าน Human Review)'
      ] },
      { h: 'โหนดรับอีเมลและตัวกรอง', items: [
        'รับอีเมล (Email Ingest): ผู้ให้บริการ Microsoft Outlook (Gmail ขึ้น "เร็วๆ นี้") ข้อมูล Azure AD ได้แก่ Tenant ID, Client ID (รูปแบบ UUID) และ Client Secret อีเมลกล่องจดหมาย โฟลเดอร์ (ค่าเริ่มต้น inbox หรือชื่อโฟลเดอร์ custom) ความถี่ตรวจอีเมล 1 นาที / 5 นาที (ค่าเริ่มต้น) / 15 นาที / Real-time ทำเครื่องหมายว่าอ่านแล้วหลังประมวลผล (เปิดเป็นค่าเริ่มต้น) และปุ่มทดสอบการเชื่อมต่อ',
        'Hybrid Mail Filter: โหมดตามกฎ (ผู้ส่งที่อนุญาต เว้นว่างเพื่อรับทุกคน, หัวเรื่องต้องมี / ต้องไม่มีคำ, เนื้อหาต้องมีคำ, ยกเลิกอีเมลหากไม่มีไฟล์แนบ) หรือโหมด prompt (prompt ให้ AI ตัดสินว่าผ่านหรือไม่, โมเดล, confidence ค่าเริ่มต้น 80 และเส้นทางเมื่อมั่นใจต่ำ ค่าเริ่มต้น Human Review) บันทึกโหมด prompt กับ Gemini ต้องตั้ง Gemini API Key ในหน้า Settings ก่อน',
        'กรองไฟล์แนบ (Attachment Filter): ตามนามสกุลไฟล์แบบรวม (INCLUDE) หรือยกเว้น (EXCLUDE) เลือกจากกลุ่มรูปภาพ เอกสาร PDF บีบอัด หรือพิมพ์เอง และกรองด้วยคำในชื่อไฟล์ (ต้องมี / ต้องไม่มี)'
      ] },
      { h: 'บันทึก เปิดใช้งาน และประวัติการรัน', items: [
        'บันทึกในลิ้นชักตั้งค่าของแต่ละโหนดยังไม่ถาวร ต้องกด "บันทึก Workflow" อีกครั้ง',
        'โหนดประเภทที่ต้องตั้งค่า (รับอีเมล, Hybrid Mail Filter, กรองไฟล์แนบ, Job, Classify, ส่งต่อไป Workflow อื่น, Comparison, Extract) ถ้ายังไม่ตั้งค่า ระบบขึ้นหน้าต่าง "มีโหนดที่ยังไม่ได้ตั้งค่า" พร้อมรายชื่อโหนด และไม่ยอมบันทึกหรือเปิดใช้งาน โหนดตัวเริ่ม (Input) ไม่ต้องตั้งค่า',
        'ชื่อ Workflow ซ้ำกับของอื่นไม่ได้ (ไม่สนตัวพิมพ์เล็ก-ใหญ่) บันทึก Workflow ใหม่แล้วระบบพาไปหน้าแก้ไขของมัน',
        'สวิตช์เปิดใช้งานใช้ได้เมื่อบันทึกแล้ว (มีรหัส Workflow) เปิดหรือปิดแล้วแจ้งผล',
        'ประวัติการรัน: รายการรันแบ่งหน้า แสดงสถานะ (รอคิว / กำลังทำงาน / หยุดชั่วคราว / สำเร็จ / ผิดพลาด) วันเวลาและระยะเวลา กดขยายเพื่อดูข้อมูล Trigger และผลของแต่ละโหนดตามลำดับ (รอดำเนินการ / ในคิว / กำลังรัน / สำเร็จ / หยุดชั่วคราว / ผิดพลาด / ข้ามไป) พร้อม Input, Output และไทม์ไลน์'
      ] }
    ],
    notes: ['Workflow ที่ใช้กับงานเปรียบเทียบเอกสาร ต่อเป็น Job → Extract → Comparison (และส่งต่อไป Workflow อื่นได้) ส่วนโหนดอีเมล ตัวกรองและ Classify เป็นทางเลือกที่ต่อหน้า Job', 'ต้องมี Doc Type, Label Schema และ (ถ้าจะใช้) Rule Set ที่เปิดใช้งานก่อน จึงตั้งโหนดครบ', 'ลบ Doc Type, Label Schema หรือ Rule Set ที่ Workflow ใช้ ทำให้โหนดที่อ้างถึงขึ้นสถานะไม่สมบูรณ์ทันที', 'ชุด Shipment เริ่มต้น (หัวข้อ 6) ใช้ลำดับ Workflow แทนการต่อโหนด Workflow Connect ถ้าทีมมีชุดที่เปิดใช้งาน']
  },
  {
    n: '6', title: 'ชุด Shipment เริ่มต้น', route: '/shipment-setup',
    sets: [
      { h: 'เพื่ออะไร', items: [
        'กำหนดลำดับเวิร์กโฟลว์ของ Shipment ไว้ล่วงหน้าสำหรับทีมที่เลือก ใช้แทนการเชื่อมต่อ (connect) ด้วยโหนด Workflow Connect ในเวิร์กโฟลว์ เมื่อผู้ใช้ในทีมกด "สร้างรายการใหม่ (Shipment)" ระบบดึงลำดับงานย่อยจากชุดนี้มาให้ และล็อกไว้แก้ไม่ได้',
        'ระบบเรียกแต่ละชุดว่า "พรีเซ็ต" ในข้อความหลายจุด หน้าตั้งค่าใช้ชื่อ "ตั้งค่าชุด Shipment เริ่มต้น"'
      ] },
      { h: 'หน้ารายการ', items: [
        'ค้นหาตามชื่อพรีเซ็ต (หน่วงเล็กน้อยก่อนค้น) สลับมุมมองการ์ด/รายการ เรียงตามที่แก้ล่าสุดก่อน แสดงชื่อ ทีมที่ใช้งาน อัปเดตล่าสุด สถานะ และปุ่มจัดการ (แก้ไข ทำสำเนา ลบ)',
        'ถ้ายังไม่มีชุดเลย แสดง "ยังไม่มีชุด Shipment เริ่มต้น" ค้นแล้วไม่เจอแสดง "ไม่พบพรีเซ็ตที่ค้นหา"'
      ] },
      { h: 'กด "สร้างพรีเซ็ต" แล้วกรอกในลิ้นชัก', items: [
        'ชื่อพรีเซ็ต (บังคับ) เช่น Standard Import Process',
        'ทีมที่ใช้งาน (บังคับ เลือกได้หลายทีม) ทุกบัญชีในทีมที่เลือกจะใช้ชุดนี้อัตโนมัติเมื่อสร้างรายการใหม่ (รายชื่อทีมโหลดได้สูงสุด 100 ทีม)',
        'รายการเวิร์กโฟลว์ (บังคับ อย่างน้อย 1 ขั้น) เลือกเวิร์กโฟลว์และทีมที่ทำงานในเวิร์กโฟลว์นั้น ต้องเลือกครบทั้งสองจึงกดเพิ่มได้ ขั้นที่เพิ่มแล้วเรียงเป็น JOB-0001, JOB-0002, … ตามลำดับที่เพิ่ม ลบขั้นออกได้ ตัวเลือกเวิร์กโฟลว์แสดงเฉพาะที่เปิดใช้งานอยู่ (Active) จึงต้องเปิดเวิร์กโฟลว์ก่อน',
        'สวิตช์เปิดใช้งาน (เปิดเป็นค่าเริ่มต้นตอนสร้างใหม่) ปุ่มบันทึกกดได้เมื่อมีชื่อ อย่างน้อย 1 ทีม และอย่างน้อย 1 ขั้น',
        'แก้ไขเปิดลิ้นชักเดิมพร้อมค่าที่ตั้งไว้'
      ] },
      { h: 'ทำสำเนาและลบ', items: [
        'ทำสำเนา ได้ชุดชื่อ "สำเนาของ <ชื่อ>" ที่ทีมและลำดับเวิร์กโฟลว์เหมือนเดิม แต่ปิดการใช้งานไว้ ต้องเปิดเองจึงมีผล',
        'ลบ: ถ้าชุดเปิดใช้งานอยู่ ระบบเตือนว่าจะกระทบการสร้าง Shipment ใหม่ที่อ้างอิงชุดนี้ทันที ทุกกรณีลบแล้วกู้คืนไม่ได้'
      ] },
      { h: 'สิ่งที่ผู้ใช้เห็นตอนสร้าง Shipment', items: [
        'ระบบหาชุดที่เปิดใช้งาน มีลำดับเวิร์กโฟลว์ และกำหนดทีมของผู้ใช้ไว้ ถ้ามีชุดเดียวเลือกให้และล็อกช่องเลือก ถ้ามีหลายชุดเลือกชุดแรกในรายการให้ และผู้ใช้เปลี่ยนชุดหรือเลือก "กำหนดเอง (ไม่ใช้พรีเซ็ต)" ได้',
        'เมื่อใช้ชุด ขึ้นข้อความ "ใช้ชุด Shipment เริ่มต้น: <ชื่อ>" และรายการย่อยที่ล็อกไว้ ระบุเพียงชื่อ Shipment แล้วกดสร้างได้ (แต่ละขั้นมีเลขอ้างอิงตั้งต้น 0001, 0002, … ให้แล้ว และเห็นตัวอย่างเลข Job เต็มของแต่ละขั้น)',
        'ต่อแต่ละขั้น ระบบเติมจากโหนด Job ของเวิร์กโฟลว์นั้น: รูปแบบเลข Job (ส่วนก่อนและหลัง {ref} ตัวแปร {yyyy} แสดงเป็นปี พ.ศ.) และทีมที่รับผิดชอบ รายชื่อผู้รับผิดชอบดึงจากสมาชิกของทีม และเลือกผู้ใช้ปัจจุบันให้ถ้าเป็นสมาชิก',
        'กด "สร้าง SHIPMENT และรายการย่อย" ระบบสร้างเฉพาะงานแรก (ส่งชื่อ Shipment เลขที่ควบคุม Workflow ทีม ผู้รับผิดชอบ และรหัสชุด) แล้วเปิดหน้างานแรก ขั้นถัดไปในชุดขึ้นที่หน้ากลุ่มงานเป็น "ยังไม่ได้สร้าง · ยังเริ่มไม่ได้" และถูกสร้างตามลำดับ'
      ] },
      { h: 'ถ้าทีมไม่มีชุดที่ใช้ได้', items: [
        'ขึ้นข้อความ "ทีมนี้ยังไม่มีชุด SHIPMENT เริ่มต้น ให้ติดต่อแอดมินของทีมเพื่อช่วยตั้งค่าชุด Shipment ก่อน" ผู้ใช้ยังกำหนดลำดับงานย่อยเองได้ (กำหนดเอง) โดยเลือก Workflow ของแต่ละงานย่อย เพิ่ม ลบ และลากสลับลำดับได้',
        'โหมดกำหนดเอง ระบบตรวจว่าเวิร์กโฟลว์ที่ต่อกันส่งต่อกันได้ไหม โดยดูว่าเวิร์กโฟลว์ก่อนหน้ามีโหนด Workflow Connect ที่ชี้ไปเวิร์กโฟลว์ถัดไปหรือไม่ แสดงป้าย "สัมพันธ์กัน" หรือ "ไม่สัมพันธ์" ระหว่างขั้น และเตือน "ไม่สัมพันธ์กัน: A ไม่สามารถส่งต่อให้ B"'
      ] }
    ],
    notes: ['ต้องมีเวิร์กโฟลว์ที่เปิดใช้งานแล้วก่อน ไม่งั้นเลือกไม่ได้ (หัวข้อ 5)', 'ทีมที่เลือกในชุดคือทีมของผู้ใช้ที่สร้าง Shipment ถ้าผู้ใช้ไม่อยู่ในทีมใดของชุด จะไม่เห็นชุดนั้น', 'ชุดมีผลต่อ Shipment ที่สร้างหลังจากนั้น ส่วนหน้ากลุ่มงานของ Shipment เดิมใช้ชุดที่ผูกกับงานแรก (หรือชุดของทีมถ้าไม่ได้ผูก) เพื่อคำนวณขั้นที่ยังไม่ถูกสร้าง', 'ถ้าชุดและเวิร์กโฟลว์ต่างก็ต่อกันด้วย Workflow Connect ลำดับที่ใช้คือของชุด']
  },
  {
    n: '7', title: 'Master Data (ไม่บังคับ)', route: '/master-data',
    sets: [
      { h: 'เพื่ออะไร', items: [
        'ตารางข้อมูลหลักไว้ให้กฎเปรียบเทียบอ้างอิง ใช้กับวิธี Master Lookup ใน Rule Set ค่าที่อ่านจากเอกสารถูกเทียบกับคีย์ในตาราง แล้วได้ชื่อหลักเต็มกลับมา เช่นชื่อบริษัทที่ถูกต้อง'
      ] },
      { h: 'หน้ารายการ', items: [
        'การ์ดหรือรายการ (สลับมุมมองได้) แบ่งหน้า (หน้าละ 20) คอลัมน์: ชื่อตาราง, รหัส (Code), คำอธิบาย, จำนวนรายการ, การดำเนินการ คลิกแถวเพื่อเข้าไปจัดการ',
        'ถ้ายังไม่มีตาราง ขึ้น "ยังไม่มี Master Data — กดปุ่ม สร้าง Master Data เพื่อเริ่มต้น"',
        'ลบตารางจากรายการ ระบบถามยืนยัน และลบข้อมูลทั้งหมดในตารางนั้นด้วย'
      ] },
      { h: 'กด "สร้าง Master Data" แล้วกรอกในลิ้นชัก', items: [
        'ชื่อตาราง (บังคับ ไม่เกิน 120 ตัวอักษร) เช่น รายชื่อบริษัทลูกค้า',
        'รหัสตาราง ภาษาอังกฤษ (Table Code / ID) บังคับ ไม่เกิน 60 ตัวอักษร ใช้ได้เฉพาะตัวอักษรอังกฤษ ตัวเลข _ และ - และต้องขึ้นต้นด้วยตัวอักษร เช่น customer_master ใช้เป็น identifier ในกฎ Master Lookup เปลี่ยนภายหลังได้แต่ต้องไม่ซ้ำกับตารางอื่น (ซ้ำจะแจ้งที่ช่องรหัสว่ามีอยู่แล้ว)',
        'คำอธิบาย (ไม่บังคับ) อธิบายว่าตารางนี้ใช้สำหรับอะไร',
        'กด "สร้างและเปิดจัดการ" สร้างเสร็จแล้วระบบพาเข้าหน้าจัดการตารางนั้นเลย'
      ] },
      { h: 'หน้าจัดการตาราง', items: [
        'ปุ่มแก้ไขข้อมูลตาราง: ชื่อ (ไม่เกิน 200 ตัวอักษร) รหัสตาราง (ตัวอักษร ตัวเลข _ และ -) และคำอธิบาย ถ้ารหัสซ้ำกับตารางอื่นแจ้ง "รหัสตาราง (Table Code) นี้มีอยู่แล้ว"',
        'รายการในตาราง: ค้นหาด้วย "ชื่อหลักในระบบ" หรือ Matching Keys (หน่วงเล็กน้อยก่อนค้น) แบ่งหน้า (หน้าละ 50) ถ้ายังไม่มีรายการ ขึ้น "ยังไม่มีรายการ — กดปุ่ม เพิ่มรายการ เพื่อเริ่ม" ค้นแล้วไม่เจอขึ้น "ไม่พบรายการที่ตรงกับ …"',
        'เพิ่ม/แก้ไขรายการในลิ้นชัก: ชื่อหลักในระบบ (Full System Value / Target) บังคับ ไม่เกิน 500 ตัวอักษร เช่น บริษัท ไทยโลจิสติกส์ จำกัด และคีย์สำหรับจับคู่ (Matching Keys)',
        'Matching Keys พิมพ์แล้วกด Enter หรือเครื่องหมายจุลภาค (,) ใส่ได้หลายค่า (วางหลายค่าคั่นด้วย , ได้ ค่าซ้ำถูกข้าม) ควรใส่ชื่อย่อ อักษรย่อ คำที่มักสะกดผิด หรือชื่อเรียกย่อระดับเอกสาร กด Backspace ที่ช่องว่างเพื่อลบคีย์ล่าสุด หรือกดลบที่คีย์ รายการที่ไม่มีคีย์ขึ้น "— ยังไม่มี matching key —"',
        'ลบรายการ ระบบถามยืนยันตามชื่อหลักของรายการ'
      ] },
      { h: 'ใช้ใน Rule Set', items: [
        'ที่ Rule Set เลือกวิธี Master Lookup แล้วเลือกตาราง Master Data ที่ต้องการ (จำเป็น ไม่เลือกจะขึ้น "กรุณาเลือก Master Data Set") ตารางหลังเลือกแสดงเป็นป้ายใต้วิธีเทียบในตารางกฎ',
        'ผลตอนเปรียบเทียบ: พบ 1 ค่า จับคู่ให้อัตโนมัติและแสดงชื่อเต็ม พบหลายค่าหรือไม่พบเลย ขึ้นเป็น "รอตรวจสอบ"'
      ] }
    ],
    notes: ['ใช้เฉพาะเมื่อกฎมีวิธี Master Lookup ถ้าไม่มี ข้ามหัวข้อนี้ได้', 'รหัสตารางคือสิ่งที่กฎใช้อ้างอิง ตั้งให้สั้น คงที่ และสื่อความหมาย', 'ควรเพิ่มคีย์ที่เป็นชื่อย่อและคำสะกดผิดที่เจอจริงในเอกสาร เพื่อให้พบ 1 ค่า แทนที่จะตกไป "รอตรวจสอบ"', 'ลบตารางจะลบข้อมูลทั้งหมดในตารางนั้นด้วย ก่อนลบควรตรวจว่ากฎใน Rule Set ไม่ได้ใช้ตารางนั้นอยู่ (ในโค้ดไม่เห็นการเตือนเรื่องนี้)']
  }
];

const AdminFlowPage: React.FC = () => (
  <>
    <Hero
      eyebrow="Data Comparison · Admin"
      title="Admin flow: ตั้งค่าระบบก่อนใช้งาน"
      lead="สิ่งที่ผู้ดูแลระบบต้องตั้งก่อนที่ผู้ใช้จะสร้าง Shipment ได้ เริ่มจากประเภทเอกสาร (Doc Type) ชื่อกลาง (Dataset) สคีมา (Label Schema) ชุดกฎเปรียบเทียบ (Rule Set) เวิร์กโฟลว์ ไปจนถึงชุด Shipment เริ่มต้น ข้อมูลตรงกับเว็บจริง แต่ยังไม่มีภาพหน้าจอ"
      sources={['/doc-type-settings', '/comparison-rules', '/workflow-designer', '/shipment-setup', '/master-data']}
    />

    <section>
      <SectionTitle title="ความเชื่อมโยงของสิ่งที่ต้องตั้ง" subtitle="ลูกศรบอกว่าสิ่งที่ตั้งไว้ถูกนำไปใช้ที่ไหน เลขในกล่องคือลำดับที่แนะนำให้ตั้ง" />
      <DiagramFigure svg={adminFlowSvg} className="mb-6">
        ต้นฉบับ <code className="font-mono">docs/diagrams/admin-flow.html</code>
      </DiagramFigure>
    </section>

    <section>
      <SectionTitle title="ลำดับที่แนะนำ" subtitle="เรียงตามสิ่งที่ต้องมีก่อน Rule Set จะใส่ในโหนด Comparison หรือไม่ใส่ก็ได้ ส่วน Dataset และ Master Data ตั้งเมื่อต้องใช้" />
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="px-4 py-2.5 w-12">#</th>
              <th className="px-4 py-2.5 w-[170px]">สิ่งที่ตั้ง</th>
              <th className="px-4 py-2.5 w-[220px]">หน้าที่ตั้ง</th>
              <th className="px-4 py-2.5">ต้องมีก่อน</th>
              <th className="px-4 py-2.5">ตั้งอะไร</th>
              <th className="px-4 py-2.5">ถูกนำไปใช้ที่</th>
            </tr>
          </thead>
          <tbody>
            {ADMIN_ORDER.map(r => (
              <tr key={r.n} className="border-t border-slate-100 align-top">
                <td className="px-4 py-2.5 font-mono font-bold text-[#1f5df9]">{r.n}</td>
                <td className="px-4 py-2.5 font-bold" style={{ color: NAVY }}>{r.name}</td>
                <td className="px-4 py-2.5"><code className="font-mono text-[11px] text-slate-500">{r.url}</code></td>
                <td className="px-4 py-2.5 text-slate-600 font-medium leading-relaxed">{r.needs}</td>
                <td className="px-4 py-2.5 text-slate-600 font-medium leading-relaxed">{r.sets}</td>
                <td className="px-4 py-2.5 text-slate-600 font-medium leading-relaxed">{r.usedBy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    {ADMIN_TOPICS.map(t => (
      <section key={t.n}>
        <SectionTitle title={`${t.n}. ${t.title}`} subtitle={t.route} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-5 flex flex-col gap-4">
            {t.sets.map(g => (
              <div key={g.h}>
                <h3 className="text-sm font-black" style={{ color: NAVY }}>{g.h}</h3>
                <ul className="mt-2 flex flex-col gap-1.5">
                  {g.items.map(it => (
                    <li key={it} className="flex gap-2 text-[13px] text-slate-600 font-medium leading-relaxed">
                      <ChevronRight size={14} className="shrink-0 mt-1 text-[#1f5df9]" />
                      <span>{it}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
            <h3 className="text-sm font-black" style={{ color: NAVY }}>ข้อควรรู้</h3>
            <ul className="mt-2 flex flex-col gap-2">
              {t.notes.map(n => (
                <li key={n} className="flex gap-2 text-[13px] text-slate-600 font-medium leading-relaxed">
                  <Info size={14} className="shrink-0 mt-1 text-slate-400" />
                  <span>{n}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    ))}
  </>
);

// ---- change logs (read live from GitHub) ---------------------------------------------------------

const REPO = 'nui-github/BizX_Ideation_Angular';
const LOG_PAGE_SIZE = 50;

interface LogCommit { sha: string; title: string; at: Date; author: string; url: string }

const dayLabel = (d: Date) => d.toLocaleDateString('th-TH-u-ca-gregory', { day: 'numeric', month: 'long', year: 'numeric' });
const timeLabel = (d: Date) => d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', hour12: false });

const ChangeLogsPage: React.FC = () => {
  const [commits, setCommits] = useState<LogCommit[]>([]);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [more, setMore] = useState(true);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true); setError('');
    fetch(`https://api.github.com/repos/${REPO}/commits?sha=main&per_page=${LOG_PAGE_SIZE}&page=${page}`, { headers: { Accept: 'application/vnd.github+json' } })
      .then(r => { if (!r.ok) throw new Error(r.status === 403 ? 'rate' : String(r.status)); return r.json(); })
      .then((rows: any[]) => {
        if (cancelled) return;
        const next: LogCommit[] = rows.map(r => ({
          sha: r.sha,
          title: String(r.commit?.message || '').split('\n')[0],
          at: new Date(r.commit?.author?.date || r.commit?.committer?.date),
          author: r.author?.login || r.commit?.author?.name || '',
          url: r.html_url
        }));
        // GitHub returns newest first; keep that order and drop anything already shown.
        setCommits(prev => [...prev, ...next.filter(n => !prev.some(p => p.sha === n.sha))]);
        setMore(rows.length === LOG_PAGE_SIZE);
      })
      .catch(e => { if (!cancelled) setError(e.message === 'rate' ? 'GitHub จำกัดจำนวนครั้งที่ดึงข้อมูล ลองใหม่อีกครั้งในอีกสักครู่' : 'ดึงรายการจาก GitHub ไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่'); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [page, retry]);

  // Group by day, newest day first (the list is already newest first).
  const days: { label: string; items: LogCommit[] }[] = [];
  commits.forEach(c => {
    const label = dayLabel(c.at);
    const last = days[days.length - 1];
    if (last && last.label === label) last.items.push(c); else days.push({ label, items: [c] });
  });

  return (
    <>
      <Hero
        eyebrow="โปรเจกต์ · Change logs"
        title="Change logs"
        lead="รายการแก้ไขของ prototype เรียงจากล่าสุดไปเก่าสุด อ่านสดจากประวัติ commit บน GitHub (branch main) กดที่รหัสเพื่อดูรายละเอียดการแก้"
        sources={[`github.com/${REPO}`]}
      />
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <SectionTitle title="รายการแก้ไข" subtitle={commits.length ? `แสดง ${commits.length} รายการล่าสุด` : undefined} />
          <a href={`https://github.com/${REPO}/commits/main`} target="_blank" rel="noreferrer" className="text-[13px] font-bold text-[#1f5df9] hover:underline inline-flex items-center gap-1">
            ดูทั้งหมดบน GitHub <ExternalLink size={12} />
          </a>
        </div>

        <div className="flex flex-col gap-6">
          {days.map(day => (
            <div key={day.label}>
              <h3 className="text-[13px] font-black text-slate-500 tracking-wide mb-2">{day.label}</h3>
              <ul className="rounded-xl bg-white border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
                {day.items.map(c => (
                  <li key={c.sha} className="flex items-start gap-3 px-4 py-3">
                    <GitCommitHorizontal size={16} className="text-[#1f5df9] mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold leading-snug" style={{ color: NAVY }}>{c.title}</p>
                      <p className="text-[11px] font-medium text-slate-400 mt-0.5">{timeLabel(c.at)}{c.author ? ` · ${c.author}` : ''}</p>
                    </div>
                    <a href={c.url} target="_blank" rel="noreferrer" className="font-mono text-[11px] px-2 py-1 rounded-[6px] bg-slate-100 border border-slate-200 text-slate-500 hover:text-[#1f5df9] hover:bg-blue-50 shrink-0">{c.sha.slice(0, 7)}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {loading && <p className="mt-4 text-sm font-medium text-slate-500 inline-flex items-center gap-2"><Loader2 size={14} className="animate-spin" /> กำลังดึงรายการจาก GitHub…</p>}
        {error && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700 flex flex-wrap items-center gap-3">
            <span>{error}</span>
            <button type="button" onClick={() => setRetry(n => n + 1)} className="font-bold underline">ลองอีกครั้ง</button>
          </div>
        )}
        {!loading && !error && more && commits.length > 0 && (
          <button type="button" onClick={() => setPage(p => p + 1)} className="mt-5 px-4 py-2 rounded-[6px] border border-slate-300 bg-white text-[13px] font-bold text-slate-600 hover:border-[#1f5df9] hover:text-[#1f5df9] transition-colors">โหลดรายการที่เก่ากว่า</button>
        )}
        {!loading && !error && !more && commits.length > 0 && <p className="mt-4 text-[13px] font-medium text-slate-400">ถึงรายการแรกสุดแล้ว</p>}
      </section>
    </>
  );
};

// ---- design system -----------------------------------------------------------------------------

const FONT_BRAND = "'IBM Plex Sans Thai', sans-serif";

const SWATCHES: { name: string; hex: string; use: string; dark?: boolean; line?: boolean }[] = [
  { name: 'Primary', hex: '#1f5df9', use: 'ปุ่มหลัก ลิงก์ เมนูที่เลือก สวิตช์ที่เปิด', dark: true },
  { name: 'Primary hover', hex: '#104be3', use: 'ปุ่มหลักตอนเอาเมาส์ชี้', dark: true },
  { name: 'Primary tint', hex: '#e6edfe', use: 'พื้นของแถวหรือป้ายที่เลือกอยู่' },
  { name: 'Navy', hex: '#010136', use: 'หัวข้อและข้อความเน้น', dark: true },
  { name: 'Text muted', hex: '#6b707b', use: 'คำอธิบาย ข้อความรอง' },
  { name: 'Success', hex: '#52c41a', use: 'ตรงกัน ผ่าน สำเร็จ' },
  { name: 'Warning', hex: '#faad14', use: 'รอตรวจสอบ ต้องระวัง' },
  { name: 'Error', hex: '#ff4d4f', use: 'ไม่ตรงกัน ผิดพลาด' }
];

const ICON_SAMPLES: { name: string; icon: React.ElementType }[] = [
  { name: 'Search', icon: Search }, { name: 'Plus', icon: Plus }, { name: 'Pencil', icon: Pencil }, { name: 'Trash2', icon: Trash2 },
  { name: 'Upload', icon: Upload }, { name: 'Download', icon: Download }, { name: 'FileText', icon: FileText }, { name: 'Settings', icon: Settings },
  { name: 'Check', icon: Check }, { name: 'X', icon: X }, { name: 'AlertTriangle', icon: AlertTriangle }, { name: 'Bell', icon: Bell }
];

const COMPONENT_MAP: { zorro: string; antd: string; use: string }[] = [
  { zorro: 'nz-button', antd: 'Button', use: 'ปุ่ม (หลัก / รอง / ขอบ / ข้อความ)' },
  { zorro: 'nz-table', antd: 'Table', use: 'ตารางรายการ แบ่งหน้า เรียงลำดับ' },
  { zorro: 'nz-modal', antd: 'Modal', use: 'หน้าต่างยืนยันและฟอร์มสั้น' },
  { zorro: 'nz-drawer', antd: 'Drawer', use: 'ลิ้นชักตั้งค่าด้านข้าง' },
  { zorro: 'nz-select / nz-input', antd: 'Select / Input', use: 'ช่องเลือกและช่องกรอก' },
  { zorro: 'nz-tag / nz-badge', antd: 'Tag / Badge', use: 'ป้ายสถานะและตัวเลข' },
  { zorro: 'nz-message / nz-notification', antd: 'message / notification', use: 'แจ้งผลชั่วคราวมุมบนขวา' }
];

const DsCard: React.FC<{ icon: React.ElementType; title: string; children: React.ReactNode }> = ({ icon: Icon, title, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <div className="flex items-center gap-2 text-[13px] font-black" style={{ color: NAVY }}><Icon size={15} className="text-[#1f5df9]" /> {title}</div>
    <div className="mt-3 text-[13px] text-slate-600 font-medium leading-relaxed">{children}</div>
  </div>
);

const FIGMA_URL = 'https://www.figma.com/design/7zqiRCcGzBg9K2X6oYBwI6/-BizX--Design-System?m=auto&t=P6qhIG5u3I1gp4B0-1';

const DS_THEME = { token: { colorPrimary: '#1f5df9', borderRadius: 4, fontFamily: FONT_BRAND, colorText: '#010136' } };

const DsDemo: React.FC<{ title: string; hint?: string; children: React.ReactNode }> = ({ title, hint, children }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-5">
    <div className="text-[13px] font-black" style={{ color: NAVY }}>{title}</div>
    {hint && <div className="text-[12px] text-slate-400 font-medium mt-0.5">{hint}</div>}
    <div className="mt-4 flex flex-wrap items-center gap-3">{children}</div>
  </div>
);

const DS_TABLE_ROWS = [
  { key: '1', field: 'Invoice No.', main: 'INV-2026-0042', other: 'INV-2026-0042', result: 'MATCH' },
  { key: '2', field: 'Total Amount', main: '12,500.00', other: '12,050.00', result: 'MISMATCH' },
  { key: '3', field: 'Consignee', main: 'ABC Trading Co.', other: 'ABC Trading', result: 'PENDING_REVIEW' }
];
const RESULT_TAG: Record<string, { color: string; text: string }> = {
  MATCH: { color: 'success', text: 'ตรงกัน' },
  MISMATCH: { color: 'error', text: 'ไม่ตรงกัน' },
  PENDING_REVIEW: { color: 'warning', text: 'รอตรวจสอบ' }
};

// Real Ant Design components, themed the way the prototype does it (primary #1f5df9, 4px radius, IBM Plex Sans Thai).
const DsComponents: React.FC = () => {
  const [modalOpen, setModalOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [msg, msgCtx] = amessage.useMessage();
  const [noti, notiCtx] = anotification.useNotification();
  return (
    <ConfigProvider theme={DS_THEME}>
      {msgCtx}{notiCtx}
      <div className="grid md:grid-cols-2 gap-4" style={{ fontFamily: FONT_BRAND }}>
        <DsDemo title="Button" hint="ปุ่มหลัก 1 ปุ่มต่อพื้นที่ ที่เหลือใช้ปุ่มรอง">
          <AButton type="primary" icon={<Plus size={14} />}>สร้างรายการใหม่</AButton>
          <AButton>ยกเลิก</AButton>
          <AButton type="dashed" icon={<Upload size={14} />}>อัปโหลดไฟล์</AButton>
          <AButton type="text" icon={<Download size={14} />}>ดาวน์โหลด</AButton>
          <AButton danger icon={<Trash2 size={14} />}>ลบ</AButton>
          <AButton type="primary" loading>กำลังบันทึก</AButton>
          <AButton type="primary" disabled>กดไม่ได้</AButton>
        </DsDemo>

        <DsDemo title="Input / Select" hint="สูง 32 px มุมโค้ง 4 px">
          <AInput prefix={<Search size={14} className="text-slate-400" />} placeholder="ค้นหา Shipment" style={{ width: 200 }} />
          <ASelect defaultValue="inv" style={{ width: 180 }} options={[{ value: 'inv', label: 'Invoice' }, { value: 'pl', label: 'Packing List' }, { value: 'bl', label: 'Bill of Lading' }]} />
          <AInput status="error" defaultValue="CN-TH-2026" style={{ width: 200 }} />
          <AInput disabled placeholder="แก้ไม่ได้" style={{ width: 200 }} />
        </DsDemo>

        <DsDemo title="Switch / Checkbox / Radio">
          <ASwitch defaultChecked />
          <ASwitch />
          <ACheckbox defaultChecked>เริ่ม OCR ทันที</ACheckbox>
          <ACheckbox>ทับชุดเดิม</ACheckbox>
          <ARadio.Group defaultValue="a">
            <ARadio value="a">ทับชุดเดิม</ARadio>
            <ARadio value="b">รวมกับชุดเดิม</ARadio>
          </ARadio.Group>
        </DsDemo>

        <DsDemo title="Tag" hint="ป้ายสถานะ สีตามความหมาย">
          <ATag color="success">ตรงกัน</ATag>
          <ATag color="error">ไม่ตรงกัน</ATag>
          <ATag color="warning">รอตรวจสอบ</ATag>
          <ATag color="processing">กำลังอ่านไฟล์</ATag>
          <ATag>ยังไม่มีไฟล์</ATag>
          <ATag color="blue">Main</ATag>
        </DsDemo>

        <DsDemo title="Alert" hint="แถบแจ้งในหน้า">
          <div className="flex flex-col gap-2 w-full">
            <AAlert type="info" showIcon title="กำลังอ่านเอกสารอีก 2 ฉบับ ผลจะอัปเดตเองเมื่อครบ" />
            <AAlert type="warning" showIcon title="Invoice ยังไม่ถูกตรวจ — ไม่พบค่าให้เทียบ" />
            <AAlert type="error" showIcon title="Extract ไม่สำเร็จ: ไฟล์เสียหาย" />
          </div>
        </DsDemo>

        <DsDemo title="Tabs">
          <div className="w-full">
            <ATabs defaultActiveKey="1" items={[{ key: '1', label: 'ข้อมูลทั่วไป', children: <span className="text-[13px] text-slate-500">เนื้อหาแท็บแรก</span> }, { key: '2', label: 'เอกสาร', children: <span className="text-[13px] text-slate-500">เนื้อหาแท็บเอกสาร</span> }, { key: '3', label: 'ประวัติ', children: <span className="text-[13px] text-slate-500">เนื้อหาแท็บประวัติ</span> }]} />
          </div>
        </DsDemo>

        <div className="md:col-span-2">
          <DsDemo title="Table" hint="ตารางเปรียบเทียบ ตัวหนังสือชิดซ้าย ป้ายสถานะท้ายแถว">
            <div className="w-full">
              <ATable
                size="small"
                pagination={false}
                dataSource={DS_TABLE_ROWS}
                columns={[
                  { title: 'ฟิลด์', dataIndex: 'field' },
                  { title: 'เอกสารหลัก', dataIndex: 'main' },
                  { title: 'Packing List', dataIndex: 'other' },
                  { title: 'ผล', dataIndex: 'result', render: (r: string) => <ATag color={RESULT_TAG[r].color} style={{ marginInlineEnd: 0 }}>{RESULT_TAG[r].text}</ATag> }
                ]}
              />
            </div>
          </DsDemo>
        </div>

        <div className="md:col-span-2">
          <DsDemo title="Modal / Drawer / Message / Notification" hint="กดเพื่อลองของจริง">
            <AButton onClick={() => setModalOpen(true)}>เปิด Modal</AButton>
            <AButton onClick={() => setDrawerOpen(true)}>เปิด Drawer</AButton>
            <AButton onClick={() => msg.success('บันทึกเรียบร้อย')}>Message</AButton>
            <AButton onClick={() => noti.warning({ title: 'มีฟิลด์ไม่ตรง 3 รายการ', description: 'ตรวจสอบแล้วกด "ยืนยันใช้ค่านี้" หรือแก้ไขค่า', placement: 'topRight' })}>Notification</AButton>
          </DsDemo>
        </div>
      </div>

      <AModal open={modalOpen} title="ยืนยันการลบ" okText="ลบ" cancelText="ยกเลิก" okButtonProps={{ danger: true }} onOk={() => setModalOpen(false)} onCancel={() => setModalOpen(false)}>
        <p className="text-[14px]">ลบแล้วกู้คืนไม่ได้ ต้องการลบรายการนี้ใช่หรือไม่</p>
      </AModal>
      <ADrawer open={drawerOpen} title="ตั้งค่า" size={420} onClose={() => setDrawerOpen(false)} footer={<div className="flex justify-end gap-2"><AButton onClick={() => setDrawerOpen(false)}>ยกเลิก</AButton><AButton type="primary" onClick={() => setDrawerOpen(false)}>บันทึก</AButton></div>}>
        <div className="flex flex-col gap-3">
          <div><div className="text-[12px] font-bold text-slate-500 mb-1">ชื่อ</div><AInput placeholder="ชื่อรายการ" /></div>
          <div><div className="text-[12px] font-bold text-slate-500 mb-1">ประเภท</div><ASelect style={{ width: '100%' }} defaultValue="inv" options={[{ value: 'inv', label: 'Invoice' }, { value: 'pl', label: 'Packing List' }]} /></div>
        </div>
      </ADrawer>
    </ConfigProvider>
  );
};

const DesignSystemPage: React.FC = () => (
  <>
    <Hero
      eyebrow="Design system · สำหรับ Designer / Dev"
      title="Design system ของ BizX"
      lead="ชุดสไตล์ที่ต้นแบบใช้ ยึดตามเว็บ UAT ทั้งหมด เพื่อให้หน้าที่ออกแบบในต้นแบบเอาไปสร้างบนเว็บจริงได้ตรงกัน ไม่ต้องแปลงหน้าตาใหม่"
      sources={['prototype/index.html', 'prototype/components/*', 'UAT: main-*.js (ng-zorro config)']}
    />

    <a
      href={FIGMA_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="-mt-6 rounded-xl border border-slate-200 bg-white px-5 py-4 flex items-center gap-4 hover:border-[#1f5df9] hover:bg-blue-50/40 transition-colors group"
    >
      <span className="w-9 h-9 rounded-lg bg-blue-50 text-[#1f5df9] flex items-center justify-center shrink-0"><Palette size={18} /></span>
      <span className="flex-1 min-w-0">
        <span className="block text-[14px] font-black" style={{ color: NAVY }}>ไฟล์ Design system บน Figma</span>
        <span className="block text-[12px] font-medium text-slate-500 mt-0.5">[BizX] Design System — ดูคอมโพเนนต์ สี และตัวอักษรต้นฉบับ</span>
      </span>
      <span className="inline-flex items-center gap-1 text-[13px] font-bold text-[#1f5df9] shrink-0">เปิดใน Figma <ExternalLink size={13} /></span>
    </a>

    <section>
      <SectionTitle title="ภาพรวม" subtitle="เว็บ UAT ทำด้วย Angular ใช้ ng-zorro (Ant Design เวอร์ชัน Angular) ส่วนต้นแบบนี้ทำด้วย React ใช้ Ant Design ตัวเดียวกัน หน้าตาและชื่อคอมโพเนนต์จึงเทียบกันได้ตรงๆ" />
      <div className="grid md:grid-cols-3 gap-4">
        <DsCard icon={Palette} title="Font">
          <div className="text-[22px] font-bold leading-tight" style={{ fontFamily: FONT_BRAND, color: NAVY }}>IBM Plex Sans Thai</div>
          <p className="mt-2">ใช้ฟอนต์เดียวทั้งระบบ รวมถึงคอมโพเนนต์ Ant Design ทุกตัว น้ำหนัก 400–700 ส่วนโค้ดและเลขอ้างอิงใช้ฟอนต์ monospace</p>
        </DsCard>
        <DsCard icon={Settings} title="คอมโพเนนต์">
          <div className="text-[22px] font-bold leading-tight" style={{ color: NAVY }}>ng-zorro · Ant Design</div>
          <p className="mt-2">ใช้คอมโพเนนต์สำเร็จรูปก่อน ปรับเฉพาะสีหลักกับมุมโค้ง ไม่เขียนคอมโพเนนต์ใหม่ถ้าของเดิมใช้ได้</p>
        </DsCard>
        <DsCard icon={Upload} title="ไอคอน">
          <div className="text-[22px] font-bold leading-tight" style={{ color: NAVY }}>Lucide</div>
          <p className="mt-2">ไอคอนเส้นบาง ชุดเดียวทั้งระบบ UAT ใช้ lucide-angular ต้นแบบใช้ lucide-react ชื่อไอคอนเหมือนกัน</p>
        </DsCard>
      </div>
    </section>

    <section>
      <SectionTitle title="ฟอนต์" subtitle="IBM Plex Sans Thai ทั้งภาษาไทยและอังกฤษ" />
      <div className="rounded-xl border border-slate-200 bg-white p-6 grid md:grid-cols-[1.2fr_1fr] gap-6">
        <div style={{ fontFamily: FONT_BRAND, color: NAVY }}>
          <div className="text-[28px] font-bold leading-snug">เปรียบเทียบข้อมูลเอกสาร</div>
          <div className="text-[20px] font-semibold mt-1">Shipment CN-TH-2026-80942</div>
          <div className="text-[14px] font-medium mt-2 text-slate-600">ตัวอย่างข้อความปกติ 14 px อ่านง่ายทั้งไทยและ English 0123456789</div>
        </div>
        <table className="w-full text-[12px]">
          <tbody>
            {[
              ['หัวข้อหน้า', '24–28 px', 700],
              ['หัวข้อส่วน', '16–20 px', 600],
              ['ข้อความทั่วไป', '14 px', 400],
              ['ข้อความรอง / ป้าย', '12 px', 500]
            ].map(([n, sz, w]) => (
              <tr key={n as string} className="border-t border-slate-100 first:border-0">
                <td className="py-2 font-bold" style={{ color: NAVY, fontFamily: FONT_BRAND, fontWeight: w as number }}>{n}</td>
                <td className="py-2 text-slate-500 font-mono">{sz}</td>
                <td className="py-2 text-slate-400 font-mono text-right">{w}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>

    <section>
      <SectionTitle title="ไอคอน" subtitle="Lucide เส้นบาง ขนาดมาตรฐาน 14–16 px สีตามข้อความรอบข้าง ไม่ใช้ไอคอนจากชุดอื่นปนกัน" />
      <div className="rounded-xl border border-slate-200 bg-white p-5 grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
        {ICON_SAMPLES.map(({ name, icon: Icon }) => (
          <div key={name} className="flex flex-col items-center gap-2 rounded-lg border border-slate-100 py-4">
            <Icon size={20} style={{ color: NAVY }} strokeWidth={2} />
            <code className="text-[11px] font-mono text-slate-500">{name}</code>
          </div>
        ))}
      </div>
    </section>

    <section>
      <SectionTitle title="สี" subtitle="สีหลักตรงกับที่ตั้งไว้ในเว็บ UAT (primaryColor #1f5df9) สีสถานะใช้ชุดเดียวกับ Ant Design" />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {SWATCHES.map(c => (
          <div key={c.hex} className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="h-16 flex items-end p-2" style={{ backgroundColor: c.hex }}>
              <code className="text-[11px] font-mono font-bold" style={{ color: c.dark ? '#fff' : NAVY }}>{c.hex}</code>
            </div>
            <div className="p-3">
              <div className="text-[13px] font-black" style={{ color: NAVY }}>{c.name}</div>
              <div className="text-[12px] text-slate-500 font-medium mt-0.5 leading-snug">{c.use}</div>
            </div>
          </div>
        ))}
      </div>
    </section>

    <section>
      <SectionTitle title="รูปร่างและการวางตัว" subtitle="ค่าที่ต้นแบบตั้งทับ Ant Design ไว้ให้ตรงกับเว็บจริง" />
      <div className="grid md:grid-cols-2 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-[13px] font-black mb-3" style={{ color: NAVY }}>มุมโค้ง</div>
          <div className="flex items-center gap-4 flex-wrap">
            {[['ปุ่ม', '4 px', <button key="b" className="px-4 py-1.5 text-[13px] font-bold text-white bg-[#1f5df9]" style={{ borderRadius: 4 }}>บันทึก</button>],
              ['ช่องกรอก', '4 px', <span key="i" className="inline-block w-28 px-3 py-1.5 text-[13px] text-slate-400 border border-slate-300 bg-white" style={{ borderRadius: 4 }}>ค้นหา…</span>],
              ['การ์ด', '8 px', <span key="c" className="inline-block px-4 py-1.5 text-[13px] font-bold border border-slate-200 bg-white" style={{ borderRadius: 8, color: NAVY }}>การ์ด</span>],
              ['ป้ายสถานะ', 'เม็ดยา', <span key="t" className="inline-block px-3 py-0.5 text-[12px] font-bold text-[#1f5df9] bg-[#e6edfe]" style={{ borderRadius: 999 }}>ตรงกัน</span>]
            ].map(([n, r, el]) => (
              <div key={n as string} className="flex flex-col items-start gap-1.5">
                {el as React.ReactNode}
                <span className="text-[11px] text-slate-500 font-medium">{n as string} <code className="font-mono text-slate-400">{r as string}</code></span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="text-[13px] font-black mb-3" style={{ color: NAVY }}>แจ้งผลและภาษา</div>
          <ul className="flex flex-col gap-2 text-[13px] text-slate-600 font-medium leading-relaxed list-disc pl-5">
            <li>message และ notification โผล่ห่างขอบบน 24 px, notification อยู่มุมบนขวา, ซ้อนได้สูงสุด 3 อัน</li>
            <li>ภาษาของคอมโพเนนต์ตั้งเป็นไทย (th-TH)</li>
            <li>สวิตช์ที่เปิดใช้สีหลัก #1f5df9 ตอนชี้เป็น #104be3</li>
          </ul>
        </div>
      </div>
    </section>

    <section>
      <SectionTitle title="ตัวอย่างคอมโพเนนต์" subtitle="คอมโพเนนต์ Ant Design จริงที่ตั้งสีหลัก มุมโค้ง และฟอนต์ตามต้นแบบ กดลองได้เลย" />
      <DsComponents />
    </section>

    <section>
      <SectionTitle title="ng-zorro กับ Ant Design" subtitle="ออกแบบด้วยชื่อคอมโพเนนต์ฝั่ง Ant Design ได้เลย Dev นำไปใช้ฝั่ง ng-zorro ตามตารางนี้" />
      <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
        <table className="w-full text-left text-[13px]">
          <thead>
            <tr className="bg-slate-50 text-[11px] font-black uppercase tracking-wider text-slate-400">
              <th className="px-4 py-2.5 w-[240px]">เว็บ UAT (ng-zorro)</th>
              <th className="px-4 py-2.5 w-[200px]">ต้นแบบ (Ant Design)</th>
              <th className="px-4 py-2.5">ใช้ทำอะไร</th>
            </tr>
          </thead>
          <tbody>
            {COMPONENT_MAP.map(r => (
              <tr key={r.zorro} className="border-t border-slate-100 align-top">
                <td className="px-4 py-2.5"><code className="font-mono text-[12px] font-bold text-[#1f5df9]">{r.zorro}</code></td>
                <td className="px-4 py-2.5"><code className="font-mono text-[12px] font-bold" style={{ color: NAVY }}>{r.antd}</code></td>
                <td className="px-4 py-2.5 text-slate-600 font-medium">{r.use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[12px] text-slate-400 font-medium leading-relaxed max-w-3xl">ที่มา: สีหลัก ไอคอน และค่าแจ้งผลอ่านจากชุดโค้ดของเว็บ UAT ส่วนฟอนต์ มุมโค้ง และสีอื่นมาจากไฟล์ตั้งค่าของต้นแบบ (prototype/index.html) ที่ทำให้ตรงกับ UAT</p>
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
            {PAGES.map((p, i) => {
              const active = page === p.id;
              const Icon = p.icon;
              return (
                <React.Fragment key={p.id}>
                {(i === 0 || PAGES[i - 1].group !== p.group) && (
                  <div className={`px-3 mb-1 flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-400 ${i === 0 ? '' : 'mt-4'}`}>
                    {p.group === GROUP ? <ArrowLeftRight size={12} /> : <History size={12} />} {p.group}
                  </div>
                )}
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
                </React.Fragment>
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
          {page === 'system-flow' ? <SystemFlowPage /> : page === 'user-flow' ? <UserFlowPage /> : page === 'admin-flow' ? <AdminFlowPage /> : page === 'design-system' ? <DesignSystemPage /> : <ChangeLogsPage />}
        </main>
      </div>
    </div>
  );
};
