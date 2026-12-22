# Data Models & Interfaces

This document outlines the core data structures used in the Logistics Data Comparison application. Currently, this schema drives the `mock-data/` artifacts and should be used to map responses from future backend APIs.

> Canonical source: `prototype/types.ts`. This doc mirrors it — if the two ever disagree, `types.ts`
> wins; update this file to match rather than the other way around.

## 1. Job Entity (`ComparisonJob`)
Represents a single logistics transaction or workflow (one row in a shipment's sequence of sub-jobs).

```typescript
export enum JobStatus {
  NEW = 'NEW',
  PENDING = 'PENDING',
  REVIEW = 'REVIEW',
  READY = 'READY',
  DONE = 'DONE',
  PROCESSING = 'PROCESSING',
  // A later job in the shipment was kicked back to this one for corrections — distinct from
  // DONE so the shipment list re-blocks every job after this one until it's redone.
  REJECTED = 'REJECTED',
}

export interface ComparisonJob {
  id: string;
  reference: string;               // Shipment reference — jobs sharing this value form one shipment's sequence
  expiryDate: string;
  createdAt?: string;
  workflowName?: string;
  assignedTeam?: string;
  assignee?: string;
  isLocked?: boolean;
  status: JobStatus;
  docs: Record<string, ComparisonDocStatus>;
  updatedDocs?: string[];          // Doc names that have been updated with a new version
  progress: number;
  totalDocs: number;
  foundDocs: number;
  matchedCount?: number;
  mismatchedCount?: number;
  totalFieldsCount?: number;
  accuracyScore?: number;
  tags?: string[];
  // Present when a later job in the shipment rejected this job back for corrections.
  rejectionReason?: string;
  rejectedAt?: string;
  rejectedBy?: string;
  // Present when the uploaded file(s) bundle more than one dataset (e.g. several invoice numbers
  // batched into one file) — lets the user pick which one the comparison table shows.
  datasets?: { key: string; label: string }[];
}
```

## 2. Document Entity (`ComparisonDocStatus`)
Tracks the state of an individual document column within a job (e.g., Invoice, Packing List, B/L).

```typescript
export enum ComparisonDocStatus {
  MISSING = 'MISSING',
  RECEIVED = 'RECEIVED',
  EXTRACTING = 'EXTRACTING',
  ERROR = 'ERROR',
  MATCHED = 'MATCHED',
  MISMATCHED = 'MISMATCHED',
  LOCKED = 'LOCKED',
  OCR_DONE = 'OCR_DONE',
  // Extracted via OCR but the job was skipped before comparison ran — the data is present
  // but unverified, so it must render distinctly from MATCHED/LOCKED rather than implying
  // the values were checked against the master document.
  SKIPPED = 'SKIPPED',
}
```

## 3. Comparison Row Entity
Represents one extracted field being verified across every document column against the master/source value, plus one target per compared document.

```typescript
export interface ComparisonTarget {
  fileName: string;                // Doc column name this target belongs to
  value: string;
  status: 'MATCH' | 'MISMATCH' | 'SYNONYM' | 'NA';
  ruleTitle?: string;               // Set when matched via a synonym/master-lookup rule
  ruleDesc?: string;
  isPrimary?: boolean;              // Marks this doc as the "main" source for the field
}

export interface ComparisonRow {
  fieldName: string;                // e.g. "Consignee Name", "Total Quantity"
  sourceValue: string;              // Master / Source of Truth
  part: 'Header' | 'Description' | 'Footer';
  group?: string;                   // e.g. "Item 3" — line-item grouping within Description
  targets: ComparisonTarget[];
}
```

> Prototype-only extras not in `types.ts`: besides `'Header' | 'Description' | 'Footer'`, the compare
> table also uses `part: 'Summary'` (computed totals) and `part: 'Unmatched'` (rows a document splits
> that have no counterpart in the main document, grouped as `UM::Item N`), and targets can carry
> UI flags (`missingInMain`, `notInDoc`, `legacyCodes`, `mergedInfo`, `composedInfo`, …) set by the
> demo result builders in `DataComparison.tsx`. Treat those as view-model details, not API fields.

## 4. AI Analysis Metadata
Data structure for the "AI Analysis" section that provides confidence scores and suggestions.

```typescript
export interface AIAnalysis {
  confidenceScore: number;      // 0 - 100
  suggestedType: string;        // e.g. 'Commercial Invoice'
  analysisSummary: string;      // Text reasoning
}
```

## 5. Compare rule cell — `VALUE_GROUPS` (prototype `RuleMatrix.tsx`)
Compare rules are stored by the prototype in localStorage (`bizx_compare_rules_v12`) rather than in
`types.ts`. A rule cell (one field × one document) with `type: 'VALUE_GROUPS'` ("เทียบตามกลุ่มค่า")
carries:

```typescript
{
  type: 'VALUE_GROUPS';
  vgRefDoc: string;       // document the condition is read from, e.g. the B/L
  vgRefField: string;     // field in that document, e.g. "Incoterm"
  vgCases: { id: string; when: string[]; accept: string[] }[];  // if ref value is in `when` → this value must be in `accept`; first matching case wins
  vgMatchMode: 'EXACT' | 'CONTAINS';          // how the checked value is compared with `accept` (case-insensitive)
  vgElse: 'NORMAL' | 'REVIEW' | 'SKIP';       // when no case applies: compare normally / mismatch for a reviewer / skip
}
```

Example (shipped on the Shipping Doc Matching rule's Incoterm row): B/L Incoterm `COLLECT` or
`FREIGHT COLLECT` → Invoice / Packing List Incoterm must be `EXW`, `FCA` or `FOB`; `PREPAID` or
`FREIGHT PREPAID` → `CIF`, `CIP` or `CFR`.

## 6. Compare rule cell — `ITEM_MATCH` (prototype `RuleMatrix.tsx`)
A rule cell with `type: 'ITEM_MATCH'` ("จับคู่รายการตามชื่อ") is industry-neutral: it is for a document
that groups items so it has fewer lines than the reference document (shipped example: the Form FTA
vs the customs declaration; equally an invoice vs a contract, or a claim vs a quotation). It pairs
each reference item with the line of this document whose name matches; the comparison table keeps
one row per reference item and the line's other values are compared item by item. One line can
serve several items.

```typescript
{
  type: 'ITEM_MATCH';
  imRefDoc: string;       // reference document whose items set the table rows (defaults to the row's main document)
  imRefField: string;     // item-name field in that document, e.g. "Product Description"
  imMatchMode: 'CONTAINS' | 'STARTS' | 'EXACT'; // all words of the shorter name in the longer (any order) / reference name starts with this one / identical — whole words, case and spacing ignored
  imUnmatched: 'REVIEW' | 'SKIP';               // no line pairs: mismatch for a reviewer / leave blank
  imQtyRefField?: string; // optional total-quantity check: quantity field in the reference document…
  imQtyField?: string;    // …and in this document (both needed). Stored only, not used by the Job page yet
  imCodeField?: string;   // optional item-code field in the reference document, for pairing when names differ. Stored only
}
```

Shipped on Import Declaration Matching#1 (Product Description row, Form FTA column). A paired
line's quantity is summed over the items it covers, so quantity is not compared per item (the
footer's Total Quantity is).
