// Mock data for the Label Schema editor v2 (LabelSchemaEditorV2.tsx). Copied from the sketch artifact
// (https://claude.ai/artifact/WX2eTWsU8EGRHR4s9e5Bsx): a Commercial Invoice from a made-up seller,
// the central ("canonical") names of a Dataset, two Rule Sets and the multi-page quirks.
// Everything here is invented for the prototype; nothing is read from a real document.

import type { SchemaLabel } from './LabelSchemaSettings';

/** Central names offered in the "which central name is this value" list (artifact CANON). */
export const CANONICAL_NAMES = [
  'invoiceNo', 'invoiceDate', 'exporterName', 'buyerName', 'incoterm', 'currency', 'portOfLoading',
  'totalCartons', 'totalAmount', 'grossWeight', 'netWeight', 'vesselName',
  'lineItems.itemCode', 'lineItems.description', 'lineItems.hsCode', 'lineItems.quantity',
  'lineItems.unit', 'lineItems.unitPrice', 'lineItems.amount'
];

/** Central names the Dataset has but the sample did not provide (artifact MISSING). */
export const MISSING_CANONICALS = [
  { canon: 'grossWeight', th: 'น้ำหนักรวม', en: 'Gross weight' },
  { canon: 'netWeight', th: 'น้ำหนักสุทธิ', en: 'Net weight' },
  { canon: 'vesselName', th: 'ชื่อเรือ', en: 'Vessel name' }
];

/** One field a compare rule reads from this template: the central name, a label, and the documents it is compared with. */
export interface RuleNeed { canon: string; th: string; en: string; against: string[] }
export interface RuleUse { name: string; status: 'Active' | 'Draft'; docs: string[]; needs: RuleNeed[] }

const n = (canon: string, th: string, en: string, against: string[]): RuleNeed => ({ canon, th, en, against });

/** Compare rule sets that use a template of each document type (invented; the real ones live in "Compare rules"). */
export const RULE_USAGE: Record<string, RuleUse[]> = {
  INV: [
    {
      name: 'Invoice เทียบกับ Packing List', status: 'Active', docs: ['Invoice', 'Packing List'],
      needs: [
        n('invoiceNo', 'เลขที่ใบกำกับสินค้า', 'Invoice number', ['Packing List']), n('invoiceDate', 'วันที่', 'Date', ['Packing List']),
        n('buyerName', 'ชื่อผู้ซื้อ', 'Buyer', ['Packing List']), n('incoterm', 'Incoterm', 'Incoterm', ['Packing List']),
        n('currency', 'สกุลเงิน', 'Currency', ['Packing List']), n('totalCartons', 'จำนวนหีบห่อรวม', 'Total packages', ['Packing List']),
        n('lineItems.description', 'รายการสินค้า', 'Item description', ['Packing List']), n('lineItems.hsCode', 'HS Code', 'HS code', ['Packing List']),
        n('lineItems.quantity', 'จำนวน', 'Quantity', ['Packing List'])
      ]
    },
    {
      name: 'ชุดส่งออก 5 เอกสาร', status: 'Active', docs: ['Invoice', 'Packing List', 'Bill of Lading', 'Freight Invoice', 'FTA Draft'],
      needs: [
        n('invoiceNo', 'เลขที่ใบกำกับสินค้า', 'Invoice number', ['Packing List', 'Bill of Lading', 'Freight Invoice']), n('invoiceDate', 'วันที่', 'Date', ['Packing List', 'FTA Draft']),
        n('exporterName', 'ชื่อผู้ส่งออก', 'Exporter', ['Bill of Lading', 'FTA Draft']), n('buyerName', 'ชื่อผู้ซื้อ', 'Buyer', ['Packing List', 'Bill of Lading']),
        n('incoterm', 'Incoterm', 'Incoterm', ['Bill of Lading']), n('currency', 'สกุลเงิน', 'Currency', ['Freight Invoice', 'FTA Draft']),
        n('totalCartons', 'จำนวนหีบห่อรวม', 'Total packages', ['Packing List', 'Bill of Lading']), n('lineItems.description', 'รายการสินค้า', 'Item description', ['Packing List']),
        n('lineItems.hsCode', 'HS Code', 'HS code', ['FTA Draft']), n('lineItems.quantity', 'จำนวน', 'Quantity', ['Packing List']),
        n('lineItems.amount', 'จำนวนเงิน', 'Line amount', ['FTA Draft'])
      ]
    }
  ],
  PL: [
    {
      name: 'ชุดส่งออก 5 เอกสาร', status: 'Active', docs: ['Invoice', 'Packing List', 'Bill of Lading', 'Freight Invoice', 'FTA Draft'],
      needs: [
        n('invoiceNo', 'เลขที่ใบกำกับสินค้า', 'Invoice number', ['Invoice']), n('totalCartons', 'จำนวนหีบห่อรวม', 'Total packages', ['Invoice', 'Bill of Lading']),
        n('grossWeight', 'น้ำหนักรวม', 'Gross weight', ['Bill of Lading']), n('netWeight', 'น้ำหนักสุทธิ', 'Net weight', ['FTA Draft'])
      ]
    }
  ],
  BL: [
    {
      name: 'ชุดส่งออก 5 เอกสาร', status: 'Active', docs: ['Invoice', 'Packing List', 'Bill of Lading', 'Freight Invoice', 'FTA Draft'],
      needs: [
        n('exporterName', 'ชื่อผู้ส่งออก', 'Exporter', ['Invoice']), n('buyerName', 'ชื่อผู้ซื้อ', 'Buyer', ['Invoice']),
        n('vesselName', 'ชื่อเรือ', 'Vessel name', ['Freight Invoice']), n('grossWeight', 'น้ำหนักรวม', 'Gross weight', ['Packing List']),
        n('portOfLoading', 'ท่าต้นทาง', 'Port of loading', ['Invoice'])
      ]
    }
  ],
  PO: [
    {
      name: 'PO/PI Matching', status: 'Active', docs: ['PO/PI', 'Invoice'],
      needs: [
        n('invoiceNo', 'เลขที่ PO/PI', 'PO/PI number', ['Invoice']), n('invoiceDate', 'วันที่', 'Date', ['Invoice']),
        n('currency', 'สกุลเงิน', 'Currency', ['Invoice']), n('lineItems.unitPrice', 'ราคาต่อหน่วย', 'Unit price', ['Invoice'])
      ]
    }
  ]
};

export interface SampleRead {
  printed: string;       // the caption printed next to the value on the document
  value: string;         // what the system "read"
  canon: string | null;  // proposed central name, null = not in the Dataset
  unsure?: string;       // set when the system is not sure of the value, with the reason
}

type Alias = { re: RegExp; read: SampleRead };

// First match wins, so the more specific names come first.
const ALIASES: Alias[] = [
  { re: /tax/i, read: { printed: 'TAX ID', value: '0105551234567', canon: null, unsure: 'เอกสารตัวอย่างไม่ได้พิมพ์เลขผู้เสียภาษี ระบบเดาค่าจากที่อยู่ผู้ขาย' } },
  { re: /(invoice|inv).*(no|number|#)|^(no|number)\b|เลขที่/i, read: { printed: 'INVOICE NO.', value: 'INV-2026/0042', canon: 'invoiceNo' } },
  { re: /b\/?l.*(no|number)/i, read: { printed: 'B/L NO.', value: 'NWEXP260042', canon: null } },
  { re: /date|วันที่/i, read: { printed: 'DATE', value: '16 Jan 2026', canon: 'invoiceDate' } },
  { re: /vendor|seller|shipper|exporter|ผู้ขาย|ผู้ส่ง/i, read: { printed: 'SELLER', value: 'NORTHWIND EXPORT CO., LTD.', canon: 'exporterName' } },
  { re: /buyer|consignee|importer|ผู้ซื้อ|ผู้รับ/i, read: { printed: 'BUYER', value: 'HANOI HOME GOODS JSC', canon: 'buyerName' } },
  { re: /incoterm|terms of delivery/i, read: { printed: 'TERMS OF DELIVERY', value: 'FOB', canon: 'incoterm' } },
  { re: /payment/i, read: { printed: 'PAYMENT', value: 'T/T 30 DAYS', canon: null } },
  { re: /port of loading|loading/i, read: { printed: 'FROM', value: 'LAEM CHABANG, THAILAND', canon: 'portOfLoading' } },
  { re: /port of discharge|discharge/i, read: { printed: 'TO', value: 'HAIPHONG', canon: null, unsure: 'เอกสารพิมพ์ว่า HAIPHONG, VIETNAM ระบบอ่านมาแค่ส่วนแรก' } },
  { re: /vessel/i, read: { printed: 'VESSEL', value: 'EVER GLORY V.026E', canon: 'vesselName' } },
  { re: /currency|สกุล/i, read: { printed: 'CURRENCY', value: 'USD', canon: 'currency' } },
  { re: /total.*(amount|value)|ยอดรวม/i, read: { printed: 'TOTAL AMOUNT', value: '2,915.00', canon: 'totalAmount' } },
  { re: /total.*(qty|quantity|packages|carton)/i, read: { printed: 'TOTAL PACKAGES', value: 'TEN (10) CARTONS', canon: 'totalCartons' } },
  { re: /unit.*price|price|ราคา/i, read: { printed: 'PRICE', value: '10.25', canon: 'lineItems.unitPrice' } },
  { re: /hs/i, read: { printed: 'HS CODE', value: '6203.43', canon: 'lineItems.hsCode' } },
  { re: /(line )?amount|จำนวนเงิน/i, read: { printed: 'AMOUNT', value: '1,230.00', canon: 'lineItems.amount' } },
  { re: /unit|หน่วย/i, read: { printed: 'UNIT', value: 'PCS', canon: 'lineItems.unit' } },
  { re: /qty|quantity|จำนวน/i, read: { printed: 'QTY', value: '120', canon: 'lineItems.quantity' } },
  { re: /item.*code|code|รหัส/i, read: { printed: 'ITEM CODE', value: 'CSM-01-0251', canon: 'lineItems.itemCode' } },
  { re: /desc|item|goods|product|สินค้า/i, read: { printed: 'DESCRIPTION', value: 'PLATFORM-SMALL', canon: 'lineItems.description' } }
];

const FALLBACK_BY_TYPE: Record<string, string> = {
  string: 'SAMPLE TEXT', number: '120', decimal: '1,230.00', date: '16 Jan 2026', currency: 'USD', boolean: 'YES', shipmark: 'N/W HANOI NO.1-10', array: ''
};

/** What the system "read" for a field, plus the central name it proposes. */
export const readFor = (label: SchemaLabel): SampleRead => {
  const name = label.name || '';
  const hit = ALIASES.find(a => a.re.test(name));
  if (hit) return hit.read;
  return { printed: (name || '—').toUpperCase(), value: FALLBACK_BY_TYPE[label.type || 'string'] ?? 'SAMPLE TEXT', canon: null };
};

/** Values for the table rows of the sample document (three line items, as in the artifact). */
const ROW_VALUES: Record<string, string[]> = {
  'lineItems.itemCode': ['CSM-01-0251', 'CSM-01-0252', 'CSM-01-0260'],
  'lineItems.description': ['PLATFORM-SMALL', 'PLATFORM-LARGE', 'AS PER ATTACHMENT'],
  'lineItems.hsCode': ['6203.43', '6203.43', '6203.43'],
  'lineItems.quantity': ['120', '100', '50'],
  'lineItems.unit': ['PCS', 'PCS', 'PCS'],
  'lineItems.unitPrice': ['10.25', '12.35', '9.00'],
  'lineItems.amount': ['1,230.00', '1,235.00', '450.00']
};
export const rowValue = (label: SchemaLabel, canon: string | null, row: number): string => {
  if (canon && ROW_VALUES[canon]) return ROW_VALUES[canon][row % 3];
  const base = readFor(label).value;
  return base;
};

export const TYPE_NAMES: Record<string, { th: string; en: string }> = {
  string: { th: 'ข้อความ', en: 'Text' },
  number: { th: 'จำนวนเต็ม', en: 'Integer' },
  decimal: { th: 'ทศนิยม', en: 'Decimal' },
  date: { th: 'วันที่', en: 'Date' },
  currency: { th: 'สกุลเงิน', en: 'Currency' },
  boolean: { th: 'ใช่ หรือ ไม่ใช่', en: 'Yes / No' },
  shipmark: { th: 'Shipping mark', en: 'Shipping mark' },
  array: { th: 'ตาราง', en: 'Table' }
};

export interface Quirk {
  id: string;
  th: string; en: string;
  descTh: string; descEn: string;
  eg: string;
  found?: boolean;       // the system found it in the sample, so it is switched on
  apiOnly?: boolean;     // cannot be set from the screen today
  exists?: boolean;      // already on today's screen
}

/** Table quirks of multi-page documents (artifact "ลักษณะพิเศษของตาราง"). */
export const QUIRKS: Quirk[] = [
  { id: 'attach', th: 'มีแถวที่เขียนว่า "ดูใบแนบ"', en: 'A row says "see attachment"', descTh: 'แถวที่พิมพ์ข้อความแทนชื่อสินค้า ให้เอาชื่อจากหน้าแนบ แล้วทิ้งแถวของหน้าแนบ', descEn: 'A row prints text instead of the item name: take the name from the attachment page and drop the attachment row.', eg: 'ก่อน CSM-01-0260 · AS PER ATTACHMENT → หลัง CSM-01-0260 · PLATFORM-MINI, GREY, FOLDABLE', found: true, exists: true },
  { id: 'cont', th: 'แถวถูกตัดตอนขึ้นหน้าใหม่', en: 'A row is cut at a page break', descTh: 'แถวแรกของหน้าใหม่ที่ไม่มีรหัสสินค้า คือครึ่งหลังของแถวสุดท้ายของหน้าก่อน ให้ต่อกัน', descEn: 'The first row of a new page without an item code is the second half of the last row of the previous page: join them.', eg: 'ก่อน หน้า 1: CSM-01-0251 · PLATFORM-SMALL, WHITE, / หน้า 2: (ไม่มีรหัส) · FOLDABLE → หลัง CSM-01-0251 · PLATFORM-SMALL, WHITE, FOLDABLE', exists: true },
  { id: 'carry', th: 'ค่าพิมพ์แค่แถวแรก แถวต่อไปเว้นว่าง', en: 'Value printed once, later rows blank', descTh: 'แถวที่ช่องว่าง ให้ใช้ค่าของแถวที่อยู่เหนือขึ้นไป', descEn: 'A blank cell takes the value of the row above.', eg: 'ก่อน INV-0042 · ว่าง · ว่าง → หลัง INV-0042 · INV-0042 · INV-0042', apiOnly: true },
  { id: 'keyfill', th: 'คำบรรยายพิมพ์ครั้งเดียวในหน้าสรุป', en: 'Description printed once on a summary page', descTh: 'แถวรายกล่องไม่มีชื่อสินค้า ให้เอาจากแถวอื่นที่รหัสเดียวกัน แล้วทิ้งแถวที่มีไว้แค่ให้ชื่อ', descEn: 'Per-carton rows have no item name: take it from another row with the same code and drop the row that only carries the name.', eg: 'ก่อน หน้าสรุป: CSM-01-0251 · PLATFORM-SMALL / กล่อง 1-5: CSM-01-0251 · ว่าง · 24 → หลัง CSM-01-0251 · PLATFORM-SMALL · 24', apiOnly: true },
  { id: 'collapse', th: 'สินค้าหนึ่งรายการพิมพ์หลายบรรทัด', en: 'One item printed over several lines', descTh: 'รวมทุกแถวของตารางเป็นแถวเดียว ใช้กับเอกสารที่มีสินค้ารายการเดียวแต่ตารางแตกเป็นหลายบรรทัด', descEn: 'Merge every table row into one row, for documents with a single item split over several lines.', eg: 'ก่อน 33 · PFY260113W / 34 · PFY260113WA → หลัง 33 34 · PFY260113W PFY260113WA', exists: true },
  { id: 'itemlines', th: 'สินค้าเดียวแพ็กสองบรรทัด', en: 'One item packed on two lines', descTh: 'แถวที่ไม่มีลำดับที่ ใต้แถวที่มี ในหน้าเดียวกัน ถ้าเป็นบรรทัดกล่องของสินค้าเดิม ให้รวมเข้าแถวบน', descEn: 'A row without a sequence number under one that has it, on the same page, is a carton line of the same item: merge it up.', eg: 'ก่อน 1 · CAPS · 80 · ONE (1) CARTONS / ว่าง · ว่าง · 611 · SEVEN (7) CARTONS → หลัง 1 · CAPS · 691 · ONE (1) CARTONS; SEVEN (7) CARTONS', apiOnly: true },
  { id: 'last', th: 'ค่าหัวเอกสารพิมพ์ซ้ำ ใช้ค่าจากหน้าสุดท้าย', en: 'Header value repeated: use the last page', descTh: 'ปกติระบบใช้ค่าแรกที่พบ ข้อนี้ให้ใช้ค่าสุดท้ายแทน เช่นยอดรวมที่พิมพ์อีกครั้งท้ายเอกสาร', descEn: 'The system normally uses the first value found; this uses the last one, e.g. a total printed again at the end.', eg: 'ก่อน หน้า 1: 1,230.00 (ยอดยกไป) / หน้า 3: 2,915.00 → หลัง 2,915.00', exists: true },
  { id: 'rowsplit', th: 'ตารางมีแถวหลักและแถวย่อย', en: 'The table has main rows and sub rows', descTh: 'เช่น สไตล์หนึ่งแถวตามด้วยไซซ์หลายแถว ระบบติดป้ายแถวหลักและแถวย่อยของมัน', descEn: 'E.g. one style row followed by size rows: the system tags each main row and its sub rows.', eg: 'ก่อน STYLE-01 · ว่าง · 120 / ว่าง · S · 40 → หลัง แถว S เป็นแถวย่อยของ STYLE-01', exists: true }
];

export const MERGE_BEFORE = [
  { page: '1', code: 'CSM-01-0251', name: 'PLATFORM-SMALL', qty: '120' },
  { page: '1', code: 'CSM-01-0252', name: 'PLATFORM-LARGE', qty: '100' },
  { page: '1', code: 'CSM-01-0260', name: 'AS PER ATTACHMENT', qty: '50', marker: true },
  { page: '2', code: 'CSM-01-0260', name: 'PLATFORM-MINI, GREY, FOLDABLE', qty: '' }
];
export const MERGE_AFTER = [
  { code: 'CSM-01-0251', name: 'PLATFORM-SMALL', qty: '120' },
  { code: 'CSM-01-0252', name: 'PLATFORM-LARGE', qty: '100' },
  { code: 'CSM-01-0260', name: 'PLATFORM-MINI, GREY, FOLDABLE', qty: '50', filled: true }
];

/* ------------------------------------------------------------------ simulated "read the new sample" */

export type SampleKind = 'invoice' | 'packing' | 'bl' | 'po';

/** Guess what kind of document a sample is from its file name (the prototype does not OCR the file). */
export const detectSampleKind = (fileName: string): SampleKind => {
  const n = fileName.toLowerCase();
  if (/packing|pack[-_ ]?list|\bpl\b|pl[-_]/.test(n)) return 'packing';
  if (/lading|\bb\/?l\b|bol|bl[-_]/.test(n)) return 'bl';
  if (/\bpo\b|po[-_]|purchase|\bpi\b|pi[-_]|proforma/.test(n)) return 'po';
  return 'invoice';
};

type Row = [name: string, type: string, section: 'Header' | 'Description' | 'Footer', hint?: string];

const PROPOSALS: Record<SampleKind, Row[]> = {
  invoice: [
    ['Invoice Number', 'string', 'Header', 'The INVOICE NO. of the invoice'], ['Invoice Date', 'date', 'Header'], ['Seller', 'string', 'Header'], ['Buyer', 'string', 'Header'],
    ['Incoterm', 'string', 'Header'], ['Currency', 'currency', 'Header'], ['Port of Loading', 'string', 'Header'], ['Port of Discharge', 'string', 'Header'], ['Tax ID', 'string', 'Header'],
    ['Item Code', 'string', 'Description'], ['Item Description', 'string', 'Description'], ['HS Code', 'string', 'Description'], ['Quantity', 'number', 'Description'],
    ['Unit', 'string', 'Description'], ['Unit Price', 'decimal', 'Description'], ['Line Amount', 'decimal', 'Description'],
    ['Total Amount', 'decimal', 'Footer'], ['Total Packages', 'string', 'Footer'],
  ],
  packing: [
    ['Invoice Number', 'string', 'Header'], ['Invoice Date', 'date', 'Header'], ['Seller', 'string', 'Header'], ['Buyer', 'string', 'Header'],
    ['Port of Loading', 'string', 'Header'], ['Port of Discharge', 'string', 'Header'], ['Vessel Name', 'string', 'Header'],
    ['Item Code', 'string', 'Description'], ['Item Description', 'string', 'Description'], ['Quantity', 'number', 'Description'], ['Unit', 'string', 'Description'],
    ['Total Packages', 'string', 'Footer'], ['Gross Weight', 'decimal', 'Footer'], ['Net Weight', 'decimal', 'Footer'],
  ],
  bl: [
    ['B/L Number', 'string', 'Header'], ['Shipper', 'string', 'Header'], ['Consignee', 'string', 'Header'], ['Vessel Name', 'string', 'Header'],
    ['Port of Loading', 'string', 'Header'], ['Port of Discharge', 'string', 'Header'],
    ['Item Description', 'string', 'Description'], ['Quantity', 'number', 'Description'],
    ['Total Packages', 'string', 'Footer'], ['Gross Weight', 'decimal', 'Footer'],
  ],
  po: [
    ['PO Number', 'string', 'Header'], ['PO Date', 'date', 'Header'], ['Buyer', 'string', 'Header'], ['Seller', 'string', 'Header'],
    ['Incoterm', 'string', 'Header'], ['Payment Term', 'string', 'Header'], ['Currency', 'currency', 'Header'],
    ['Item Code', 'string', 'Description'], ['Item Description', 'string', 'Description'], ['Quantity', 'number', 'Description'], ['Unit Price', 'decimal', 'Description'], ['Line Amount', 'decimal', 'Description'],
    ['Total Amount', 'decimal', 'Footer'],
  ],
};

/** The fields the system "finds" on a new sample file (canonical left undefined = proposed from the name). */
export const proposeLabels = (fileName: string): SchemaLabel[] => {
  const stamp = Date.now();
  return PROPOSALS[detectSampleKind(fileName)].map(([name, type, section, hint], i) => ({
    id: `l-${stamp}-${i}`, name, type, section, aiPrompt: hint || '', required: true, compare: false,
  }));
};

/* ------------------------------------------------------------------ Dataset slots <-> schema fields */

/** The mock central names above, written as the key the Dataset uses for the same thing. */
const CANON_TO_DATASET: Record<string, string> = {
  exporterName: 'sellerName', totalCartons: 'totalPackaging', grossWeight: 'totalGrossWeight', netWeight: 'totalNetWeight',
  'lineItems.itemCode': 'lineItems.itemNo', 'lineItems.description': 'lineItems.productDescription',
  'lineItems.quantity': 'lineItems.qtyPerLine', 'lineItems.unit': 'lineItems.uom'
};
export const slotOf = (canon: string) => CANON_TO_DATASET[canon] ?? canon;

const STOP_TOKENS = new Set(['total', 'per', 'line', 'of', 'name', 'items']);
const SYNONYMS: Record<string, string[]> = {
  seller: ['seller', 'vendor', 'exporter', 'shipper', 'ผู้ขาย', 'ผู้ส่ง'], buyer: ['buyer', 'consignee', 'importer', 'ผู้ซื้อ', 'ผู้รับ'],
  no: ['no', 'number', '#', 'เลขที่'], date: ['date', 'วันที่'], qty: ['qty', 'quantity', 'จำนวน'], uom: ['uom', 'unit', 'หน่วย'],
  unit: ['unit', 'หน่วย'], amount: ['amount', 'value', 'จำนวนเงิน', 'ยอดรวม'], price: ['price', 'ราคา'], weight: ['weight', 'น้ำหนัก'],
  gross: ['gross', 'รวม'], net: ['net', 'สุทธิ'], vessel: ['vessel', 'ship', 'เรือ'], port: ['port', 'ท่า'], loading: ['loading', 'load'],
  discharge: ['discharge'], product: ['product', 'description', 'desc', 'goods', 'item', 'สินค้า'], description: ['description', 'desc', 'product', 'goods', 'item', 'สินค้า'],
  item: ['item', 'code', 'รหัส'], packaging: ['packaging', 'package', 'packages', 'carton', 'cartons'], term: ['term', 'terms'], currency: ['currency', 'สกุล'],
  incoterm: ['incoterm', 'terms of delivery'], reference: ['reference', 'ref'], country: ['country'], origin: ['origin']
};
const tokensOf = (key: string) =>
  (key.split('.').pop() || key).replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().split(/\s+/).filter(t => t && !STOP_TOKENS.has(t));

/** Which not-yet-mapped schema field reads the same thing as this Dataset key, judged by its name. null = none does. */
export const findFieldFor = (slotKey: string, fields: { id: string; name: string }[]): string | null => {
  const toks = tokensOf(slotKey);
  if (!toks.length) return null;
  const hit = fields.find(f => {
    const n = (f.name || '').toLowerCase();
    return n && toks.every(t => (SYNONYMS[t] || [t]).some(s => n.includes(s)));
  });
  return hit ? hit.id : null;
};

/** The schema field type that suits a Dataset field type. */
export const typeForDataset = (t?: string): string =>
  t === 'float' ? 'decimal' : t === 'number' ? 'number' : t === 'date' ? 'date' : t === 'boolean' ? 'boolean' : 'string';
