// Dataset = the shared ("central") field names that Label Schemas map their own fields to.
// Modelled on the UAT site's Settings > Datasets tab (dataset-definitions): plain fields, one primary
// line-item table (`lineItems`) with columns, optional extra row arrays, and computed "sum" fields.
// Kept in localStorage so the demo behaves like a real list; the seed below is a trimmed copy of the
// shape UAT returns (names are generic trade-document terms).
import { useEffect, useState } from 'react';

export type DatasetFieldType = 'string' | 'number' | 'float' | 'boolean' | 'date' | 'array';

export interface DatasetField {
  key: string;
  type: DatasetFieldType;
  label?: string;
  description?: string;
  /** 'sum' = computed from the line-item table instead of read from the document. */
  computeType?: 'sum';
  /** Column to add up (primary table: `qtyPerLine`; extra table: `tableKey.column`). */
  sumOf?: string;
  filterField?: string;
  filterOp?: 'equal' | 'contains' | 'regex';
  filterValue?: string;
}

export interface DatasetTable { key: string; columns: DatasetField[] }

export interface DatasetDefinition {
  id: string;
  name: string;
  description?: string;
  fields: DatasetField[];
  lineItems?: DatasetTable;
  /** Extra tables; only usable as the source of a "sum" field, never compared row by row. */
  additionalRowArrays?: DatasetTable[];
  updatedAt: string;
}

/** The types offered in the Dataset editor (same list as UAT's dataset drawer), each with its help text. */
export const DATASET_FIELD_TYPES: { value: DatasetFieldType; th: string; en: string; helpTh: string; helpEn: string }[] = [
  { value: 'string', th: 'ข้อความ (Text)', en: 'Text', helpTh: 'เก็บตัวอักษรหรือข้อความทั่วไป เช่น ชื่อบริษัท, เลขที่เอกสาร', helpEn: 'Plain text such as a company name or a document number.' },
  { value: 'number', th: 'ตัวเลข (Number)', en: 'Number', helpTh: 'เก็บจำนวนเต็ม เช่น จำนวนชิ้น, จำนวนหีบห่อ — AI จะอ่านค่าออกมาเป็นตัวเลขให้โดยตรง (ถ้าค่ามีจุดทศนิยมให้เลือก "ทศนิยม (Float)" แทน)', helpEn: 'Whole numbers such as piece or package counts. Use Float when the value has decimals.' },
  { value: 'float', th: 'ทศนิยม (Float)', en: 'Float', helpTh: 'เก็บตัวเลขที่มีจุดทศนิยม เช่น ราคาต่อหน่วย, ยอดเงิน — AI จะอ่านค่าออกมาเป็นตัวเลขให้โดยตรง', helpEn: 'Numbers with decimals such as unit price or an amount.' },
  { value: 'boolean', th: 'ใช่/ไม่ใช่ (Yes/No)', en: 'Yes/No', helpTh: 'เก็บค่าจริงหรือเท็จอย่างใดอย่างหนึ่ง เช่น มีการชำระเงินแล้วหรือยัง', helpEn: 'A true or false value, for example whether payment has been made.' },
  { value: 'date', th: 'วันที่ (Date)', en: 'Date', helpTh: 'เก็บวันที่โดยเฉพาะ ระบบจะช่วยตรวจและแปลงรูปแบบวันที่ให้ถูกต้องอัตโนมัติ', helpEn: 'A date; the system checks and normalises the format for you.' },
  { value: 'array', th: 'ชุดข้อมูล (Array)', en: 'Array (table)', helpTh: 'ใช้เมื่อฟิลด์นี้มีข้อมูลซ้ำเป็นหลายรายการในเอกสารเดียว เช่น รายการสินค้าในใบสั่งของที่มีหลายบรรทัด (จะมีฟิลด์ย่อยให้ตั้งค่าเพิ่มด้านใน)', helpEn: 'Repeating rows in one document, such as the line items. Its columns are set inside.' },
];

export const SUM_FILTER_OPS: { value: 'equal' | 'contains' | 'regex'; th: string; en: string }[] = [
  { value: 'equal', th: 'เท่ากับ (equal)', en: 'equals' },
  { value: 'contains', th: 'มีข้อความ (contains)', en: 'contains' },
  { value: 'regex', th: 'รูปแบบ (regex)', en: 'regex' },
];

const f = (key: string, type: DatasetFieldType = 'string'): DatasetField => ({ key, type });
const sum = (key: string, sumOf: string, extra: Partial<DatasetField> = {}): DatasetField => ({ key, type: 'float', computeType: 'sum', sumOf, ...extra });

export const DEFAULT_DATASETS: DatasetDefinition[] = [
  {
    id: 'ds-invoice',
    name: 'Invoice',
    description: 'ชื่อฟิลด์กลางของ Invoice',
    fields: [
      f('sellerName'), f('sellerAddress'), f('buyerName'), f('buyerAddress'), f('brandName'), f('incoterm'), f('paymentTerm'),
      f('lcNo'), f('beneficiary'), f('shipperName'), f('shipperAddress'), f('shippingMark'), f('invoiceNo'), f('invoiceDate', 'date'),
      f('countryOfOrigin'), f('totalAmount', 'float'), f('totalQty', 'number'), f('totalPackaging', 'number'), f('totalGrossWeight', 'float'),
      f('totalFreightCharge', 'float'), f('insuranceCost', 'float'), f('manufactorName'), f('manufactorAddress'), f('portOfLoading'),
      sum('summaryTotalQuantity', 'qtyPerLine'), sum('summaryTotalAmount', 'amount'),
    ],
    lineItems: {
      key: 'lineItems',
      columns: [
        f('currency'), f('brandName'), f('itemNo'), f('productDescription'), f('referenceNo'), f('qtyPerLine', 'number'), f('uom'),
        f('unitPrice', 'float'), f('amount', 'float'), f('totalPrice', 'float'), f('type'), f('color'), f('countryOfOrigin'),
      ],
    },
    updatedAt: '2026-11-26T22:07:03',
  },
  {
    id: 'ds-packing-list',
    name: 'Packing List',
    description: 'ชื่อฟิลด์กลางของ Packing List',
    fields: [
      f('sellerName'), f('buyerName'), f('notifyPartyName'), f('invoiceNo'), f('invoiceDate', 'date'), f('portOfLoading'), f('portOfDischarge'),
      f('countryOfOrigin'), f('vesselAircraftName'), f('voyNo'), f('shippingMark'), f('incoterm'), f('paymentTerm'), f('totalPackaging', 'number'),
      f('totalQty', 'number'), f('totalGrossWeight', 'float'), f('totalNetWeight', 'float'), f('totalMeasurement', 'float'),
      sum('summaryTotalQuantity', 'qtyPerLine'), sum('summaryTotalPackage', 'packageQtyPerLine'),
      sum('summaryTotalGrossWeight', 'grossWeightPerLine'), sum('summaryTotalNetWeight', 'netWeightPerLine'), sum('totalCBM', 'measurement'),
    ],
    lineItems: {
      key: 'lineItems',
      columns: [
        f('brandName'), f('referenceNo'), f('qtyPerLine', 'number'), f('uom'), f('productDescription'), f('packageQtyPerLine', 'number'),
        f('netWeightPerLine', 'float'), f('grossWeightPerLine', 'float'), f('measurement', 'float'), f('type'), f('itemNo'), f('colorCode'),
      ],
    },
    updatedAt: '2026-11-20T10:12:44',
  },
  {
    id: 'ds-bill-of-lading',
    name: 'Bill of Lading',
    description: 'ชื่อฟิลด์กลางของ Bill of Lading',
    fields: [
      f('buyerName'), f('buyerAddress'), f('notifyPartyName'), f('notifyPartyAddress'), f('portOfLoading'), f('portOfDischarge'), f('vesselName'),
      f('voyNo'), f('atd', 'date'), f('shipperName'), f('shipperAddress'), f('paymentTerm'), f('lcNo'), f('shippingMark'), f('hbolNo'),
      f('freightPaymentTerm'), sum('summaryTotalGrossWeight', 'totalGrossWeight'), sum('totalCBM', 'measurement'),
    ],
    lineItems: {
      key: 'lineItems',
      columns: [f('totalPackaging', 'number'), f('totalGrossWeight', 'float'), f('measurement', 'float'), f('productDescription'), f('freightCollect'), f('totalPackages', 'number')],
    },
    updatedAt: '2026-10-02T09:30:00',
  },
  {
    id: 'ds-po-pi',
    name: 'PO/PI',
    description: 'ชื่อฟิลด์กลางของ PO/PI',
    fields: [f('companyName'), f('companyAddress'), f('sellerName'), f('buyerName'), f('brandName'), f('incoterm'), f('paymentTerm'), f('invoiceNo'), f('invoiceDate', 'date'), f('totalQty', 'number'), f('totalAmount', 'float')],
    lineItems: {
      key: 'lineItems',
      columns: [f('currency'), f('productDescription'), f('itemNo'), f('unit'), f('qtyPerLine', 'number'), f('uom'), f('unitPrice', 'float'), f('totalPrice', 'float'), f('amount', 'float'), f('referenceNo')],
    },
    updatedAt: '2026-09-18T15:41:10',
  },
];

const STORAGE_KEY = 'bizx_datasets_v1';
const EVENT = 'bizx-datasets-changed';

export const loadDatasets = (): DatasetDefinition[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch { /* fall through to the seed */ }
  return DEFAULT_DATASETS;
};

export const saveDatasets = (list: DatasetDefinition[]) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  window.dispatchEvent(new Event(EVENT));
};

/** Datasets, kept in step across components (the Datasets tab edits them, the Label Schema editor reads them). */
export const useDatasets = (): [DatasetDefinition[], (next: DatasetDefinition[]) => void] => {
  const [list, setList] = useState<DatasetDefinition[]>(loadDatasets);
  useEffect(() => {
    const sync = () => setList(loadDatasets());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return [list, saveDatasets];
};

/** Every field key a Label Schema field can map to in this dataset: plain fields, plus line-item columns. */
export const datasetKeys = (ds?: DatasetDefinition) => ({
  header: (ds?.fields || []).filter(x => x.type !== 'array' && x.computeType !== 'sum').map(x => x.key),
  computed: (ds?.fields || []).filter(x => x.computeType === 'sum').map(x => x.key),
  columns: (ds?.lineItems?.columns || []).map(x => x.key),
});
