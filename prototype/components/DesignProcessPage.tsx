import React, { useEffect, useState } from 'react';
import designLoopSvg from './design-process/design-loop.svg?raw';
import devHandoffSvg from './design-process/dev-handoff.svg?raw';
import toolsSvg from './design-process/tools.svg?raw';
import poLoopSvg from './design-process/po-loop.svg?raw';
import benefitsSvg from './design-process/benefits.svg?raw';
import { DiagramFigure } from './design-process/DiagramFigure';
import {
  Target, MousePointerClick, MessagesSquare, Hammer, ScanEye, GitCommitHorizontal,
  Copy, Check, X, Users, ListChecks, AlertTriangle, BookOpen, Layers, Sparkles, Lightbulb, ArrowRight, TrendingUp, ExternalLink
} from 'lucide-react';

// Standalone page, served at /design-process (see index.tsx). It is deliberately not linked from
// the app's menu — open the URL directly. Describes how this prototype is designed by "vibe coding"
// with Claude, using what actually happened on this project as the examples.

const PRIMARY = '#1f5df9';
const NAVY = '#010136';

const SECTIONS = [
  { id: 'benefits', label: 'Benefit' },
  { id: 'principles', label: 'แนวทางหลัก 5 ข้อ' },
  { id: 'roles', label: 'บทบาท' },
  { id: 'loop', label: 'วงจรทำงาน' },
  { id: 'prompts', label: 'วิธีสั่งงาน' },
  { id: 'tools', label: 'เครื่องมือ' },
  { id: 'mock', label: 'Mock data' },
  { id: 'copy', label: 'ภาษาในหน้าจอ' },
  { id: 'gates', label: 'เช็กลิสต์' },
  { id: 'case', label: 'ตัวอย่างจริง' },
  { id: 'lessons', label: 'ข้อควรระวัง' },
  { id: 'stakeholders', label: 'PO & ลูกค้า' },
  { id: 'handoff', label: 'ส่งต่อทีม dev' }
];

const BENEFITS = [
  {
    who: 'Designer',
    points: [
      'ทำไอเดียให้เป็นหน้าจอที่กดใช้ได้เองในรอบเดียว ไม่ต้องรอใคร',
      'ลองได้หลายแบบเร็ว แล้วเลือกจากของที่เห็นจริง',
      'ไม่ต้องเขียนโค้ด ใช้เวลาไปกับการคิดขั้นตอนและคำที่ผู้ใช้เข้าใจ',
      'มี Claude ช่วยเช็กกรณีแปลก ๆ คำ และคำอธิบายก่อนส่งรีวิว'
    ]
  },
  {
    who: 'PO',
    points: [
      'เห็นของจริงที่กดได้ แทนภาพนิ่งหรือเอกสารยาว ๆ เช็กได้ง่ายว่าตรงที่ต้องการหรือไม่',
      'ขอแก้แล้วเห็นผลเลย ตกลงกันได้ในไม่กี่รอบ',
      'ย้อนดูได้ว่าตัดสินใจอะไรไว้ จากประวัติการแก้และเอกสาร'
    ]
  },
  {
    who: 'ลูกค้า',
    points: [
      'ลองกดใช้เองก่อนที่ระบบจะถูกสร้างจริง',
      'บอกความเห็นได้ง่าย เพราะเห็นและกดเอง ไม่ต้องจินตนาการจากคำอธิบาย',
      'คำและขั้นตอนเข้าใจง่าย เพราะผ่านการรีวิวมาหลายรอบ'
    ]
  },
  {
    who: 'ทีม dev',
    points: [
      'ได้ต้นแบบที่ใช้ได้จริง กับเอกสารส่งต่อล่าสุด เข้าใจผิดน้อยลง',
      'รู้ชัดว่าส่วนไหนต้องทำจริง ส่วนไหนเป็นแค่ฉากเดโม',
      'ข้อสงสัยส่วนใหญ่ถูกตอบไปแล้วตั้งแต่ขั้นต้นแบบ'
    ]
  },
  {
    who: 'องค์กร',
    points: [
      'เจอจุดที่เข้าใจผิดตั้งแต่ยังเป็นต้นแบบ แก้ตอนนี้ง่ายและประหยัดกว่าแก้หลังสร้างระบบจริง',
      'ประวัติใน git บอกว่าตัดสินใจอะไรไว้ เพราะอะไร',
      'ความรู้ของทีมถูกเก็บเป็นเอกสาร ไม่หายไปกับคน'
    ]
  }
];

const BENEFIT_COMPARE = [
  { k: 'สิ่งที่ใช้รีวิว', before: 'ภาพหน้าจอนิ่งๆ + เอกสารอธิบาย', after: 'prototype ที่กดใช้ได้ พร้อมข้อมูลตัวอย่างหลายกรณี' },
  { k: 'ตอนที่เจอปัญหา', before: 'มักเจอตอนทีม dev สร้างไปแล้ว', after: 'เจอตั้งแต่รีวิว prototype' },
  { k: 'การปรับแก้', before: 'แก้ที่ภาพ แล้วรอรีวิวอีกรอบ', after: 'แก้ แล้วเปิดดูผลได้ทันทีและทดสอบเอง' },
  { k: 'การส่งต่อ dev', before: 'ภาพ + สเปกที่ล้าหลังได้ง่าย', after: 'prototype + เอกสารส่งต่อที่อัปเดตทุกครั้งที่เปลี่ยน' },
  { k: 'ความเข้าใจร่วมกัน', before: 'ต่างคนต่างจินตนาการจากคำอธิบาย', after: 'ทุกฝ่ายดูของจริงชิ้นเดียวกัน' }
];

const BENEFIT_METRICS = [
  'จำนวนรอบรีวิวต่อฟีเจอร์ (ก่อนผ่านทั้ง PO และลูกค้า)',
  'เวลาจากได้รับ requirement ถึง prototype ที่รีวิวได้',
  'จำนวนจุดที่ต้องแก้หลังส่งต่อทีม dev',
  'คำถามจากทีม dev ที่ต้องกลับมาถาม designer'
];

const LOOP_STEPS = [
  {
    icon: Target,
    title: 'ตั้งโจทย์',
    en: 'Frame',
    who: 'คน',
    body: 'บอกว่าใครใช้ ใช้ตอนไหน และเจอปัญหาอะไร เล่าเป็น use case จริง ไม่ต้องบอกวิธีแก้ เช่น "Packing List ไม่มีเลข Invoice ระบบเลยไม่รู้ว่าต้องเทียบกับ Invoice ใบไหน"',
    output: 'โจทย์ 1–3 ประโยค + ผู้ใช้เป้าหมาย (เช่น non-tech)'
  },
  {
    icon: MousePointerClick,
    title: 'ชี้ให้ตรงจุด',
    en: 'Point',
    who: 'คน',
    body: 'แนบ screenshot และเลือก element ในหน้าพรีวิวแล้วส่งมาด้วย Claude จะรู้ทันทีว่าคือ component ไหน ไฟล์ไหน บรรทัดไหน ไม่ต้องอธิบายตำแหน่งด้วยคำพูด',
    output: 'ภาพ + element ที่เลือก + ข้อความสั้นๆ ว่าอยากให้ต่างจากนี้อย่างไร'
  },
  {
    icon: MessagesSquare,
    title: 'คุยแนวทาง',
    en: 'Discuss',
    who: 'คน + Claude',
    body: 'ถ้า UX ยังไม่ชัด ให้ถามก่อนลงมือ ("เราควรทำยังไงดี") Claude ชี้ปัญหาที่เห็น เสนอ 1–2 ทางพร้อมแนะนำทางหนึ่ง และบอกทางที่ไม่เลือก คนตัดสินด้วยคำสั้นๆ เช่น "ทำเลย" หรือ "ใช้แบบที่ 2"',
    output: 'ข้อสรุปว่าจะทำอะไร (และไม่ทำอะไร)'
  },
  {
    icon: Hammer,
    title: 'ลงมือสร้าง',
    en: 'Build',
    who: 'Claude',
    body: 'แก้โค้ดจริงใน prototype ทีละก้อนเล็ก ใช้ mock data ที่ทำให้เห็นสถานะต่างๆ ครบ (ผ่าน / ไม่ผ่าน / กรณีขอบ) ให้ดูเหมือนของจริงที่สุดเท่าที่ทำได้ แต่ไม่เขียน logic ที่เกินกว่าที่ต้องใช้โชว์ไอเดีย',
    output: 'โค้ดที่รันได้ในพรีวิว'
  },
  {
    icon: ScanEye,
    title: 'ตรวจในเบราว์เซอร์',
    en: 'Verify',
    who: 'Claude → คน',
    body: 'Claude เปิดพรีวิวเอง คลิกใช้งานจริง ตรวจ console และถ่ายภาพหน้าจอ ก่อนบอกว่าเสร็จ ไม่ใช่แค่อ่านโค้ดแล้วเดา จากนั้นคนรีวิวเองอีกรอบ ถ้าเจอจุดไหนไม่ถูกใจก็ชี้กลับเข้าวงจรที่ขั้นที่ 2',
    output: 'ผลทดสอบ + ภาพหน้าจอ'
  },
  {
    icon: GitCommitHorizontal,
    title: 'ปิดงานด้วยคำสั่งของคน',
    en: 'Ship',
    who: 'คน',
    body: 'Claude ไม่ commit เอง จนกว่าคนจะพิมพ์ "commit & push" แยกต่างหากหลังรีวิวแล้ว ทำให้แต่ละ commit คือ 1 การตัดสินใจที่คนอนุมัติ ย้อนกลับง่าย และประวัติ git อ่านเป็นเรื่องราวได้',
    output: '1 commit ต่อ 1 การเปลี่ยนแปลงที่รีวิวแล้ว'
  }
];

const STAKEHOLDER_STEPS = [
  {
    who: 'PO',
    title: 'ส่งโจทย์ (requirement)',
    body: 'PO ส่ง requirement มาให้ designer ซึ่งอาจเป็นเอกสาร ข้อความ หรือการคุยกัน designer ทวนความเข้าใจกับ PO จนตรงกันก่อนเริ่มคิดต่อ',
    out: 'requirement ที่ทั้งสองฝั่งเข้าใจตรงกัน'
  },
  {
    who: 'Designer',
    title: 'รับ requirement และคิด flow',
    body: 'designer แปล requirement เป็น flow การใช้งาน ใครทำอะไรก่อนหลัง มีกรณีไหนบ้าง (ผ่าน ไม่ผ่าน กรณีขอบ) และคำถามที่ยังค้าง ช่วงนี้ใช้ Claude ช่วยคิดและเสนอทางเลือกได้ แต่คนเป็นคนตัดสิน',
    out: 'flow ที่ตกลงแล้ว + รายการกรณีที่ต้องโชว์'
  },
  {
    who: 'Designer + Claude',
    title: 'Vibe code เป็น prototype',
    body: 'เริ่มสร้างตามวงจรทำงาน 6 ขั้นด้านบน ทีละก้อนเล็ก ตรวจในเบราว์เซอร์ทุกครั้ง และทำ mock data ให้เห็นทั้งกรณีผ่านและไม่ผ่าน เพื่อให้รีวิวได้ครบ',
    out: 'prototype ที่คลิกใช้ได้ พร้อมเดโมที่ครอบคลุมกรณีสำคัญ'
  },
  {
    who: 'PO',
    title: 'รีวิวกับ PO',
    body: 'เปิด prototype ให้ PO ลองใช้จริง ไม่ใช่ดูภาพนิ่ง ให้ตรวจว่าตรงกับ requirement และ flow ที่ตกลงไว้หรือไม่ จดความเห็นเป็นข้อๆ ว่าอะไรผ่านและอะไรต้องแก้',
    out: 'ผลรีวิว: ผ่าน หรือรายการที่ต้องปรับ'
  },
  {
    who: 'ลูกค้า',
    title: 'รีวิวกับลูกค้า',
    body: 'พาลูกค้าไล่ตามสถานการณ์จริงของเขา (เช่น shipment ที่มีหลายกรณี) ดูว่าภาษาในหน้าจอและขั้นตอนเข้าใจง่ายไหม เก็บสิ่งที่ลูกค้าติดขัดหรือถามซ้ำ',
    out: 'ความเห็นจากลูกค้า: ผ่าน หรือรายการที่ต้องปรับ'
  },
  {
    who: 'Designer',
    title: 'ส่งต่อทีม dev เมื่อผ่าน',
    body: 'เมื่อทั้ง PO และลูกค้ารับได้แล้ว อัปเดตเอกสารส่งต่อ (HANDOFF, DATA_MODELS) แล้วส่งให้ทีม dev พอร์ตทีละฟีเจอร์ตามเส้นทางในหัวข้อ "ส่งต่อทีม dev"',
    out: 'เอกสารส่งต่อที่ตรงกับ prototype ล่าสุด'
  }
];

const STAKEHOLDER_RULES = [
  { t: 'ความเห็นที่ได้กลับมาคือ requirement ใหม่', d: 'ถ้า PO หรือลูกค้าขอปรับ ให้เขียนกลับเป็น requirement แล้วเริ่มวนใหม่ที่ "คิด flow" ตามลำดับเดิม ไม่ลุยแก้ตามคำพูดทันที เพราะบางครั้งต้องแก้ flow ไม่ใช่แก้หน้าจอ' },
  { t: 'รีวิว PO ก่อน แล้วค่อยรีวิวลูกค้า', d: 'PO กรองเรื่องที่ไม่ตรง requirement ออกก่อน ลูกค้าจะได้เห็นของที่ผ่านรอบแรกแล้ว ไม่เสียเวลากับข้อผิดพลาดที่แก้ได้เอง' },
  { t: 'รีวิวด้วยของที่ใช้ได้จริง', d: 'เปิด prototype ให้ลองกดเอง พร้อมข้อมูลตัวอย่างที่ใกล้เคียงงานจริงของลูกค้า จะได้ความเห็นที่ตรงกว่าการเล่าให้ฟัง' },
  { t: 'จดผลรีวิวทุกรอบ', d: 'สรุปว่ารอบนี้ผ่านอะไร ต้องแก้อะไร และตัดสินใจเรื่องอะไรไว้ (เก็บเป็นประวัติใน commit และเอกสาร) เพื่อกลับมาดูเหตุผลได้เมื่อมีคนถามภายหลัง' }
];

const PROMPT_PATTERNS = [
  {
    when: 'อยากปรับของที่มีอยู่',
    prompt: 'ปรับ border บนล่างให้บางลงหน่อย พอปิดชนกันแล้วดูเป็นเส้นหนาไป',
    tip: 'แนบภาพ + เลือก element ไปด้วย ระบุอาการที่เห็น ไม่ต้องบอกว่าต้องแก้ CSS ตรงไหน'
  },
  {
    when: 'ยังไม่แน่ใจว่าควรออกแบบยังไง',
    prompt: 'ก้อน section ที่เป็นรายการจับคู่ไม่ได้ อยากให้ดูแยกออกมาให้ชัดเจน เราควรทำยังไงดี',
    tip: 'ถามเป็นคำถามเปิด ให้ Claude วิเคราะห์ปัญหา เสนอทางเลือก และแนะนำ ยังไม่ต้องให้แก้โค้ด'
  },
  {
    when: 'ตัดสินใจแล้ว',
    prompt: 'ทำเลย',
    tip: 'ตอบสั้นได้เมื่อข้อเสนอก่อนหน้าชัดเจน ถ้าอยากเปลี่ยนบางส่วนให้พิมพ์ส่วนที่ต่างจากข้อเสนอ'
  },
  {
    when: 'อยากเห็นกรณีเพิ่ม',
    prompt: 'ลองเพิ่มกรณี HS Code ไม่ตรงด้วย',
    tip: 'ขอ mock data เพิ่มเพื่อให้เห็นทั้งกรณีผ่านและไม่ผ่าน ช่วยให้รีวิว UX ได้ครบกว่าดูแค่กรณีปกติ'
  },
  {
    when: 'ขอคำอธิบายภาษาคน',
    prompt: 'ช่วยแต่งคำให้เข้าใจง่ายๆ non tech อ่านได้ แต่ไม่ทางการเกินไป',
    tip: 'บอกกลุ่มผู้อ่านและระดับภาษา Claude จะลองหลายสำนวนและอธิบายว่าทำไมเลือกคำนั้น'
  },
  {
    when: 'ปิดงาน',
    prompt: 'commit & push',
    tip: 'พิมพ์เมื่อรีวิวแล้วเท่านั้น Claude ไม่ commit เองโดยที่ไม่ได้สั่ง'
  }
];

const ROLES = [
  {
    who: 'คน (Product / Designer)',
    does: ['ตั้งโจทย์และเล่า use case', 'ตัดสินใจเรื่อง UX ทุกข้อ', 'รีวิวผลจริงในพรีวิว', 'สั่งปิดงาน (commit & push)'],
    not: 'ไม่ต้องเขียนโค้ด ไม่ต้องรู้ว่าต้องแก้ไฟล์ไหน'
  },
  {
    who: 'Claude',
    does: ['วิเคราะห์ปัญหาและเสนอแนวทางพร้อมแนะนำ', 'แก้โค้ดและสร้าง mock data', 'ทดสอบในเบราว์เซอร์ก่อนรายงาน', 'เขียน commit message และอัปเดตเอกสาร'],
    not: 'ไม่ตัดสินแทนคนในเรื่อง UX ที่คลุมเครือ และไม่ commit เองถ้าไม่ได้รับคำสั่ง'
  }
];

const TOOLS = [
  {
    name: 'Claude Code (แอปเดสก์ท็อป)',
    role: 'ตัวกลางที่ลงมือ',
    body: 'คุยกับ Claude เป็นภาษาไทยปกติ Claude อ่านและแก้ไฟล์ รันคำสั่ง และใช้ git ในโปรเจกต์ได้เอง เมื่อมีทางเลือกที่ต้องตัดสิน จะถามเป็นกล่องตัวเลือกให้กดเลือก ไม่เดาเอง'
  },
  {
    name: 'พรีวิวในแอป (browser pane)',
    role: 'ดูผลและทดสอบ',
    body: 'เปิดหน้า prototype ทันทีที่แก้โค้ด Claude เปิดหน้า คลิกทดสอบ อ่าน console และถ่ายภาพหน้าจอเอง ส่วนคุณเลือก element บนหน้าแล้วส่งพร้อมภาพให้ Claude รู้ตำแหน่งแน่ชัด เซิร์ฟเวอร์ล็อกพอร์ต 3417 ไม่ชนแอปอื่น'
  },
  {
    name: 'สกิลเฉพาะทาง',
    role: 'ทำงานเฉพาะเรื่องให้ได้มาตรฐาน',
    body: 'เช่น diagram-design สำหรับวาดไดอะแกรมตามสไตล์ BizX (โปรไฟล์ bizx ผูกกับโปรเจกต์ด้วยไฟล์ .diagram-design) ไดอะแกรมในหน้านี้ทั้งหมดวาดด้วยสกิลนี้ แล้วตรวจความถูกต้องของเส้นและตัวอักษรด้วยสคริปต์ก่อนส่งงาน'
  },
  {
    name: 'ความจำของโปรเจกต์ + เอกสาร',
    role: 'ไม่ต้องบอกซ้ำทุกครั้ง',
    body: 'กติกาที่ตกลงกันถูกจำข้ามบทสนทนา เช่น "commit เมื่อสั่งเท่านั้น" หรือ "ไดอะแกรมต้องใช้สกิล" และมีเอกสารอ้างอิงใน docs/ (PROJECT_RULES, DESIGN_SYSTEM, HANDOFF) ให้ Claude และทีม dev อ่านตรงกัน'
  },
  {
    name: 'Git + GitHub + Vercel',
    role: 'เก็บงานและขึ้นเว็บเดโม',
    body: 'ทุกการเปลี่ยนแปลงที่รีวิวแล้วเป็น 1 commit และขึ้น GitHub เมื่อคุณพิมพ์ "commit & push" เท่านั้น ย้อนกลับและไล่ดูประวัติได้เหมือนบันทึกการตัดสินใจ จากนั้น Vercel นำงานล่าสุดขึ้นเว็บให้เอง ได้ URL เว็บเดโมที่เปิดดูและใช้งานต่อได้ทันที ส่งลิงก์ให้ PO หรือลูกค้าลองกดเองได้'
  }
];

const MOCK_RULES = [
  { t: 'เล่าเรื่องให้ครบ ไม่ใช่แค่กรณีปกติ', d: 'ทุกฟีเจอร์ควรมีทั้งกรณีผ่าน ไม่ผ่าน และกรณีขอบ เช่น HS Code ตรง / ใช้รหัสฉบับเก่า / ไม่ตรงเลย ถึงจะรีวิว UX ได้ว่าข้อความและปุ่มรองรับครบ' },
  { t: 'ตั้งชื่อ shipment ให้อ่านแล้วรู้ว่าเดโมอะไร', d: 'เช่น "Incoterm by freight terms", "Merge field value" คนที่เปิดมาเห็นแล้วรู้ทันทีว่าควรดูส่วนไหน' },
  { t: 'ให้ครบทั้งเส้นทาง ไม่ใช่แค่หน้าเดียว', d: 'เดโมที่ดีมีทั้ง 4 โฟลว์ โฟลว์แรกเสร็จแล้ว โฟลว์ที่โชว์ฟีเจอร์ อยู่ระหว่างทำ และโฟลว์ท้ายยังไม่เริ่ม เหมือนงานจริง' },
  { t: 'ข้อมูลหลายชุดเพื่อดูการสลับ', d: 'เช่นแถวเลือกชุดข้อมูล (Invoice 3 ใบ) ช่วยให้เห็นว่า UI รับมือข้อมูลต่างขนาดและต่างสถานการณ์ได้' },
  { t: 'แยก "ของที่จะพอร์ต" ออกจาก "ฉากเดโม"', d: 'ฟังก์ชันที่สร้างผลลัพธ์เดโมไว้ล่วงหน้าเป็นแค่ฉาก ทีม dev พอร์ตเฉพาะ UI และกฎที่เดโมใช้ ไม่พอร์ตฉาก (บันทึกไว้ใน docs/HANDOFF.md)' }
];

const COPY_RULES = [
  { t: 'เขียนให้ non-tech อ่านรู้เรื่อง', bad: 'Fallback to index', good: 'ถ้าหาแถวที่ตรงกันไม่เจอ ให้เทียบตามลำดับแถวแทน' },
  { t: 'ไม่ภาษาพูดเกิน ไม่ทางการเกิน', bad: 'ตรงเป๊ะ', good: 'ตรงกันทุกตัวอักษร' },
  { t: 'บอกผลที่ตามมา ไม่ใช่แค่ชื่อฟีเจอร์', bad: 'เปิดใช้งานกฎ', good: 'ระบบจะนำค่าไปเทียบกับ Invoice เลขนี้' },
  { t: 'ยกตัวอย่างในคำอธิบาย', bad: 'ไม่สนตัวพิมพ์เล็ก-ใหญ่', good: 'ไม่สนตัวพิมพ์เล็ก-ใหญ่ เช่น "Polo-Shirt" ตรงกับ "POLO SHIRT"' },
  { t: 'ตัวเลือกที่ไม่บังคับ ให้บอกว่าไม่บังคับ', bad: 'Invoice No.', good: 'Invoice No. (ไม่บังคับ) พร้อมไอคอน info อธิบายว่ากรอกเพื่ออะไร' }
];

const GATES = [
  'ตรวจในเบราว์เซอร์จริงแล้ว (ไม่ใช่แค่โค้ดผ่าน) และไม่มี error ใน console',
  'ลองคลิกทุกปุ่มที่เพิ่ม รวมถึงกรณีผ่าน ไม่ผ่าน ว่าง และข้อมูลเยอะ',
  'สีหลักและมุมโค้งตรงกับ design system (primary #1f5df9, มุม 4px)',
  'ข้อความอ่านรู้เรื่องสำหรับ non-tech และมี tooltip / info ตรงที่ต้องอธิบาย',
  'ทำงานร่วมกับของเดิมได้ เช่น ยืนยันค่า แก้ไขค่า OCR สลับชุดข้อมูล',
  'ถ้าเพิ่มเงื่อนไขหรือข้อมูลที่เก็บ อัปเดตเอกสาร (docs/HANDOFF.md, DATA_MODELS.md) ด้วย',
  'commit แยกเรื่อง ข้อความ commit บอกว่าเปลี่ยนอะไรและทำไม'
];

const CASE_STEPS = [
  { n: 1, t: 'โจทย์', d: 'Packing List แตกสินค้าเป็นหลายแถวตามไซส์ แต่ Invoice รวมเป็นแถวเดียว ระบบจับคู่ไม่ได้ ผู้ใช้เห็นแถวค้างเป็นสิบแถว' },
  { n: 2, t: 'ทำ mock ก่อน', d: 'สร้าง shipment "Merge field value" 4 โฟลว์ พร้อมส่วน "รายการที่จับคู่กับ Invoice ไม่ได้" เพื่อให้เห็นปัญหาจริงในหน้าจอ' },
  { n: 3, t: 'คุยแนวทาง + ตัดสิน', d: 'คนวาดโครง drawer มาให้ ให้ Claude ช่วยคิดภาษาและโครงใหม่ จากนั้นตัดสินว่า "ให้เลือกฟิลด์ key เอง" และ "สร้างเป็นรายการได้หลายกฎ"' },
  { n: 4, t: 'ทำและตรวจ', d: 'Claude สร้าง drawer ตรวจว่าบวกรวมแล้ว 1,200 / 2,400 / 3,600 ตรงกับ Invoice และกดลบกฎแล้วแถวกลับมา' },
  { n: 5, t: 'ปรับตามภาพหลายรอบ', d: 'เปลี่ยนเป็นสี primary, แก้ที่ confirm / OCR edit ใช้ไม่ได้ (เจอบั๊กเพราะฟิลด์ชื่อซ้ำหลาย item), ตั้งกรอบสีเหลืองอำพันให้ส่วนที่จับคู่ไม่ได้ ฯลฯ' },
  { n: 6, t: 'ขยายแนวคิด', d: 'เจอเคสใหม่ (XML ใบขนรวมหลายฟิลด์เป็นช่องเดียว) จึงถามว่าควรทำยังไง ได้กฎชนิดที่ 2 "ต่อข้อความ" แล้วรวมเป็น drawer เดียวที่มี 2 ชนิด' },
  { n: 7, t: 'ปิดงานทีละก้อน', d: 'แต่ละการเปลี่ยนแปลงจบด้วย "commit & push" และอัปเดตเอกสารส่งต่อทีม dev' }
];

const LESSONS = [
  { t: 'พรีวิวไม่อัปเดต → รีโหลดก่อนสรุปว่าโค้ดผิด', d: 'dev server บางครั้งส่งโค้ดเก่า ถ้าหน้าจอไม่ตรงกับที่แก้ ให้รีโหลดและตรวจซ้ำ' },
  { t: 'ล็อกพอร์ต dev server', d: 'พอร์ตชนกับแอปอื่น ทำให้พรีวิวเปิดผิดแอป โปรเจกต์นี้ล็อกที่ 3417 พร้อม strictPort' },
  { t: 'ฟิลด์ชื่อซ้ำใน item หลายตัว', d: 'การแก้ค่า/ยืนยันค่าที่อิงแค่ชื่อฟิลด์จะกระทบทุก item ให้ระบุ item ด้วยเสมอ' },
  { t: 'เดโมที่ดูเหมือนทำงานจริง ≠ ทำงานจริง', d: 'ถ้าฟีเจอร์ยังไม่ต่อกับข้อมูลจริง ให้บอกชัดในสรุปและในเอกสาร จะได้ไม่เข้าใจผิด' },
  { t: 'ตัดสินใจกลับได้ ถ้า commit เล็ก', d: 'เปลี่ยนใจได้เสมอ (เช่น ย้อนกลับให้เลือก key field เอง) เพราะแต่ละก้อนแยกกัน' },
  { t: 'อย่าให้ Claude เลือกแทนในเรื่อง UX ที่คลุมเครือ', d: 'ให้เสนอทางเลือก + แนะนำ แล้วคนตัดสิน ได้ผลลัพธ์ที่ตรงใจกว่าและเรียนรู้เหตุผลไปด้วย' }
];

const HANDOFF_PORT = [
  'หน้าจอ ปุ่ม และข้อความที่ผู้ใช้เห็น',
  'กฎการเปรียบเทียบ เช่น วิธีเทียบและเงื่อนไขผ่าน/ไม่ผ่าน',
  'ลำดับขั้นตอนและสถานะของงาน',
  'รูปแบบข้อมูลที่ฟีเจอร์ใช้ (docs/DATA_MODELS.md)'
];

const HANDOFF_SKIP = [
  'การสุ่มผลเปรียบเทียบว่าตรงหรือไม่ตรง',
  'ผลดึงข้อมูลจากเอกสารที่เตรียมไว้ล่วงหน้า',
  'ข้อมูลตัวอย่างที่สร้างไว้ให้ดูหน้าจอ',
  'ปุ่มหรือทางลัดที่มีไว้เดโมเท่านั้น'
];

const HANDOFF_ITEMS = [
  { f: 'prototype/', d: 'React + Vite เป็นแหล่งอ้างอิงภาพและพฤติกรรม ไม่ได้ส่งมอบ' },
  { f: 'docs/HANDOFF.md', d: 'ตารางว่าอะไรพอร์ตแล้ว อะไรยังไม่พอร์ต และฟีเจอร์ใหม่ล่าสุดของแต่ละส่วน' },
  { f: 'docs/DATA_MODELS.md', d: 'รูปแบบข้อมูลที่ฟีเจอร์ใช้ (เช่น เซลล์กฎ VALUE_GROUPS)' },
  { f: 'Angular app (root)', d: 'ของจริงที่ทีม dev สร้าง พอร์ตทีละฟีเจอร์ตามแผนใน MIGRATION_PLAN.md' }
];

const useCopy = () => {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      // clipboard unavailable — ignore
    }
  };
  return { copied, copy };
};

const SectionTitle: React.FC<{ id: string; icon: React.ElementType; title: string; subtitle?: string }> = ({ id, icon: Icon, title, subtitle }) => (
  <div id={id} className="scroll-mt-24 lg:scroll-mt-8 flex items-start gap-3 mb-6">
    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#1f5df9] flex items-center justify-center shrink-0 border border-blue-100">
      <Icon size={18} />
    </div>
    <div>
      <h2 className="text-xl font-black tracking-tight" style={{ color: NAVY }}>{title}</h2>
      {subtitle && <p className="text-sm text-slate-500 font-medium mt-1 leading-relaxed">{subtitle}</p>}
    </div>
  </div>
);

export const DesignProcessPage: React.FC = () => {
  const { copied, copy } = useCopy();
  // Which section is currently in view — highlighted in the side menu (desktop).
  const [activeId, setActiveId] = useState<string>(SECTIONS[0].id);

  useEffect(() => {
    // The current section is the last one whose title has reached the upper part of the viewport.
    // Cheap enough (about a dozen rect reads) to run on every scroll event without throttling.
    const update = () => {
      const line = window.innerHeight * 0.25;
      let current = SECTIONS[0].id;
      for (const section of SECTIONS) {
        const el = document.getElementById(section.id);
        if (el && el.getBoundingClientRect().top <= line) current = section.id;
      }
      // Bottom of the page: the last section may never reach the line, so pin it.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = SECTIONS[SECTIONS.length - 1].id;
      setActiveId(current);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    const previous = document.title;
    document.title = 'Design Process — BizX';
    return () => { document.title = previous; };
  }, []);

  // Menu links are plain #anchors; smooth-scroll to them (unless the visitor prefers reduced
  // motion). Scoped to this page so it doesn't leak into the app.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const root = document.documentElement;
    const previous = root.style.scrollBehavior;
    root.style.scrollBehavior = 'smooth';
    return () => { root.style.scrollBehavior = previous; };
  }, []);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-700 font-sans">
      {/* Top bar on narrow screens; on desktop (lg+) the menu is the fixed left column below. */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/90 backdrop-blur border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-5 py-3 flex items-center gap-4">
          <div className="flex items-center gap-2 shrink-0">
            <img src="/logo-bizx-mark.svg" alt="BizX" className="w-6 h-6" />
            <span className="font-black text-sm" style={{ color: NAVY }}>Design Process</span>
          </div>
          <nav className="flex items-center gap-1 overflow-x-auto text-[12px] font-bold">
            {SECTIONS.map(section => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="px-2.5 py-1 rounded-[4px] text-slate-500 hover:bg-blue-50 hover:text-[#1f5df9] whitespace-nowrap transition-colors"
              >
                {section.label}
              </a>
            ))}
            <a href="/docs" className="ml-2 px-2.5 py-1 rounded-[4px] text-[#1f5df9] hover:bg-blue-50 whitespace-nowrap transition-colors inline-flex items-center gap-1">
              เอกสารระบบ <ExternalLink size={12} />
            </a>
          </nav>
        </div>
      </header>

      <div className="max-w-[1360px] mx-auto px-5 lg:flex lg:gap-10">
        {/* Desktop side menu — stays in place while the page scrolls */}
        <aside className="hidden lg:block w-52 shrink-0">
          <nav className="sticky top-0 h-screen overflow-y-auto py-10 flex flex-col gap-1" aria-label="เมนูหน้านี้">
            <div className="flex items-center gap-2 px-2 mb-5">
              <img src="/logo-bizx-mark.svg" alt="BizX" className="w-6 h-6" />
              <span className="font-black text-sm" style={{ color: NAVY }}>Design Process</span>
            </div>
            {SECTIONS.map(section => {
              const active = activeId === section.id;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  aria-current={active ? 'true' : undefined}
                  className={`px-3 py-1.5 rounded-[4px] text-[13px] font-bold border-l-2 transition-colors ${
                    active
                      ? 'bg-blue-50 text-[#1f5df9] border-[#1f5df9]'
                      : 'text-slate-500 border-transparent hover:bg-blue-50/60 hover:text-[#1f5df9]'
                  }`}
                >
                  {section.label}
                </a>
              );
            })}
            <div className="mt-4 pt-4 border-t border-slate-200">
              <a
                href="/docs"
                className="px-3 py-1.5 rounded-[4px] text-[13px] font-bold border-l-2 border-transparent text-[#1f5df9] hover:bg-blue-50 transition-colors flex items-center gap-1.5"
              >
                เอกสารระบบ <ExternalLink size={12} />
              </a>
              <p className="px-3 mt-1 text-[11px] font-medium text-slate-400 leading-snug">Flow ของระบบและ user flow ของ Data Comparison</p>
            </div>
          </nav>
        </aside>

      <main className="flex-1 min-w-0 py-10 flex flex-col gap-14">
        {/* Hero */}
        <section className="rounded-2xl bg-white border border-slate-200 p-8 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-50 text-[#1f5df9] text-[11px] font-black border border-blue-100">
              <Sparkles size={12} /> Vibe design with Claude
            </div>
            <a href="/docs" className="inline-flex items-center gap-1.5 text-[12px] font-bold text-slate-500 hover:text-[#1f5df9] transition-colors">
              เอกสารระบบ Data Comparison (Flow ของระบบ / User flow) <ExternalLink size={12} />
            </a>
          </div>
          <h1 className="text-3xl font-black tracking-tight mt-4 leading-tight" style={{ color: NAVY }}>
            ออกแบบ BizX ด้วยการ "vibe code" ร่วมกับ Claude
          </h1>
          <p className="text-base text-slate-600 font-medium mt-3 leading-relaxed max-w-3xl">
            แทนที่จะวาดหน้าจอนิ่งๆ แล้วส่งต่อ เราสร้าง prototype ที่ใช้งานได้จริงในเบราว์เซอร์ แล้วปรับไปพร้อมกับ Claude
            ทีละก้อนเล็กๆ โดยคนเป็นคนตัดสินใจเรื่อง UX ส่วน Claude ลงมือเขียนโค้ด ทดสอบ และอัปเดตเอกสาร
            หน้านี้สรุปวิธีทำงานที่เราใช้อยู่จริง พร้อมตัวอย่างจากโปรเจกต์นี้
          </p>
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { k: 'เร็ว', v: 'จากไอเดียถึงหน้าจอที่คลิกได้ในรอบเดียว' },
              { k: 'เห็นของจริง', v: 'รีวิวจากพฤติกรรมจริง ไม่ใช่ภาพนิ่ง' },
              { k: 'ย้อนกลับง่าย', v: '1 การตัดสินใจ = 1 commit' }
            ].map(item => (
              <div key={item.k} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="text-sm font-black text-[#1f5df9]">{item.k}</div>
                <div className="text-[13px] font-medium text-slate-600 mt-1 leading-snug">{item.v}</div>
              </div>
            ))}
          </div>
        </section>

        {/* Benefits */}
        <section>
          <SectionTitle id="benefits" icon={TrendingUp} title="Benefit ที่ได้จากโปรเซสนี้" subtitle="ใครได้อะไรบ้าง และต่างจากวิธีทำงานแบบเดิมอย่างไร" />

          {/* Who gets what — tree drawn with the diagram-design skill (profile "bizx"); source of truth is
              docs/diagrams/benefits.html. */}
          <DiagramFigure svg={benefitsSvg} className="mb-6">
              กลุ่มที่ได้ประโยชน์ทั้ง 5 กลุ่มจาก prototype ที่คลิกใช้ได้จริง รายละเอียดอยู่ในการ์ดด้านล่าง · ต้นฉบับ <code className="font-mono text-[11px]">docs/diagrams/benefits.html</code>
            </DiagramFigure>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {BENEFITS.map(group => (
              <div key={group.who} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                <h3 className="font-black text-base" style={{ color: NAVY }}>{group.who}</h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {group.points.map(point => (
                    <li key={point} className="flex items-start gap-2 text-sm font-medium text-slate-600 leading-relaxed">
                      <Check size={14} className="text-emerald-500 mt-1 shrink-0" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <h3 className="text-[13px] font-black text-slate-500 tracking-widest uppercase mt-8 mb-3">เทียบกับวิธีทำงานแบบเดิม</h3>
          <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
            <div className="hidden md:grid grid-cols-[180px_1fr_1fr] bg-slate-50 border-b border-slate-200 text-[11px] font-black tracking-widest uppercase text-slate-400">
              <div className="px-5 py-3">หัวข้อ</div>
              <div className="px-5 py-3">วิธีเดิม (โดยทั่วไป)</div>
              <div className="px-5 py-3 text-[#1f5df9]">วิธีนี้</div>
            </div>
            {BENEFIT_COMPARE.map(row => (
              <div key={row.k} className="grid grid-cols-1 md:grid-cols-[180px_1fr_1fr] border-b border-slate-100 last:border-b-0">
                <div className="px-5 pt-4 md:py-4 font-black text-[13px]" style={{ color: NAVY }}>{row.k}</div>
                <div className="px-5 py-1 md:py-4 text-sm font-medium text-slate-500 leading-relaxed"><span className="md:hidden text-[10px] font-black tracking-widest uppercase text-slate-400 mr-2">วิธีเดิม</span>{row.before}</div>
                <div className="px-5 pb-4 pt-1 md:py-4 text-sm font-bold text-slate-700 leading-relaxed"><span className="md:hidden text-[10px] font-black tracking-widest uppercase text-[#1f5df9] mr-2">วิธีนี้</span>{row.after}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl bg-blue-50/60 border border-blue-100 p-5">
            <h3 className="font-black text-[15px] text-[#1f5df9]">อยากพิสูจน์ benefit เป็นตัวเลข เก็บอะไรดี</h3>
            <p className="text-sm text-slate-600 font-medium mt-1 leading-relaxed">
              ตอนนี้ benefit ด้านบนเป็นผลเชิงคุณภาพที่เห็นจากการทำงานจริง ยังไม่ได้วัดเป็นตัวเลข ถ้าจะนำไปเสนอ แนะนำเริ่มเก็บ 4 ค่านี้ต่อฟีเจอร์:
            </p>
            <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
              {BENEFIT_METRICS.map(metric => (
                <li key={metric} className="flex items-start gap-2 text-sm font-medium text-slate-700 bg-white border border-blue-100 rounded-lg px-3 py-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-[#1f5df9] shrink-0" />
                  <span>{metric}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Principles */}
        <section>
          <SectionTitle id="principles" icon={BookOpen} title="แนวทางหลัก 5 ข้อ" subtitle="สิ่งที่ยึดไว้ตลอดการทำงาน" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { t: 'Prototype คือเครื่องมือคิด', d: 'ใช้เพื่อหาคำตอบเรื่อง UX ไม่ใช่ของที่ส่งมอบ จึงเปลี่ยนได้เร็วและทิ้งได้โดยไม่เสียดาย' },
              { t: 'คนตัดสิน Claude ทำ', d: 'เรื่องที่เป็นการเลือก (หน้าตา คำพูด ขอบเขต) คนเป็นคนเลือก Claude เสนอทางเลือกและเหตุผล' },
              { t: 'ก้อนเล็ก ตรวจทุกครั้ง', d: 'ทำทีละเรื่อง เปิดดูในเบราว์เซอร์ทุกครั้ง ไม่สะสมการเปลี่ยนแปลงใหญ่แล้วค่อยดู' },
              { t: 'ชี้แทนการอธิบาย', d: 'ภาพ + element ที่เลือกบอกตำแหน่งได้แม่นกว่าคำอธิบายยาวๆ และกำจัดการเดา' },
              { t: 'ปิดงานด้วยคำสั่งของคน', d: 'commit เกิดหลังรีวิวและสั่งเท่านั้น ประวัติงานจึงคือรายการสิ่งที่คนอนุมัติแล้ว' }
            ].map((item, i) => (
              <div key={item.t} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-[#1f5df9] text-white text-[11px] font-black flex items-center justify-center">{i + 1}</span>
                  <h3 className="font-black text-[15px]" style={{ color: NAVY }}>{item.t}</h3>
                </div>
                <p className="text-sm text-slate-600 font-medium mt-2 leading-relaxed">{item.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Roles */}
        <section>
          <SectionTitle id="roles" icon={Users} title="บทบาท: ใครทำอะไร" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROLES.map(role => (
              <div key={role.who} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                <h3 className="font-black text-base" style={{ color: NAVY }}>{role.who}</h3>
                <ul className="mt-3 flex flex-col gap-2">
                  {role.does.map(line => (
                    <li key={line} className="flex items-start gap-2 text-sm font-medium text-slate-600">
                      <Check size={14} className="text-emerald-500 mt-0.5 shrink-0" />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-[12px] font-bold text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">{role.not}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Loop */}
        <section>
          <SectionTitle id="loop" icon={Layers} title="วงจรทำงาน 6 ขั้น" subtitle="วนซ้ำได้ ถ้าตรวจแล้วยังไม่ตรงใจ ให้ย้อนไปขั้น 2 ชี้จุดใหม่" />

          {/* Swimlane of the loop — drawn with the diagram-design skill (profile "bizx"); source of
              truth is docs/diagrams/design-loop.html, the SVG here is extracted from it. */}
          <DiagramFigure svg={designLoopSvg} className="mb-8">
              ใครทำอะไรในแต่ละขั้น เลขในกล่องคือขั้นที่ตรงกับการ์ดด้านล่าง · ต้นฉบับ <code className="font-mono">docs/diagrams/design-loop.html</code>
            </DiagramFigure>

          <ol className="relative flex flex-col gap-4">
            {LOOP_STEPS.map((step, i) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="relative flex gap-4">
                  <div className="flex flex-col items-center">
                    <div className="w-11 h-11 rounded-xl bg-white border border-blue-200 text-[#1f5df9] flex items-center justify-center shadow-sm shrink-0">
                      <Icon size={20} />
                    </div>
                    {i < LOOP_STEPS.length - 1 && <div className="w-px flex-1 bg-blue-200 mt-1" />}
                  </div>
                  <div className="flex-1 rounded-xl bg-white border border-slate-200 p-5 shadow-sm mb-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-black text-slate-400 tracking-widest">ขั้นที่ {i + 1}</span>
                      <h3 className="font-black text-base" style={{ color: NAVY }}>{step.title}</h3>
                      <span className="text-[11px] font-bold text-slate-400">{step.en}</span>
                      <span className="ml-auto px-2 py-0.5 rounded-full bg-blue-50 text-[#1f5df9] border border-blue-100 text-[10px] font-black">{step.who}</span>
                    </div>
                    <p className="text-sm text-slate-600 font-medium mt-2 leading-relaxed">{step.body}</p>
                    <div className="mt-3 flex items-start gap-2 text-[12px] font-bold text-slate-500">
                      <ArrowRight size={13} className="mt-0.5 text-[#1f5df9] shrink-0" />
                      <span>ได้ผลลัพธ์: {step.output}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Prompts */}
        <section>
          <SectionTitle id="prompts" icon={MessagesSquare} title="วิธีสั่งงานให้ได้ผล" subtitle="ตัวอย่างประโยคที่ใช้จริงในโปรเจกต์นี้ กดคัดลอกไปปรับใช้ได้" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {PROMPT_PATTERNS.map(item => (
              <div key={item.prompt} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm flex flex-col gap-3">
                <div className="text-[11px] font-black text-slate-400 tracking-widest uppercase">{item.when}</div>
                <div className="relative rounded-lg bg-slate-900 text-slate-100 text-[13px] font-mono leading-relaxed p-3 pr-10">
                  {item.prompt}
                  <button
                    onClick={() => copy(item.prompt, item.prompt)}
                    className="absolute top-2 right-2 p-1.5 rounded-[4px] text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                    title="คัดลอก"
                  >
                    {copied === item.prompt ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                  </button>
                </div>
                <p className="text-[13px] text-slate-600 font-medium leading-relaxed flex gap-2">
                  <Lightbulb size={14} className="text-amber-500 shrink-0 mt-0.5" />
                  <span>{item.tip}</span>
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Tools */}
        <section>
          <SectionTitle id="tools" icon={Hammer} title="เครื่องมือที่ใช้" subtitle="ทั้งหมดต่อกันอย่างไร และแต่ละอันทำหน้าที่อะไร" />

          {/* Architecture of the toolchain — drawn with the diagram-design skill (profile "bizx");
              source of truth is docs/diagrams/tools.html. */}
          <DiagramFigure svg={toolsSvg} className="mb-6">
              คุณสั่งงานด้วยภาพ + element, Claude แก้โค้ดแล้วเห็นผลในพรีวิว ทดสอบเอง และ commit เมื่อคุณสั่งเท่านั้น จากนั้น Vercel นำขึ้นเว็บเดโมให้เอง · ต้นฉบับ <code className="font-mono">docs/diagrams/tools.html</code>
            </DiagramFigure>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {TOOLS.map(tool => (
              <div key={tool.name} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-black text-[15px]" style={{ color: NAVY }}>{tool.name}</h3>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1f5df9] border border-blue-100 text-[10px] font-black">{tool.role}</span>
                </div>
                <p className="text-sm text-slate-600 font-medium mt-2 leading-relaxed">{tool.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Mock data */}
        <section>
          <SectionTitle id="mock" icon={Layers} title="ออกแบบ mock data" subtitle="ข้อมูลตัวอย่างที่ดีทำให้รีวิว UX ได้ครบ" />
          <div className="rounded-xl bg-white border border-slate-200 shadow-sm divide-y divide-slate-100">
            {MOCK_RULES.map(rule => (
              <div key={rule.t} className="p-5">
                <h3 className="font-black text-[15px]" style={{ color: NAVY }}>{rule.t}</h3>
                <p className="text-sm text-slate-600 font-medium mt-1 leading-relaxed">{rule.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Copy */}
        <section>
          <SectionTitle id="copy" icon={BookOpen} title="ภาษาในหน้าจอ (UX writing)" subtitle="ผู้ใช้ส่วนใหญ่ไม่ใช่สายเทคนิค ภาษาไทยต้องเข้าใจง่ายและไม่เป็นทางการเกินไป" />
          <div className="flex flex-col gap-3">
            {COPY_RULES.map(rule => (
              <div key={rule.t} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                <h3 className="font-black text-[15px]" style={{ color: NAVY }}>{rule.t}</h3>
                <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px] font-medium">
                  <div className="rounded-lg bg-rose-50 border border-rose-100 p-3 text-rose-700">
                    <div className="text-[10px] font-black tracking-widest uppercase mb-1">แทนที่จะเขียน</div>
                    {rule.bad}
                  </div>
                  <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-3 text-emerald-700">
                    <div className="text-[10px] font-black tracking-widest uppercase mb-1">ให้เขียน</div>
                    {rule.good}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Gates */}
        <section>
          <SectionTitle id="gates" icon={ListChecks} title="เช็กลิสต์ก่อนปิดงาน" subtitle="ใช้ทุกครั้งก่อนพิมพ์ commit & push" />
          <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
            <ul className="flex flex-col gap-3">
              {GATES.map(gate => (
                <li key={gate} className="flex items-start gap-3 text-sm font-medium text-slate-700">
                  <span className="mt-0.5 w-4 h-4 rounded border-2 border-[#1f5df9] shrink-0" />
                  <span>{gate}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Case study */}
        <section>
          <SectionTitle id="case" icon={GitCommitHorizontal} title="ตัวอย่างจริง: กฎจับคู่ฟิลด์" subtitle="จากโจทย์เดียวสู่ฟีเจอร์ที่ใช้งานได้ ภายในไม่กี่รอบ" />
          <ol className="flex flex-col gap-3">
            {CASE_STEPS.map(step => (
              <li key={step.n} className="flex gap-4 rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                <span className="w-8 h-8 rounded-full bg-[#1f5df9] text-white text-sm font-black flex items-center justify-center shrink-0">{step.n}</span>
                <div>
                  <h3 className="font-black text-[15px]" style={{ color: NAVY }}>{step.t}</h3>
                  <p className="text-sm text-slate-600 font-medium mt-1 leading-relaxed">{step.d}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Lessons */}
        <section>
          <SectionTitle id="lessons" icon={AlertTriangle} title="ข้อควรระวังที่เจอจริง" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {LESSONS.map(lesson => (
              <div key={lesson.t} className="rounded-xl bg-amber-50/60 border border-amber-200 p-5">
                <h3 className="font-black text-[15px] text-amber-900">{lesson.t}</h3>
                <p className="text-sm text-amber-900/80 font-medium mt-1 leading-relaxed">{lesson.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Working with the PO and the customer */}
        <section>
          <SectionTitle id="stakeholders" icon={Users} title="การทำงานกับ PO และลูกค้า" subtitle="วงรอบใหญ่ที่ครอบวงจร vibe code อยู่ จากโจทย์ ถึงรีวิว ถึงปรับแก้ แล้วทำซ้ำตาม flow เดิม" />

          {/* Swimlane of the outer loop — drawn with the diagram-design skill (profile "bizx");
              source of truth is docs/diagrams/po-loop.html. */}
          <DiagramFigure svg={poLoopSvg} className="mb-6">
              designer รับ requirement จาก PO คิด flow แล้ว vibe code ก่อนนำไปรีวิวกับ PO และลูกค้า ถ้ามีปรับแก้ก็กลับไปเริ่มใหม่ที่ requirement · ต้นฉบับ <code className="font-mono">docs/diagrams/po-loop.html</code>
            </DiagramFigure>

          <ol className="flex flex-col gap-3 mb-8">
            {STAKEHOLDER_STEPS.map((step, i) => (
              <li key={step.title} className="flex gap-4 rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                <span className="w-8 h-8 rounded-full bg-[#1f5df9] text-white text-sm font-black flex items-center justify-center shrink-0">{i + 1}</span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-black text-[15px]" style={{ color: NAVY }}>{step.title}</h3>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1f5df9] border border-blue-100 text-[10px] font-black">{step.who}</span>
                  </div>
                  <p className="text-sm text-slate-600 font-medium mt-1 leading-relaxed">{step.body}</p>
                  <div className="mt-2 flex items-start gap-2 text-[12px] font-bold text-slate-500">
                    <ArrowRight size={13} className="mt-0.5 text-[#1f5df9] shrink-0" />
                    <span>ได้ผลลัพธ์: {step.out}</span>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <h3 className="text-[13px] font-black text-slate-500 tracking-widest uppercase mb-3">แนวปฏิบัติตอนรีวิวและปรับแก้</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {STAKEHOLDER_RULES.map(rule => (
              <div key={rule.t} className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
                <h4 className="font-black text-[15px]" style={{ color: NAVY }}>{rule.t}</h4>
                <p className="text-sm text-slate-600 font-medium mt-1 leading-relaxed">{rule.d}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Handoff */}
        <section>
          <SectionTitle id="handoff" icon={ArrowRight} title="ส่งต่อทีม dev" subtitle="prototype ไม่ได้ส่งมอบ แต่เป็นเอกสารที่มีชีวิตให้ทีม dev ดูภาพและพฤติกรรม" />

          {/* Swimlane of the handoff route — drawn with the diagram-design skill (profile "bizx");
              source of truth is docs/diagrams/dev-handoff.html. */}
          <DiagramFigure svg={devHandoffSvg} className="mb-6">
              จาก prototype ถึง Angular ทีละฟีเจอร์ · ส่วนจำลองเพื่อเดโมไม่ต้องทำตาม · ต้นฉบับ <code className="font-mono">docs/diagrams/dev-handoff.html</code>
            </DiagramFigure>

          {/* What the dashed "ไม่ต้องทำตาม" box in the diagram means */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div className="rounded-xl bg-white border border-blue-200 p-5 shadow-sm">
              <h3 className="font-black text-[15px] text-[#1f5df9]">ต้องทำตาม (ของจริง)</h3>
              <p className="text-[13px] text-slate-600 font-medium leading-relaxed mt-1">
                สิ่งที่ผู้ใช้เห็นและกฎที่ระบบต้องทำตาม ทีม dev สร้างใหม่ใน Angular ให้เหมือน prototype
              </p>
              <ul className="mt-3 space-y-1.5 text-[13px] text-slate-600 font-medium">
                {HANDOFF_PORT.map(x => <li key={x} className="flex gap-2"><Check size={14} className="text-[#1f5df9] mt-0.5 shrink-0" />{x}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-slate-50 border border-dashed border-slate-300 p-5">
              <h3 className="font-black text-[15px]" style={{ color: NAVY }}>ไม่ต้องทำตาม (ส่วนจำลองเพื่อเดโม)</h3>
              <p className="text-[13px] text-slate-600 font-medium leading-relaxed mt-1">
                โค้ดที่มีไว้ให้ prototype ดูเหมือนทำงานจริงตอนรีวิวเท่านั้น ระบบจริงจะได้ผลเหล่านี้จาก backend อยู่แล้ว
              </p>
              <ul className="mt-3 space-y-1.5 text-[13px] text-slate-600 font-medium">
                {HANDOFF_SKIP.map(x => <li key={x} className="flex gap-2"><X size={14} className="text-slate-400 mt-0.5 shrink-0" />{x}</li>)}
              </ul>
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200 shadow-sm divide-y divide-slate-100">
            {HANDOFF_ITEMS.map(item => (
              <div key={item.f} className="p-5 flex flex-col md:flex-row md:items-baseline gap-1 md:gap-4">
                <code className="font-mono text-[12px] font-bold text-[#1f5df9] bg-blue-50 border border-blue-100 rounded px-2 py-0.5 w-fit shrink-0 md:w-52">{item.f}</code>
                <span className="text-sm text-slate-600 font-medium leading-relaxed">{item.d}</span>
              </div>
            ))}
          </div>
        </section>

        <footer className="text-center text-[12px] font-bold text-slate-400 pb-6">
          BizX Design Process · หน้านี้ไม่มีเมนูในแอป เข้าได้ที่ <code className="font-mono">/design-process</code> เท่านั้น
        </footer>
      </main>
      </div>
    </div>
  );
};
