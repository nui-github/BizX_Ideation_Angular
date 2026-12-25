# Handoff — Design Prototype → Angular Build

> ⚠️ **Snapshot notice — read before trusting this doc**
> This document (mapping table, "Resolved"/"Open items" sections) reflects `/prototype` as of
> **2026-07-16** (the `DataComparison.tsx` / `RuleMatrix.tsx` / `ManageRule.tsx` entries and the
> scope note below were refreshed on **2026-10-20**). Vibe design on `/prototype` is still ongoing and will keep adding/changing
> components after this date, while the Angular app only gets the features listed as "Ported"
> below (see rationale below). **Before actually handing off to the dev team**, re-scan
> `/prototype/components/` against the mapping table and refresh anything that's drifted — do not
> assume this table is still accurate.
>
> Superseded structure note: this doc originally described `/angular` as a separate sibling folder
> next to `/prototype`. As of the Phase 0 restructuring in [`MIGRATION_PLAN.md`](MIGRATION_PLAN.md),
> the Angular app lives at the **repo root** instead (`Amethyst_Angular`-style) — paths below have
> been updated to match. See `MIGRATION_PLAN.md` for the phased porting strategy this table feeds into.

This repo now has two top-level parts:

```
/            The Angular app (angular.json, package.json, src/, public/) — the real deliverable
/prototype   React + Vite design prototype (source of visual truth — "vibe design" output)
/docs        Architecture, rules, data models, design system, migration plan (this file included)
```

The prototype is not meant to ship. It exists to iterate on UX/visuals fast. The Angular app is
the real deliverable — build every feature there, using the prototype only as a visual/behavioral
reference and `/docs` as the binding spec.

**Why the Angular app doesn't track every prototype iteration:** trying to keep it in sync with
every prototype tweak would be wasted effort — the prototype's shape will keep changing until
design is finalized. Instead, the Angular app only picks up features once they're ported per
`MIGRATION_PLAN.md`'s phase list, and this doc's mapping table is refreshed periodically (not
after every prototype commit) to track drift.

## Read these first

1. [`MIGRATION_PLAN.md`](MIGRATION_PLAN.md) — phased plan for the Angular-at-root restructuring and feature-by-feature port order
2. [`ARCHITECTURE.md`](ARCHITECTURE.md) — layering (mock-data → services → components) & domain entities
3. [`PROJECT_RULES.md`](PROJECT_RULES.md) — tech stack rules (ng-zorro-antd, SCSS, Lucide icons, localization, mock-data discipline)
4. [`DATA_MODELS.md`](DATA_MODELS.md) — canonical TypeScript interfaces (already mirrored in `src/app/core/models/types.model.ts`)
5. [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) — colors, typography, status semantics (already wired into `src/styles/theme.less`)

## What's already ported and working

| Angular path (repo root) | Status | Notes |
|---|---|---|
| `src/app/core/models/types.model.ts` | ⚠️ Drifted | Missing `JobStatus.REJECTED`, `ComparisonDocStatus.SKIPPED`, and `ComparisonJob`'s `assignedTeam`/`tags`/`rejectionReason`/`rejectedAt`/`rejectedBy` fields — added to the prototype's `types.ts` and now reflected in `DATA_MODELS.md`, but not yet ported here |
| `src/app/core/services/agent.service.ts` | ✅ Ported | Wraps `mock-data/agents.mock.ts` |
| `src/app/core/services/tracking.service.ts` | ✅ Ported | Wraps `mock-data/tracking.mock.ts` |
| `src/app/core/services/workflow.service.ts` | ✅ Ported | Wraps `mock-data/workflows.mock.ts` |
| `src/app/features/dashboard` | ✅ Ported, standalone, routed at `/data-comparison/jobs` | Clean — no Tailwind, mock data wired |
| `src/app/features/exdoc/workflow-builder` | ✅ Ported, standalone, routed at `/exdoc/workflow-builder` | This is the **generic** builder (`WorkflowBuilder.tsx`) — not the Data Comparison one, see below |
| `src/app/layout/shell` | ⚠️ Partial | Sidebar/header structure only — nav tree, permissions, and language toggle from `Layout.tsx` not yet ported. Note: `App.tsx`'s default landing view was changed 2026-08-20 from ExDoc tracking to the Data Comparison job list (`currentView` initial state `DATA_COMPARISON_JOBS`; `Layout.tsx`'s own `activeMenu` default was updated to match, `'comparison_jobs'`) — carry this default into the ported shell/router rather than defaulting to tracking. |

## What still needs porting

Every row below is a prototype component with no Angular equivalent yet. Suggested target paths
follow the `src/app/features/<area>/<name>.component.ts` convention already used by `dashboard` and
`workflow-builder` — feel free to adjust as the real routing/IA is finalized.

| Prototype source | Suggested Angular target | Sidebar area (per current design) |
|---|---|---|
| `components/UploadPage.tsx` | `features/exdoc/upload-page` | ExDoc → อัปโหลดไฟล์เอกสาร |
| `components/TrackingPage.tsx` | `features/exdoc/tracking-page` | ExDoc → รายการการติดตามเอกสาร |
| `components/ExtractionView.tsx` | `features/exdoc/extraction-view` | ExDoc (detail view) |
| `components/AgentList.tsx` | `features/agents/agent-list` | (agent.service.ts already exists) |
| `components/AgentForm.tsx` | `features/agents/agent-form` | (agent.service.ts already exists) |
| `components/DataComparison.tsx` | `features/data-comparison/job-list` + `features/data-comparison/job-detail` (split recommended — see note) | Data Comparison → รายการงาน (**not started**, missing from this table until now — 12,940 lines as of 2026-10-20, by far the largest single file in `/prototype`; not the same component as `ComparisonWorkflow.tsx` below, which is a separate/unrelated 359-line widget). The Job board's Shipment stat row has 5 cards (2026-11-24): labelled in Thai งานทั้งหมด / รอดำเนินการ / กำลังทำ / เสร็จสิ้น / ถูกตีกลับ (total, unfinished, my pending, completed, rejected, with ClipboardList / Hourglass / PlayCircle / CheckCircle2 / Undo2 icons; each card is a button that sets `shipmentStatusFilter` (ALL / PENDING / MINE / DONE / REJECTED — same state as the Status dropdown, separate from the job-list `statusFilter`; clicking the active card clears it); `isRejected` on `getShipments()` — any job of the shipment is `REJECTED`) |
| `components/CreateJobModal.tsx` | `features/data-comparison/create-job-modal` | Data Comparison → รายการงาน (modal) |
| `components/GenerateReportModal.tsx` | `features/data-comparison/generate-report-modal` | Data Comparison → รายการงาน (สร้างรายงาน drawer) — new since the last scan: row select/delete/bulk-action toolbar, per-file report management |
| `components/ComparisonWorkflow.tsx` | `features/data-comparison/comparison-workflow` | Data Comparison |
| `components/DataComparisonWorkflowBuilder.tsx` | `features/data-comparison/workflow-builder` | Data Comparison → จัดการเวิร์กโฟลว์ (**not started** — 4,248 lines, the biggest single port in this list; do not confuse with the already-ported generic builder at `features/exdoc/workflow-builder`) |
| `components/ManageRule.tsx` | `features/data-comparison/rules/manage-rule` | Data Comparison → Compare rules — rules persist in localStorage key `bizx_compare_rules_v12` (see the demo-data note in the `DataComparison.tsx` scope note: Data Comparison *reads* this key for the Incoterm demo) |
| `components/RuleList.tsx` | `features/data-comparison/rules/rule-list` | Data Comparison → Compare rules |
| `components/RuleMatrix.tsx` | `features/data-comparison/rules/rule-matrix` | Data Comparison → Compare rules — gained a `VALUE_GROUPS` compare type (2026-10-20): if a field in a reference document is one of a list of values, the checked field must be one of another list (exact or contains), several cases + a fallback (compare normally / ask a reviewer / skip); fields are stored on the cell as `vgRefDoc`, `vgRefField`, `vgCases[{id,when[],accept[]}]`, `vgMatchMode`, `vgElse`; and an `ITEM_MATCH` compare type (2026-11-24) (industry-neutral) that pairs the lines of an item-grouping document (shipped on the Form FTA) with the items of a reference document by name — see `docs/DATA_MODELS.md` §6; the Field Name column is fixed at 280px and long names wrap; the compare-type colour legend above the matrix lists `ITEM_MATCH` (lime) |
| `components/compareRulesSeed.ts` | `features/data-comparison/rules/` (a seed/migration helper — port only if the demo data is kept) | Shared by `ManageRule.tsx` and `DataComparison.tsx`: seeds the Incoterm value-groups cells on the Shipping Doc Matching rule's Header section and runs a one-time localStorage upgrade (flag `bizx_vg_incoterm_seeded_v3`) |
| `components/DocTypeMaster.tsx` | `features/settings/doc-type-master` | Settings — page lives at its own URL `/doc-type-settings` (hand-rolled `pushState` sync in `App.tsx`, like `/ocr-turning`) with three tabs: Doc Type, **Datasets** (new 2026-12-03), Label Schema. |
| `components/DatasetSettings.tsx` + `components/datasetStore.ts` | `features/settings/dataset-settings` (+ a dataset service) | Settings — Datasets tab, modelled on the UAT site's Settings > Datasets: list / card views, a drawer editor (plain fields, one primary `lineItems` table with columns, extra row arrays, computed `sum` fields with an optional filter), delete confirm. Persisted in localStorage `bizx_datasets_v1`; `useDatasets()` keeps the Label Schema editor in step. The seed is a trimmed copy of UAT's shape (Invoice, Packing List, Bill of Lading, PO/PI). Port: replace the store with the `/dataset-definitions` API. |
| `components/LabelSchemaSettings.tsx` | `features/settings/label-schema-settings` | Settings — `DEFAULT_SCHEMAS` reworked 2026-08-05 to strict 1 schema : 1 doc type (15 entries matching `App.tsx`'s `docTypes`); each schema also carries a required `assignedTeams: string[]` (multi-select, `'ALL'` sentinel collapses/disables the rest — added 2026-08-14), localStorage key now `bizx_label_schemas_v7`; port must preserve that shape, not the old grouped-schema model. Each per-doc-type `DocTypeSchemaConfig` also got an `extractionMethod?: 'ai' \| 'xml' \| 'excel'` field (default `'ai'`) plus `xmlSampleFileName?`/`excelSampleFileName?` (added 2026-08-24) — a 3-way toggle per doc type block picking how that doc type is read (AI/LLM prompt hint vs. XML path mapping vs. Excel cell mapping); the XML/Excel modes only store the picked sample file's *name* so far, no real path/cell mapping UI or parsing yet — that's still open scope if/when this ports. **Editor UI v2 (2026-12-03):** a v1 / v2 switch in the list toolbar (stored in localStorage `bizx_label_schema_ui`, default v1) picks the editor opened by create / edit. v1 is the side drawer above; v2 is a full-screen drawer (`components/LabelSchemaEditorV2.tsx`, mock data in `components/labelSchemaV2Mock.ts`) copied from a sketch artifact: sample document on the left, the fields the system "read" on the right (value, central name, type, on/off), a nested drawer per field (the artifact's step bar was dropped; the container is full width), missing central names, Rule Set coverage, multi-page rules and table quirks. Each field row has icon actions on the right (on/off switch first, then edit, then delete, each with a tooltip); delete opens a confirm modal (also from the "Delete this field" button in the field drawer) and only removes the field from the form — it persists on Save. The add-field panel lets you pick the section (header / line items / footer) and a type from the artifact's list of 7 (text, integer, decimal, date, currency, yes/no, shipping mark; `currency` and `shipmark` are stored as plain strings in `SchemaLabel.type`, like the others). v2 edits the same form state as v1 and saves the same schema. `SchemaLabel` gained optional `canonical?` (`undefined` = proposed from the field name, `''` = not mapped) and `enabled?`, and `DocTypeSchemaConfig` gained `sampleFileName?`. Only name, description, teams, doc types, method, sample file names and per-field name / type / description / central name / on-off are saved; the multi-page rules, table quirks, transforms and "is this value right" answers are screen-only, and the sample document is drawn from the schema's own fields, not read from a file. **v1 drawer brought level with UAT (2026-12-03):** `components/LabelSchemaV1Extras.tsx` holds the extra panels, wired in `LabelSchemaSettings.tsx`. Per schema: sample document (name only; PNG/JPEG/WEBP ≤5 MB or Excel ≤15 MB, upload only after the first save), page-merge rules and a Merge Policy (last-page-wins, row continuation, lead lines, attachment fill, key fill, carry forward, compose). Per doc type: default template (saving moves the default off other schemas of the same doc type), Excel options (all sheets, read mode ocr / markdown / cells), "convert into a Dataset" with "fill fields from the Dataset", constants for central names, main/sub row split, dataset fallbacks. Per field: 10 types (text, number, float, yes/no, date, currency, shipping mark, array, group, sum), collapse rows, Excel cell / XML path, table role and Excel table bounds, sum field + filter, several central names with transforms and custom keys. The field list is laid out like UAT (compact bordered rows, drag handle to reorder across Header / Description / Footer, one "Schema Fields" header with a field-types help popover). New optional fields on `SchemaLabel` / `DocTypeSchemaConfig` / `LabelSchema` (`canonicals`, `transforms`, `collapseRows`, `isDefault`, `datasetDefinitionId`, `mergeRules`, `mergePolicy`, `sampleDocumentName` …) are saved but nothing reads them yet. The "pick from file" buttons for Excel cells / XML paths are disabled until a sample-file viewer exists. **Teams removed (2026-12-03):** schemas are shared across the whole organisation; neither editor has a team picker and every save writes `assignedTeams: ['ALL']` (the field stays on the type). **v2 sample change:** picking a new sample file (AI method) previews it (image / PDF iframe) and re-reads it: after a short "reading" state the field list is rebuilt from `proposeLabels()` in `labelSchemaV2Mock.ts`, which only *guesses* the document kind (invoice / packing list / B/L / PO) from the file name — no real OCR yet; a real read would need pdf.js text extraction (already in the project via `react-pdf`) and an OCR library for images. **v2 sample file rules (2026-12-03):** the sample must be jpg, png, pdf, xml, xls or xlsx (`ACCEPT` / `kindOfFile()` in `LabelSchemaEditorV2.tsx`); its kind decides the allowed read methods (`methodsFor()`): image / PDF → AI only, Excel → AI or Excel (Excel preselected), XML → XML only — the other radios are disabled and the method is switched when a file is picked. Previews: image, PDF (iframe), Excel (first 60 rows × 26 columns per sheet via the `xlsx` package, real sheet names feed the "sample sheet" select), XML (text). The Excel options box mirrors UAT: read mode, read all sheets, sample sheet (saved as `xlsxReadMode` / `xlsxAllSheets`), plus the API-only "columns the AI reads" / "rows per pass" shown read-only; clicking cells to fill `xlsxRef`, "AI find cells" and the stop-condition / part drawer are not built. **v2 create flow (2026-12-03):** v2 takes exactly one document type per schema (a single searchable select, no add button or tabs; changing it after fields exist asks first and clears the fields, sample and read state — v1 still allows several). A doc type with no fields yet shows a setup card instead of the field list: (1) pick the Dataset (defaulted from the doc type by id alias / name overlap in `datasetsFor()`; locked when only one matches, selectable when several do, free choice or empty when none), (2) upload a required sample (PDF or image), (3) press "Start creating the schema", which runs the simulated read above. "Save Template" is disabled until every doc type has been started and no read is running; schemas that already have fields (edit mode) skip the step. The chosen Dataset is saved in `DocTypeSchemaConfig.datasetDefinitionId` (same field v1 uses) and named under the template title; the central names in the table still come from the mock set (`slotOf()` in `labelSchemaV2Mock.ts` translates them to the Dataset's key names, e.g. `exporterName` to `sellerName`). **v2 missing central names (2026-12-03):** the box "central names in the Dataset this template lacks" now lists the picked Dataset's own keys (header fields plus `lineItems.<column>`, computed sum fields left out; with no Dataset picked it falls back to the three mock names) that no enabled field covers, in a scrollable list. Per row: "Not on this document" marks it as absent; "Yes, look again" matches the key by name (`findFieldFor()`, small synonym table, name only, no OCR) against fields not yet explicitly mapped and, on a hit, sets that field's central name and the row disappears. With no hit the row shows a "not in the schema yet" badge, the look-again button again (left) and a solid primary "Create schema from this dataset" button (right), which adds a field for the key (line-item column to the table section, others to the header; Dataset type mapped to the schema type) and the row disappears. Pressing it first opens a small dialog asking which part of the document the field belongs to (Header / Description / Footer; default Description for a line-item column, Header otherwise). The field drawer got the same three-way choice ("which part of the document is this field in", top-level fields only) so a field can be moved between sections; it is saved in `SchemaLabel.section`. Answers reset when the doc type or Dataset changes. **v2 Rule Set box (2026-12-03):** the right-hand box now reads "Rule Sets that use this template": a summary tag ("all complete" / "N incomplete"; each card says "Missing N fields" or "Complete"), a line with the number of Rule Sets, compared documents and fields read, then one card per Rule Set (status tag, "compared with" document chips, progress bar, and one row per missing central name with the documents it is compared against and an "Add field" button that opens the same section dialog). A template no Rule Set uses shows a dashed empty state explaining what will appear once a rule uses it. Data is mock (`RULE_USAGE` by doc type in `labelSchemaV2Mock.ts`, replacing `RULE_SETS`); a real version would read the rules saved under `bizx_compare_rules_v12` (rows with `schemaId` / `schemaField` per document column) and match `schemaField` against the schema's field names. The paragraph under the sample document explaining the dashed read areas and yellow merge bars was removed. v2 is a design trial: nothing to port until the team picks one. |
| `components/MasterDataSettings.tsx` | `features/settings/master-data-settings` | Settings |
| `components/JobPresetSettings.tsx` | `features/settings/job-preset-settings` | Settings |
| `components/WorkflowList.tsx` | `features/exdoc/workflow-list` | ExDoc / generic workflow list |
| `components/Tooltip.tsx` | `shared/tooltip` | Cross-cutting |

**`DataComparison.tsx` scope note** (added here since the file has no prior entry to attach this
to): it covers the whole "รายการงาน (Job)" area end to end — job list, shipment grouping (jobs
sharing a `reference` string) with its own sub-job list view, job detail with the compare table
(Header/Description/Footer/Summary sections, sticky dataset selector for jobs with multiple
datasets), the Replace & Merge upload flow (per-file page range or, for `.xlsx`/`.xls`, a sheet-tab
picker defaulting to the first sheet — pages-to-read doesn't apply to Excel or image uploads),
activity logs, and report generation. Recent additions (as of 2026-09-11) worth knowing about before
scoping a port: the differences-filter drawer (portal-rendered, not a dropdown) gained a per-field
value filter (chip input, OR-matched substring against source + every target value) and a
Matched/Unmatched/Both status section, both staged in a draft copy and only committed on an
explicit Apply/Clear pair of buttons; and the shipment title got inline rename (pencil icon →
input sized to the text via the `size` attribute, Enter/blur commits, Escape cancels, blocked from
colliding with another shipment's name since that would merge the two groups). Given the size, this
is a strong candidate to split into multiple Angular components rather than porting 1:1.

Additions since then (as of 2026-10-20), all in `DataComparison.tsx`:

- **Replace & Merge upload** — per-file *template* picker (`{Doctype}_Generic` first/default, then a
  medium- and a low-confidence brand template; badge colours: green ≥ 90, orange 70–89, red < 70),
  template preview popup (mimics the browser PDF viewer), low-confidence warning, a per-file
  "let the system learn from this document" checkbox (only for orange/red templates, default on),
  and an optional per-file **Invoice No.** (tells the system which invoice a document that doesn't
  print one belongs to, e.g. a packing list in a multi-invoice shipment; suggestions come from
  `job.datasets`, the value is only written to the activity log so far — nothing matches by it yet).
  The "Done" (เสร็จสิ้น) button enables once every *uploaded* document matches, uploaded-or-not
  documents are ignored.
- **Skip compare drawer** — list of rules (section, field, documents) that exclude cells from
  comparison; skipped cells are ignored when a document's status is recomputed.
- **Cell bug reports** — hovering a field cell shows a bug icon (`renderCellBugButton`); it opens a
  drawer with the cell's context (a foldable panel — `bugInfoOpen`, folded it shows a one-line summary, and it opens folded when the cell already has reports —
  field, doc type, flow, shipment / job, section, item, dataset,
  shown / compared value, result, rule) and a free-text box. Several reports per cell are allowed; a cell
  with reports keeps the icon visible with a count badge. A toolbar bug button (count badge) opens a list
  of all reports on the open job; clicking one opens its cell's drawer with that report highlighted. A
  cell is keyed by job + dataset + doc + section + item + field (`bugCellKeyOf`). Prototype only: reports
  live in component state (`bugReports`) and are kept in localStorage (`bizx_bug_reports_v1`, with their
  history-log entries in `bizx_bug_logs_v1`) so they survive a reload; nothing is sent anywhere. A report has a description and an
  optional expected value; each report can be edited or deleted (delete asks for confirmation), and every
  add / edit / delete is written to the job's history log (`ocrLogs`, actions `BUG_ADD` / `BUG_EDIT` /
  `BUG_DELETE`, via `logBugReport`) — an edit logs the previous text after the new one.
- **Field matching rules drawer** — one toolbar button / one drawer with two rule kinds, both
  multi-rule per job and kept in client-side state keyed by job id (not persisted):
  *add up numbers* (`MergeFieldRule`: fold a document's leftover rows into the main document's items
  by a user-picked key field and sum chosen numeric fields) and *join text* (`ComposeFieldRule`:
  build one target-document field, e.g. the customs XML's description, from several main-document
  fields — order, separator and compare mode `exact|loose|contains` are user-chosen; the system also
  suggests a rule by spotting the invoice's values inside the XML's text).
- **Unmatched section** — rows a document splits that have no counterpart in the main document
  (`part: 'Unmatched'`) render as their own amber block with a "merge these items" button that
  opens the drawer above.
- **BL / AWB column** — the Bill of Lading column is *displayed* as "BL / AWB" (`docLabel()`; the
  underlying doc key stays `Bill of Lading` / `B / L`), and uploading into it asks per file whether
  it is a Bill of Lading (default) or an Air Waybill (`docKind: 'BL' | 'AWB'`); the template list
  follows the choice (`Bill of Lading_Generic` / `Air Waybill_Generic`) and the choice is written to
  the activity log. Compare rules still call the doc type "Bill of Lading (BL)".
- **Teams** — the "CDS shipment" preset and the first two flows of the 4-flow CDS demo shipments
  are assigned to the `cds` team (flows 3–4 stay `customs`); the app's default current team is now
  `cds` (`App.tsx` `currentTeam`, also the fallback in `Layout.tsx` / `DataComparison.tsx`).
- **Dataset selector** — jobs with `datasets` get a "select dataset" row, now pinned to the left
  while the table scrolls horizontally; document status badges follow the selected dataset.
- **Demo shipments** ("Merge field value", "Compose field value", "Incoterm by freight terms") use **hand-built result
  sets** (`getMergeFieldValueDemoResults`, `getCompositeFieldDemoResults`,
  `getValueGroupDemoResults`) instead of the general generator, plus `applyUserCellEdits` so manual
  OCR edits (stored per item as `<doc>_<field>@<group>`) and "confirm value" still work on them.
  This is demo scaffolding — in a real port the comparison results come from the backend, so don't
  port these functions, only the UI they exercise. The Incoterm demo reads the `VALUE_GROUPS` cells
  from the localStorage rules (`readValueGroupRules`), and flow 3 of "Compose field value" pairs the grouped Form FTA lines with declaration items via the `ITEM_MATCH` cell (`readItemMatchRule`, `matchItemName`, data in `COMPOSE_FTA_LINES`); the HS Code demo cells show the latest
  older-edition code (`xxxx.xx (HS year)`) under the current 6-digit HS code, informational only.
- **Merge vs Compose shipments** (2026-12-08) — the old single "Merge field value" shipment is split so
  each shipment has only one flow in review at a time (flows must finish in order): "Merge field value" =
  flow 1 READY (`job-mfv-a`), flow 2 REVIEW (`job-mfv-b`, merge demo), flows 3-4 NEW (`job-mfv-e/f`);
  "Compose field value" = flows 1-2 READY (`job-cfv-a/b`), flow 3 REVIEW (`job-mfv-c`, compose demo),
  flow 4 NEW (`job-mfv-d`). The old "flow 3 stays openable" exception (`job-mfv-c` in the job-list
  `isBlocked` and in the stepper) is gone.
- **Label Schema v2 multi-page section** (2026-12-09, `LabelSchemaEditorV2.tsx`) — retitled "ไฟล์ที่มีหลายหน้า" with two
  numbered blocks: (1) which pages are one document — "ไม่รวมหน้า" (default) vs "รวมหน้า"; (2) tidy untidy table rows
  (the `QUIRKS` cards). The merge option holds a **list of merge conditions** (`mergeRules` state, screen-only, shape
  mirrors `MergeRule` in `LabelSchemaSettings.tsx`: field / op same|contains|regex|num / value / ignoreCase / onMissing
  join|split): each condition is one card with a one-line summary plus edit (pencil, expands an inline form) and delete
  (trash); "+ เพิ่มเงื่อนไข" appends a new condition and opens it; with zero conditions an empty-state hint shows and the
  before/after example is hidden. The word/regex input shows only for contains/regex, tolerance only for numbers, "ignore
  case" is hidden for numbers. Copy says a page meeting ANY condition joins the previous document — an assumption, confirm
  against the backend before porting. Only the "see attachment" quirk (`attach`) depends on merging, so it is disabled
  with a hint when "ไม่รวมหน้า" is chosen. The header tag counts what is actually switched on. Block (2) shows every table tidy-up
  (`QUIRKS`) as a card with a small before → after picture (`QUIRK_UI` + `QuirkMini`: plain-Thai title/description and mini
  tables, yellow = wrong cell, green = fixed cell; the tables are hand-written demo data, except "ดูใบแนบ" which mirrors
  the Bill of Lading sample). Cards are split into "ใช้อยู่ (N)" ("เอาออก" button) and "ปัญหาอื่นที่เลือกเพิ่มได้ (N)"
  ("+ ใช้ข้อนี้" button), no hidden picker. Quirks have no parameters yet, so no edit form; add one like the merge
  conditions if the backend gives them settings. The "More settings (optional)" box at the bottom (renamed from
  "Advanced settings") also got plain wording and its hint now names the on-screen block "ชื่อกลางใน Dataset ที่
  Template นี้ยังไม่มี".
- **Label Schema v2 plain-language pass** (2026-12-14, `LabelSchemaEditorV2.tsx`) — the rest of the drawer got the same
  treatment as the multi-page block, wording only, no behaviour change: title "ตั้งค่าแบบฟอร์มเอกสาร…" + a 3-step strip
  (name/type → upload sample → check what was read); the "picks so far / v1 140 clicks" counter row and the prototype
  disclaimers ("does not read the real file") are gone; summary tags read "พร้อมใช้ / ยังไม่ได้จับคู่กับ Dataset / ปิดอยู่"
  with a hint that unmatched items still save but compare rules will not use them; table headers "ข้อมูลที่ต้องการ / ค่าที่
  ระบบอ่านได้ / จับคู่กับ Dataset / รูปแบบข้อมูล"; "Add field" → "เพิ่มรายการข้อมูล"; the missing-names box is now "ข้อมูลที่ระบบ
  ยังหาไม่เจอ (N)" and the Rule Set box "กฎเทียบข้อมูลที่ใช้แบบฟอร์มนี้" (missing counts as "ขาด N รายการ"). Terms: central name =
  "ข้อมูลกลาง / จับคู่กับ Dataset", Template = "แบบฟอร์ม". Not done: changing a field's format inline in the table, and a
  single "add all missing" button in the rule-set box.
  The two buttons that open the "สร้างสคีมาด้วย dataset นี้" dialog (missing-names box, and each rule-set card's missing row)
  are both labelled "สร้างสคีมา" now (were "เพิ่มเป็นรายการข้อมูล" / "เพิ่ม field"); the manual dashed "+ เพิ่มรายการข้อมูล"
  under the table is now "เพิ่มสคีมา" too.
  Term pass: "สคีมา" (EN "schema") is now the single word for one extracted entry across the drawer (toasts, hints, empty
  states, rule-set counts "ขาด N สคีมา", edit/delete dialogs); it replaced field / ฟิลด์ / รายการข้อมูล / รายการ. Left alone on
  purpose: invoice line items ("ตารางรายการสินค้า"), Excel cells ("ช่อง") and the merge-condition "ดูช่อง". /docs pages were not
  checked for the old words.
  The "ข้อมูลที่ระบบยังหาไม่เจอ" box also has an info icon (ⓘ tooltip) after its title: explains the two answers per row ("not on
  this document" = nothing more to do; "look again" = system retries, links to an existing schema if one matches, else shows
  "still not found" and "สร้างสคีมา" adds one by hand).
  The Rule Set box has an info icon (ⓘ tooltip) after its title explaining what the box is for: compare rules pull values
  from this template, a missing item makes the rule unable to compare so the result shows a mismatch, and "สร้างสคีมา" adds it.
- **Summary section demo with 3 invoices** (2026-12-18, `DataComparison.tsx`, job `job-summary-c` = IDM-0003 of the "Summary section"
  shipment, flow 3) — the 50 mock line items are split across three invoices (`SUMMARY_DEMO_INVOICES`: INV-26-0201 items 1-20,
  INV-26-0202 items 21-36, INV-26-0203 items 37-50), so the dataset selector shows them one by one (own header via
  `DATASET_FIELD_OVERRIDES`, own items renumbered from 1, own Footer totals) while the Summary section always totals all three
  (Quantity 3,610, Amount 132,225.00, Gross weight 1,250.00, Freight/Insurance/Ex-work from per-invoice values). Meaning of the Summary
  section: it adds up the uploaded files **per document type (per column)**, e.g. 2 packing lists and 3 invoices are summed in their own
  columns. The header chip reads "รวมยอดจากไฟล์ที่อัปโหลด แยกตามประเภทเอกสาร". Every Summary cell with a number has an ⓘ tooltip
  ("ยอดนี้ได้จากการรวมค่า" / "รวม <field> จากไฟล์ <doctype> ที่อัปโหลดทั้งหมด N ไฟล์", one line "<doctype> ไฟล์ที่ i (<invoice no.>): value",
  then the sum equation); cells showing "-" (doc not uploaded / not read) get no tooltip. The demo gives every doctype the same 3 files
  (one per invoice); different file counts per doctype are not modelled yet. Summary cells stay purple everywhere (no green/yellow
  row tint, also for "-" cells). Flow 3 of this job now has the 8 doctypes of the real flow (DRAFT ใบขนสินค้า, Invoice, Packing List,
  Bill of Lading, FREIGHT INVOICE, HS Code, FORM FTA (ORIGINAL), INSURANCE SHEET; the first, FREIGHT INVOICE, FTA and insurance are not
  uploaded, HS Code is uploaded but unread) instead of the merged "รวมข้อมูลทั้งหมด (Flow ก่อนหน้า)" column. The Summary rows are built
  when the job has "ใบขนสินค้า", "DRAFT ใบขนสินค้า" or "Import Dec." among its docs. `job-summary-d` (flow 4) still has a single invoice.
- **"Read all files" toolbar button removed** (2026-12-18, `DataComparison.tsx` job-detail toolbar) — the green pulsing scan icon
  (bulk OCR of every received file, tooltip "อ่านไฟล์ทั้งหมด") is gone; files are now read one document at a time from each column header.
  The `btnBulkOCR` translation key is left unused.
- **Row colour ignores unread documents** (2026-12-18, `getRowCompareInfo` in `DataComparison.tsx`) — a doc that is uploaded but not read
  yet (RECEIVED), still extracting or errored has no values, so its cell no longer counts as a non-matching compare cell. Before, one
  such column (e.g. HS Code in IDM-0003) turned every otherwise-matched row yellow. Missing (not uploaded) docs were already skipped.
- **UNMATCHED header badge counts only really-compared cells** (2026-12-18, `mismatchedFileNames` and `getEffectiveDocStatus` in
  `DataComparison.tsx`) — a MISMATCH on a "no rule" cell (shown blank), a skipped field, or a cell that is not in the document / main
  document no longer turns the column's badge (or the job-level doc status) to UNMATCHED. Before, the demo's forced mismatch on the
  first two header fields could land on a blank no-rule cell and leave a red column with no visible wrong value. Still random in the
  demo: the 70/30 MATCHED/MISMATCHED roll when a single document is read (`handleOCRFiles`).
- **Summary tooltips per document type + file count / schema in column headers** (2026-12-18, `DataComparison.tsx`) —
  (1) Summary cell tooltips now list the files of THAT column's document type (`SUMMARY_DEMO_DOC_FILES`, job `job-summary-c`:
  Invoice 3 files INV-26-020x.pdf, Packing List 2 files PL_SHA_000x.pdf, BL / AWB 1 file; any other doctype = 1 file named after it):
  "รวม <field> จากไฟล์ <doctype> ที่อัปโหลดทั้งหมด N ไฟล์", one line `[<doctype> ไฟล์ที่ i] <file>: value`, then the equation. All doctypes
  still add up to the same totals because the demo docs match each other. (2) Like the UAT site, every read column header now shows a
  file-count button ("N ไฟล์" → popover "ไฟล์ในคอลัมน์นี้ N ไฟล์" with the file names, portal + fixed position, closes on outside
  click / scroll / resize; `colFilesPopover` state) and a chip with the label schema (OCR template) name from `getDemoSchemaName`
  (demo values, not read from the Label schema page). Files come from `getDemoColumnFiles` (real names only for job-summary-c, 1 file
  elsewhere). Not shown for not-uploaded / unread columns (their overlay covers the header). The header has two heights: expanded
  112px and collapsed 98px once the table is scrolled; both show the status row, the name, the "N ไฟล์" button and the schema chip (the
  collapsed one only tightens the spacing). The dataset selector sticks at `top-[112px]` / `top-[98px]` and the section headers
  at `top-[148px]` / `top-[134px]` (with selector) or `top-[112px]` / `top-[98px]` (without) — change all of them together with the
  two `h-[112px]` / `h-[98px]` header cells if a height changes again.
- **Header collapse no longer jitters** (2026-12-18, `handleTableScroll` in `DataComparison.tsx`) — the collapse threshold is 120px
  (was 24px) and it expands again only at the very top. The sticky header shrinks when it collapses (14px now, 64px at first) and browsers with scroll
  anchoring pull `scrollTop` back by that much to keep rows still; with the old 24px threshold that dropped it under the expand
  threshold and the header flapped between the two states. Keep the collapse threshold above the header's height change.
- **Packing list: warn when no invoice no.** (2026-12-18, `DataComparison.tsx`) — a packing list can come without the invoice no. printed on
  it, so it can't be paired with its invoice, and several PL files without one get summed together (wrong totals). Packing lists only
  (`isPackingListDoc`). (1) After a PL is read (`handleOCRFiles` OCR-done timer) and no invoice no. was given for it, a modal
  (`plInvoiceWarning`) says "เอกสาร Packing List ยังไม่ได้ระบุเลข Invoice" (the full doc name, not "PL") in plain, semi-formal Thai (no colloquial "หน่อย") plus an always-shown blue info note (the user may have
  uploaded only the first PL so far): "if there are several PLs, add the invoice no. to each, otherwise their totals are summed" (both texts use the same semi-formal register: ทราบ / กรุณาระบุ / หากมี), with
  "ไว้ทีหลัง" / "ไปใส่เลข Invoice". The modal copies the app's warning-dialog style from `App.tsx` (the "cannot delete an active workflow"
  dialog): dark blurred overlay, `rounded-2xl` centered card, 48px amber `AlertCircle`, `text-xl font-black text-[#010136]` title, two equal
  `h-[40px]` uppercase buttons (outline + `#1F5DF9`). (2) The button opens the OCR preview in a new tab with `?focus=invoiceNo`
  (`openDocPreviewInNewTab(jobId, doc, 'invoiceNo')`), which scrolls to, focuses and rings the new **Invoice No** field on top of the PL's OCR
  panel (value lives in `tempOCRData[PL_INVOICE_NO_FIELD]`, saved with "บันทึกข้อมูลแก้ไข"). It is an antd AutoComplete: free text plus the
  invoices of the flow (`job.datasets`, else the Invoice column's file names); hints: no invoice uploaded in the flow -> "โฟลว์นี้ยังไม่มีการอัปโหลด Invoice
  จะจับคู่ไม่ได้", typed value not in the flow -> "ไม่พบเลขนี้ในโฟลว์ อาจจับคู่ไม่ได้". (3) Given invoice nos are remembered in `plInvoiceNos`
  (`${jobId}::${doc}::${subFileId|'upload'}`, also set when every PL file got an Invoice No. in the upload modal) so the warning is not repeated.
  Demo limits: state is per tab (the new tab starts fresh), the new tab is blocked inside the Browser pane (falls back to same-tab navigation),
  and "no invoice no." means "nobody gave one", not read from the file. (4) New demo shipment **"PL without Invoice No"** (`job-plinv-a..d`): flow 2
  (SDM-0002) has Invoice (2 files, with the dataset selector INV-26-0301 / INV-26-0302: `SUMMARY_DEMO_INVOICES['job-plinv-b']` splits the 50 mock items 28 / 22, `DATASET_FIELD_OVERRIDES['job-plinv-b']` gives the 2nd invoice another consignee / route) + BL + 2 PL files, all read and compared (file names now come from `getFooterSumFiles`, see "Where a footer total came from";
  since 2026-12-24, see "Main column must be a read file"). To see the modal, upload a Packing List with the column's upload button
  (read from the code, not re-tested by uploading). Second demo shipment **"PL with no Invoice file"** (`job-plnoinv-a..d`) is the other case: flow 2 has
  NO invoice uploaded (Invoice column MISSING), 1 PL + BL read and compared — same modal (by uploading a PL), and the Invoice No. field shows the amber "no invoice uploaded in this
  flow" hint with nothing to pick ("has an invoice" = a doc whose name contains "invoice", not freight/insurance, with status not MISSING).
- **Demo seed: document columns per flow** (2026-12-23, `DataComparison.tsx`): every job on the four chained workflows now carries the
  full `docTypes` list of its workflow definition, extra ones seeded `MISSING` (they do not block "Done"): PO/PI Matching 2, Shipping
  Doc Matching 6, Import Declaration Matching#1 8 (`ใบขนสินค้า` stands for "Import Dec."), Import Declaration Matching#2 5. Deliberately
  unchanged: "Combine all flow2 into 1column in flow3" keeps 3 columns in flow 3 (the demo is the combined column), and "Multi-dataset
  Demo" keeps Invoice + Packing List on its PO/PI Matching job. Also seeded as already compared (not `OCR_DONE`), because the seed
  never triggers the comparison that two read files start at runtime: `job-plinv-b` Invoice + BL, and `job-003b` CONTROL SHEET.
  When adding a demo job, seed two or more read files as `MATCHED` / `MISMATCHED`.
- **Main column must be a read file** (2026-12-24, `DataComparison.tsx`) — (1) the generic mock builder picks the Main document
  only among read files (not `MISSING` / `RECEIVED` / `EXTRACTING` / `ERROR`); when the usual one is not there (PL with no Invoice)
  it takes the Packing List, else any read file. (2) The random "no compare rule" blanks never hit the Main cell. (3) Seed fixes,
  where an unread Packing List was showing values: `job-plinv-b` PL read; `job-plnoinv-b` PL + BL read and compared (status `NEW`
  to `PENDING`); `job-010a` PL read. Swept all 42 openable sub-jobs (11,707 rows): no values under unread columns, no judged row
  without a Main cell on open jobs (finished jobs do not show the MAIN chip).
- **Own addresses for the shipment and job pages** (2026-12-25, `components/shipmentRoute.ts`, `DataComparison.tsx`) —
  `/shipment/<slug>` (jobs of one shipment) and `/shipment/<slug>/<job number>`, e.g. `/shipment/pl-without-invoice-no/SDM-0002`.
  Refresh and browser back / forward stay on the page; a locked job's address falls back to its shipment, an unknown shipment to
  `/`. The slug comes from the shipment name (Thai kept), so a rename replaces the address. Comment pins still treat these pages
  as `/` (`appPath()`), so older pins keep working. The OCR preview stays on `/?docPreview=1…`. No new rewrite needed (Vercel
  already serves `index.html` for any path). Demo limit: in-memory changes (rename, unlocking the next job) are gone on refresh.
- **Uploaded files count in the column header** (2026-12-25, `DataComparison.tsx`: `uploadedColumnFiles`, `getColumnFiles`) —
  files uploaded into a column are counted on top of the demo ones ("N ไฟล์" and its list, tagged "ใหม่"). "รวมกับชุดเดิม" is now
  the default in the upload modal (was "ทับชุดเดิม") and the confirm button names the chosen action; "ทับชุดเดิม" leaves only the
  new files and hides that column's Σ icons. Kept in memory only, so a refresh goes back to the demo files (not localStorage, on
  purpose). The OCR preview tab gets the list through `sessionStorage` `bizx_uploaded_column_files`, which only the preview reads.
  Demo limit: table values do not change with the uploaded file's content.
- **Where a footer total came from** (2026-12-24, `DataComparison.tsx`: `getFooterSumFiles`, `splitTotal`, `getFooterSumParts`) —
  in Shipping Doc Matching (flow 2), numeric footer fields starting with "Total" in the Invoice and Packing List columns have a Σ
  icon beside the value: hover shows the files of the shown invoice no., each value and the sum; click opens the file list (the
  "N ไฟล์" popover, `colFilesPopover.sum`), where a file opens its OCR preview with that file's own share. Demo only: both columns
  hold 2 files per invoice no. (`<invoice no.>_1.pdf` / `_2`, packing list `PL-...`; this replaces the old PL_SZX names on
  `job-plinv-b`, so header counts read 2 / 4 / 6) and each total is split 60 / 40; nothing is really added up from file contents.
  Clicking the Σ again closes the list, and the tooltip is off while it is open. `Tooltip.tsx` now forgets the hover when a
  caller empties `content`; before, the tooltip came back unpositioned in the top-left corner after the list closed.
- **Column header upload tooltip** (2026-12-24, `DataComparison.tsx`) — now "อัปโหลดไฟล์" / "Upload file" (was
  "อัปโหลดไฟล์ใหม่ (Replace)"); the modal it opens is unchanged and still offers replace or add.
- **Column file list opens the OCR preview** (2026-12-24, `DataComparison.tsx`) — each row of the "ไฟล์ในคอลัมน์นี้ N ไฟล์"
  popover opens `?docPreview=1&jobId=&doc=&file=N` in a new tab (N = 1-based position in the list) on that file. There
  `getSubFilesForDoc` mirrors the column's file list (ids `<doc>_file_N`, on purpose not `_sub_N`, which makes up different values),
  the toolbar shows the file name, and a file named after a dataset (INV-26-0302.pdf) shows that dataset's values. Demo limits: the
  new tab starts from the seed data (a file read in the old tab is not read there), the drawn document picture does not change per
  file, and the Browser pane blocks popups (same-tab navigation).
- **Comment mode** (2026-12-17, `prototype/comments/`, mounted once in `prototype/index.tsx` so it covers the app, /docs and /design-process) —
  a floating switch "Comment mode" (bottom right; only the switch itself turns the mode on / off — pressing anywhere else on the bar
  drags it, position remembered, 2026-12-22). On: pins left by others show up; "เพิ่มคอมเมนต์" enters pick mode (blue hover
  frame, click selects an element, Esc cancels), a popover shows a JPEG of the element and its surroundings with the element outlined
  (`capture.ts`, html-to-image, cropped from the smallest ancestor covering the area), a name field, a role dropdown (PO, Designer, BA,
  QA, BD, Customer) and a text area. Pins can be resolved / reopened, deleted (second click confirms), hidden all at once ("ซ่อนหมุด")
  and listed with "หมุดทั้งหมด (N)" (see **Pin list** below). Off: the page is back to normal. Name and role are remembered in
  localStorage; the mode itself in sessionStorage. No login: anyone with the link can add, resolve and delete (decided with the user),
  no replies yet. Pins are attached to an element by a CSS selector (`domAnchor.ts`: id, else nth-child path; antd portals under
  `<body>` use their `ant-*` class, wrapper divs use `:has(>div.ant-drawer)`) plus a relative x/y inside the element, and follow it every
  animation frame; a pin hides when its element is gone (drawer closed), covered by a drawer mask or clipped by a scroller. Known limit:
  rows that reorder or a changed DOM move or lose a pin (no warning box any more, removed 2026-12-22: the pin list reaches hidden
  pins, and says so when a spot is not found).
  **Look and feel (same day):** pins are an orange comment bubble (`PinIcon`: round, tail at the bottom-left corner touching the element,
  white number; resolved = grey with a tick; new-comment draft = orange with +). The popover can be dragged by its header (`startDrag`,
  offset kept relative to the pin so it follows scrolling, reset when another popover opens, clamped to the screen); its default spot
  leaves `BOTTOM_RESERVE` px free so the toolbar never covers the Resolve / delete buttons.
  **Toolbar and popover behaviour (same day):** a press outside the comment layer closes the open comment box (a half-written new
  comment is kept unless its text is still empty). The toolbar is draggable by a grip handle when the mode is on; position is stored as
  distance from the right and bottom edges in localStorage (`bizx-comment-toolbar`), clamped to the screen and re-clamped on resize.
  With the mode off it shrinks to a round floating icon + switch with a tooltip explaining what it is; the icon is a drag handle and a
  click without moving opens the mode. Both forms share one position. The tooltip says the mode is for reporting issues or
  suggestions to the Designer (click a part of the page to pin a comment, and see what the team left).
  **Shared store:** Supabase (table `comments`, schema and open RLS policies in `docs/comments-supabase.sql`), called with plain `fetch`
  (`commentStore.ts`, no SDK). Env vars `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (`prototype/.env.local` locally, Vercel
  Environment Variables for the deployed demo; Vite bakes them at build, so redeploy after changing them; `.env.example` shows the
  names). The list query leaves the image column out; a pin's picture is fetched when it is opened. Without the variables the store
  falls back to localStorage and the toolbar warns that comments stay in that browser. Checked end to end on localhost against a real
  project: add, reload, picture, delete.
  **New-comment notice (2026-12-18):** every `POLL_MS` (10 s, also with the mode off, skipped while the tab is hidden) the layer fetches
  all comments (`listAllComments`, no pictures, max 500). A comment by someone else that the visitor has not looked at counts as
  unread: red count on the round icon (mode off) or a red "ใหม่ N" chip on the toolbar (mode on), plus a toast above the toolbar with
  author, role, text and buttons "ดู" / "ปิด" (auto-hides after 9 s, shown once per comment). "ดู" turns the mode on and opens that pin
  (other page: sets the hash, or a full navigation when the pathname differs, which can reset demo state). Looked at = pin opened, or
  the mode switched on. Seen ids live in localStorage `bizx-comment-seen` (per browser, not per user); the first ever load just records
  what exists. Own comments are skipped by matching the author name saved in the comment box. Checked on localhost with a faked
  `fetch` (nothing written to Supabase).
  **Pin list and jump (2026-12-22):** "หมุดทั้งหมด (N)" replaces the "Resolve แล้ว (N)" toggle and opens `PinListPanel.tsx`: pins of
  every screen, tabs ยังไม่ Resolve / Resolve แล้ว, grouped by posting day (newest first). Clicking one goes to its screen, scrolls to
  the element and opens the pin (the toast's "ดู" uses the same path). Showing resolved pins on the page is now a checkbox at the foot
  of the panel. The app changes screens with React state, so `viewBridge.ts` holds "where am I": screens publish a part with
  `useViewPart` (`view` in `App.tsx`, `tab` in `DocTypeMaster`, `job` in `DataComparison`, `rule` in `ManageRule`) and a pin's `page`
  is `pathname + hash [~view=..&tab=..&job=..&rule=..&drawer=..]` (default screen parts left out, so older pins "/" still mean the job list; no
  table change). `Layout.tsx` follows the `change-view` event to keep the sidebar highlight right. A new screen or sub-screen needs its
  own `useViewPart`, otherwise its pins are saved as its parent screen. Extraction, agent form and builder screens fall back to their
  list. Moving to or from /docs and /design-process reloads the page.
  **Drawers, modals and pictures (2026-12-22):** jumping also reopens hidden panels. (1) The compare-setting drawer of the rule editor is
  a `drawer` part (`rowId:column:compareType`, `RuleMatrix`), so it returns to the same cell; a type that was picked but not saved
  when the pin was made is picked again through `withType` (the row opens in edit mode; nothing is saved).
  (2) Every other drawer / modal / panel: `openTrail.ts` notes which clicks (and `<select>` changes) built which part of the page; a new
  pin stores that chain as a JSON line in front of its CSS selector (`packSelector`) and jumping plays it back. Commit buttons (บันทึก,
  ลบ, ยืนยัน, ส่ง, ...) are never played. Panels opened by a timer, or reusing DOM that was already there, are not restored.
  (3) Four drawer pins were made before the `drawer` part existed. Their places were read from their pictures and are listed by pin
  id in `OLD_PIN_PAGES` (`viewBridge.ts`, used through `pinPage`), so the stored pins stay untouched. Only one picture shows the
  field (Reference / Document No., ใบขนสินค้า); the other three are assumed to be on it, and the rule (Import Declaration
  Matching#1) is an assumption. The earlier try-every-drawer search (`setPanelPlaces`) was removed. When the drawer is known and the
  wording under a pin has changed, `resolvePin(.., anyText)` takes the same spot. Measured on localhost: 0.1-0.8 s for those four.
  Each list item has "ดูรูป" (large
  captured picture + "ไปที่หมุด"). Checked on localhost: real older drawer pins; new pins in the create-shipment panel and the rule drawer
  with the POST intercepted (nothing written to Supabase). Not checked: drawers / modals inside the job detail page.
  **Bilingual drawer copy (2026-12-22, from pin feedback):** the compare type is now "เทียบความหมายด้วย AI (Bilingual AI)" (drawer
  title, dropdown option, table chip) and the Thai line in its blue box reads "ใช้เมื่อข้อมูลเขียนต่างกันแต่หมายถึงสิ่งเดียวกัน เช่น
  ภาษาต่างกัน คำย่อ หรือตัวพิมพ์ใหญ่เล็ก". The box heading "ให้ AI เทียบข้ามภาษา" and the English text are unchanged. Note: a pin is
  matched by its element's text, so after a copy change only pins that record their drawer are still placed (see above).
  The blue box also lists two examples that count as a match ("ตัวอย่างที่ถือว่าตรงกัน": ถนนสุขุมวิท กรุงเทพฯ = Sukhumvit Road,
  Bangkok; Dist. 7, Viet Nam = DISTRICT 7, VIETNAM), also from pin feedback. They are static text, shown in both languages.
  **Conditional drawer (2026-12-22, from pin feedback):** the "ตัวอย่างการทำงาน" explanation moved from the bottom to the top of the
  drawer and uses the sky-blue `DrawerInfo` box like the other types, so it is read before the settings.
  **Closing off pins whose page changed (2026-12-22):** every list item has a Resolve button ("เปิดอีกครั้ง" in the resolved tab), and
  a jump that cannot find its spot now opens the comment box in the middle of the screen (`lostId`) with a note, the old picture,
  Resolve and delete. The list has a fixed height so it does not move under the pointer when a pin leaves it. Checked on localhost with
  PATCH intercepted (no real pin changed).
- **No hover colour on the first column (2026-12-23, `DataComparison.tsx`)** — field names and the group header label ("HEADER")
  in the compare table keep their default text colour on hover. The row background highlight and the fold chevron's hover are
  unchanged.
- **Row-level confirm in the compare table** (2026-12-15, `DataComparison.tsx`: `getRowCompareInfo`, `setRowConfirmed`) —
  every compared row (at least one really compared cell; not missing or unread doc / no rule / not-in-doc / skipped; Summary rows
  excluded) gets
  one colour across ALL its cells incl. Main: green when every compared cell matches (user-confirmed counts as matched),
  yellow otherwise. The sticky first cell shows "ยืนยันใช้ค่านี้ทั้งแถว" on yellow rows that have mismatches, "ยกเลิกการยืนยัน
  ทั้งแถว" on green rows that hold confirmed cells, or a plain "ตรงกันทั้งแถว" on every other green row (since 2026-12-24 also
  when only one cell counts, so the label follows the same rule as the colour); hidden when the job is
  READY. The button just sets the same per-cell `confirmedMismatches` keys as the single-cell button (one audit log per doc), so
  cancelling one cell afterwards turns the row yellow again with no extra state. Legend got a yellow dot. Known limit (pre-existing):
  the confirm key is `job_doc_field` without the item group, so same-named fields in different ITEMs confirm together.
  **Verdict vs colour (2026-12-23):** only cells with status MATCH / SYNONYM / MISMATCH count toward the verdict. Cells waiting for
  comparison (`WAITING`) and N/A (`NA`) are ignored; before, they counted as not matching, so whole jobs that had not been compared
  showed yellow. A row that gets a colour is painted edge to edge (`rowTint` on every value cell, including "-", waiting and no-value
  cells); the sticky field-name column stays grey. A row with nothing compared has no colour and its not-compared cells are white.
  Checked on localhost by opening all 22 shipments (42 sub-jobs, 11,707 rows): no mixed-colour row, every yellow row has a
  mismatch, no green row has one. Sub-jobs whose files are not read yet have an empty table and were not checked. Known, not fixed:
  the group header's matched count can show on a job that is still waiting for comparison (seen on SDM-0002 before its seed changed).
- **Merge drawer aligned with UAT** (2026-12-15, `DataComparison.tsx`, `showRulesDrawer`) — title "รวมค่าของรายการสินค้า" (was
  "กฎจับคู่ฟิลด์"); top card with the "รวมแถวอัตโนมัติ" switch (`autoMergeRows`, screen-only, does not merge anything yet); the blue
  info text and the "สร้างรายการรวมค่าใหม่" button as in the UAT screenshot the user gave (the UAT page itself was not reachable:
  the merge button is not in that job's toolbar); list "การรวมค่าของ flow นี้ (N)" with cards = doc name + "ปรับเอง" chip +
  "จับกลุ่มด้วย" + "รวมค่า". Not built: the UAT "อัตโนมัติ" cards ("33 → 2 แถว") — the prototype has no auto-merge data.
  "Join text" (compose) rules are switched off in the UI for now (`COMPOSE_RULES_ENABLED = false` at the top of the file): no
  picker, no suggestion banners, no rule cards, the new-item button goes straight to the add-up form; code and demo data stay,
  so the compose demo job still shows its joined values in the table. Flip the flag to bring it back.
  **Auto merge is real now (demo job `job-mfv-b` only):** `autoMergeRows` defaults to on; `detectAutoMergeRule` builds a rule
  from the leftover ("Unmatched") rows (sub doc = the doc holding them, key = the first item-no / SKU text field, fields = every
  number field) and `getMockComparisonResults` applies it unless the user already set a manual rule for that doc, so the leftover
  rows are folded in by default. The drawer lists it as a card with the "อัตโนมัติ" tag, "จำนวนแถว: before → after แถว"
  (`mergeRowCounts`) and a "ปรับเอง" button that opens the form prefilled; saving makes a "ตั้งเอง" card (edit / delete icons) and
  hides the auto card; deleting it brings auto back; the switch off hides the auto card and the leftover rows return. The toolbar
  badge counts the auto card too. The "Merge field value" demo used to start with an unmerged table so the user could build the
  rule; it now starts merged (counts in the demo data are 15 → 3, not UAT's 33 → 2).
  **Merge form wording (plain Thai):** the add-up form is "สร้างการรวมค่าใหม่ / แก้ไขการรวมค่า" with three numbered questions
  (which document splits an item over rows / what tells the rows are the same item / which numbers to add up), each with a one-line
  reason; steps 2-3 stay locked until a document is picked; once all three are answered an "ตัวอย่างผลที่จะได้" box shows
  the row count before → after and one example sum (`applyMergeFieldRule` run on the demo base, demo job only). The box is dashed amber
  with an "ตัวอย่าง" chip and a note that it is only an illustration, not real data, and nothing changes until Save. Save stays
  disabled with a hint until all three are answered.
  **"Merge rows only, no adding" (2026-12-18):** step 3 has a checkbox "ไม่บวกค่า รวมแค่แถว" (`MergeFieldRule.mode = 'keep'`, `fields`
  stays empty). Ticking it disables and clears the field picker and Save no longer needs a field. `applyMergeFieldRule` then folds
  the rows without adding anything: for every field except the key, if all folded rows agree the value stays (an empty cell gets the
  leftover rows' value); if they disagree the first row is NOT picked silently (logistics checking rule: never invent or choose a
  value for the reviewer) — the cell shows first value + "(+N)", is MISMATCH, and the blue (i) tooltip lists every value with
  "ระบบไม่บวกและไม่เลือกค่าให้ กรุณาตรวจเอง"; the reviewer can still press "ยืนยันใช้ค่านี้". Cells already merged by a sum rule are
  skipped. The rule card reads "รวมค่า: ไม่บวกค่า (รวมแค่แถว)"; the example box shows the differing values (cut to 3, 34 chars each).
  Rules without `mode` behave as before (sum). Only the auto rule's "ปรับเอง" path was tried in the browser.
  **HS Code demo for it (same day):** the use case is comparing the invoice's HS codes with the HS Code file, which can list MORE lines
  than the invoice. `MergeDemoDataset.hsExtraRows` ([item no., HS code]; INV-26-0101: MPL-001 again with the same code, WPL-003 again
  with 6106.20 vs 6106.30, MPL-099 and KPL-098 not on the invoice; INV-26-0102: two rows) become "Unmatched" rows from the HS Code doc
  (group numbers continue after the packing-list leftovers). The HS Code column now also shows the item no. beside each code (the
  grouping key). Try: drawer -> new merge -> document HS Code, group by Item No., tick "ไม่บวกค่า" -> preview "7 -> 5 แถว", WPL-003
  shows "6106.30 (+1)" flagged, MPL-001 folds silently, MPL-099 / KPL-098 stay unmatched (correct: not on the invoice). The Unmatched
  header chip, group note and the form subtitle now name the real source document / mode instead of a fixed "Packing List" / "adds up".
  **Compare table colours (same day):** a row with only its Main value counts as matched (green); empty cells of uploaded docs
  and cells of docs not uploaded yet ("-") also take the row colour (`rowTint`).
- **Compare-rule types aligned with UAT (2026-12-21)** (`prototype/components/RuleMatrix.tsx`): the rule-type dropdown, legend, cell
  labels and options drawer now match the UAT Comparison Rules page (11 types + ITEM MATCH). Removed the demo-only Fuzzy, Nearly and
  Cross-flow carry types. Added `HS_CODE` (drawer: 6 / 8 digits, `hsDigits`) and `SUM_BY_ITEM` "รวมยอดตามรายการ" (drawer: group-by
  fields, exact/prefix code match, base unit + unit aliases + unit conversion table, tolerance, 7 optional column pickers;
  state in `sbi*` keys). Surveyed read-only on UAT (nothing saved).
  **Rule page header + self-compare (same day):** under the title, selects "จับคู่เอกสารด้วยฟิลด์" (`activeRule.matchField`, options =
  every schema field in the matrix) and "นับรายการจาก" (`activeRule.countFrom`, options = the rule's Doc Types, blank = system guesses),
  with the UAT hint texts. Button "เปลี่ยนเป็นชื่อกลาง" opens a confirm modal that is a **placeholder** (shows the flow, changes no data;
  the real UAT behaviour was not clicked/verified). Row editor has "▶ เทียบกับฟิลด์อื่นในเอกสารนี้" on the main-document column only (`selfCmpField`,
  `selfCmpType` limited to none/exact/number/existence/date, no ⚙ drawer); the saved cell shows a "vs field in this doc" chip.
  **Self-compare is main-document only (2026-12-21):** the "▶ เทียบกับฟิลด์อื่นในเอกสารนี้" option and the cell chip show only on the
  column ticked "เอกสารหลัก"; un-ticking / moving the main doc clears `selfCmpField` / `selfCmpType` on the other columns.
  `matchField` / `countFrom` are only stored on the rule, the Job compare page does not read them yet. The header bar now wraps so the
  rule title is not squeezed by the extra button.
  **Option drawers aligned with UAT + plain-language copy (2026-12-21):** every type's drawer in `RuleMatrix.tsx` now has the UAT
  layout and non-technical Thai wording. New helper `DrawerInfo` (sky-blue info box like UAT). Dropdown / legend / chip names use the
  UAT names without English brackets ("ตัวเลข / คำอ่าน", "เปรียบเทียบตามเงื่อนไข", "ไม่เปรียบเทียบ (แสดงคู่กัน)" …). Per type:
  Exact (case-sensitive + new `ignorePunctuation` checkbox), Bilingual (confidence number + slider + 50-100% presets),
  Number/word (tolerance + Thai digits + ignore currency), Existence (MATCH / MISMATCH badges), Master Lookup (Master Data Set select,
  default empty), Value groups ("contains in text" switch -> `vgMatchMode`), Date (3 segmented buttons: none / BE->AD / AD->BE —
  **default is now "no year change"**: BE->AD only when `dateBuddhist === true`, AD->BE only when `dateADToBE === true`), HS code,
  Sum by item, Conditional (UAT layout: "field to check" is now a select, pre-filled with the cell's own field and no longer forced
  back to it; equals-value capped at 200 chars with a `n/200` counter; the document-format select always shows next to the document
  select, the override field is full width; copy reworded as "ขั้นที่ 1 ตรวจค่าก่อน / 2 ถ้าตรง ให้เทียบกับค่านี้แทน / 3 ถ้าไม่ตรง").
  **Value groups (UAT layout, same day):** "1. which document to read the value from" — the document select shows the placeholder
  "เอกสารหลักของแถวนี้" (the row's main document, stored with `vgRefDefault: true` plus the resolved `vgRefDoc` / `vgRefField`, so
  `DataComparison.tsx` needs no change) and a greyed field placeholder; picking another document turns the default off (no way back
  except re-opening). The "if no case applies" choice (compare normally / reviewer / skip) was **removed**: UAT counts it as a mismatch,
  so the drawer forces `vgElse: 'REVIEW'` when opened and `DataComparison.tsx` falls back to `'REVIEW'` (was `'NORMAL'`) — the Incoterm
  demo job can now show a mismatch where it used to compare normally. "+ เพิ่มกรณี" is a dashed full-width button.
  **Icons:** no emoji in the drawers — the info-box headings use the lucide `Lightbulb` icon instead of 💡.
  **Tag inputs (value groups):** `ChipListInput` in `RuleMatrix.tsx` now looks like UAT's tags select — grey tags with × icons, blue focus
  border, and a dropdown under the box that suggests values already used in the rule's value-group cases (separately for the "if" and
  "must be" lists), highlights picked ones with a check and offers 'เพิ่ม "text"' for a new value; Enter / comma still add.
  **Sum by item, UAT layout (same day):** step 1 "group by" is a multi-select tags box per side (`ChipListInput` with new `restrict`
  prop = only the offered fields can be picked), stored as `sbiKeysMain` / `sbiKeysRef` (arrays) and mirrored to the old single
  `sbiKeyMain` / `sbiKeyRef` (first item) — the Job compare page still reads only the first; old cells with one field load as one tag.
  The two "+ เพิ่มแถว" buttons (unit names, unit conversion) are left-aligned and fit their text, not full width.
  Copy follows UAT then was rewritten in plain Thai ("หน่วยที่ใช้เปรียบเทียบ" instead of "หน่วยฐาน", step 1 "ดูว่าสินค้าตัวไหนคือสินค้าเดียวกัน", …).
  **Sum by item:** the optional column pickers ("ตั้งค่าเพิ่มเติม") are a folded `<details>` nested under step 4 (tolerance), one picker per row,
  with a "ตั้งไว้ N ช่อง" badge when any is set. **Drawer notes** at the foot of the value-groups drawer were reworded in plain Thai.
  **Placeholder rule:** inside the options drawer, a `<select>` whose selected option is `hidden` is styled as a placeholder (grey,
  regular weight) by a variant on the drawer body in `RuleMatrix.tsx`, and its empty option is `disabled hidden` so it is not a choice.
  **Demo-only extras kept:** Master Lookup "use another document as reference" source. `ignorePunctuation` is stored only, the Job compare
  page does not read it. Copy rules followed: no slang such as "เป๊ะ" (now "ตรงกันทุกตัวอักษร" / "เท่ากันพอดี"), nothing too formal;
  the drawer's confirm button (shared by every type) is "บันทึก" like UAT, and the Existence drawer says
  'ไม่มีการตั้งค่าเพิ่มเติม — กด "บันทึก" เพื่อยืนยัน'.
  **ITEM MATCH drawer = UAT (2026-12-22)** (replaces the plain-language copy of 2026-12-21; re-checked read-only on UAT): UAT wording
  word for word, type name "จับคู่รายการตามชื่อ (ITEM MATCH)". Step 1 is read-only (document + item field come from the row's main
  document, synced when the drawer opens). Step 2 default is "มีคำในชื่อครบ (ไม่สนลำดับ)" — stored still as `imMatchMode: 'CONTAINS'`
  but `matchItemName` in `DataComparison.tsx` now means: every word of the shorter name is in the longer one, any order (so
  "Big Item A" now pairs with "Item A"). New step 4 total-quantity check (`imQtyRefField` + `imQtyField`, both needed) and step 5
  pair by item code (`imCodeField`), both optional with an X to clear; **stored only, the Job compare page does not use them yet**.
  The summary lines for the "starts with" / "identical" modes were not compared with UAT.
  **ITEM MATCH copy, plain Thai again (same day):** the drawer's Thai wording was then simplified for non-technical users (match modes
  "มีคำเหมือนกันครบ สลับลำดับได้" / "ขึ้นต้นเหมือนกัน" / "เหมือนกันทุกตัวอักษร"), so it now **differs from UAT** on purpose.
  **ITEM MATCH only for list fields:** the option shows only when the row's main document has a line-item field selected
  (`isLineItemField`: `items.` path or a schema label in the "Description" section / array); changing or unticking the main
  document clears a chosen ITEM MATCH. Also fixed: the "PO/PI" column was read as a Purchase Order (`PO`) so its field list was
  empty (now `POPI`), and a saved field not in the schema list (e.g. `items.description`) is kept visible in the select.
  **Still missing vs UAT:** Array Item Matching Auto / Key + order and "ระดับแถวที่เทียบ" (matrix cell, not the drawer).
- **Flow stepper** — the bar above the compare table in a job (`DataComparison.tsx`, `shipmentSteps`) shows
  every flow of the shipment: green = READY (done), blue = reachable but not done (all earlier flows
  READY), grey = locked. Done/doing chips are clickable (`setSelectedJob` + back to step 1); locked chips
  show a `message.warning`. The open flow has a ring. Documented on `/docs#user-flow` ("แถบ flow ในหน้างาน",
  `FlowStepperDemo` in `DocsPage.tsx`).

Follow the same pattern for each: add a `src/mock-data/*.mock.ts` file (if new data is needed), a
`src/app/core/services/*.service.ts` wrapping it in an `Observable`, then a standalone
`src/app/features/**/*.component.ts` that subscribes to the service. Register icons used by the new
template in `shared/icons.provider.ts` (Lucide icons are tree-shaken by name — components will
fail at runtime with "icon not found" if you forget this step).

## Resolved before handoff

These were caught while scaffolding and are already fixed — noted here so the reasoning isn't lost:

- **Tailwind in `dashboard.component.ts`**: `getDocStatusBadgeClass`/`getJobStatusBadgeClass`
  returned Tailwind utility strings but were never actually called from the template (the template
  already uses the correct SCSS classes — `.status-{status}`, `.state-{status}` in
  `dashboard.component.scss`). They were dead code, not a live violation — deleted outright rather
  than "fixed", along with the now-unused `ComparisonDocStatus` import.
- **`mock-data/dashboard.mock.ts` (`MOCK_DASHBOARD_JOBS`) was dead code** — nothing imported it.
  `dashboard.component.ts` already reads jobs via `tracking.service.ts` → `MOCK_COMPARISON_JOBS` in
  `tracking.mock.ts`, which is the real, wired source. Deleted the orphaned file rather than wiring
  a duplicate.
- **Workflow builder mismatch**: confirmed by line count and imports that `WorkflowBuilder.tsx`
  (1,122 lines, generic template-mapping builder) and `DataComparisonWorkflowBuilder.tsx`
  (4,282 lines, imports `DEFAULT_SCHEMAS` from `LabelSchemaSettings.tsx`, has Data-Comparison-specific
  doc types/node types) are unrelated components. The scaffold had wired the generic one to the
  `/data-comparison/workflow-builder` route by mistake. Fixed: moved the generic builder to
  `features/exdoc/workflow-builder` routed at `/exdoc/workflow-builder` (where it actually belongs),
  and left `/data-comparison/workflow-builder` unrouted with the corresponding sidebar item disabled
  until `DataComparisonWorkflowBuilder.tsx` is ported — see the mapping table above. **Porting that
  4,282-line component itself is still open work**, not something resolved here.

## Open items

- **Icon system split**: `layout/shell` uses ng-zorro's built-in icon set (`nzIcon="folder"` on
  `nz-submenu`/`nz-menu-item`, since that's the API those directives expose) while
  `PROJECT_RULES.md` mandates Lucide icons elsewhere. This is a reasonable, common split (nz-menu
  chrome vs. Lucide for content) — but call it out explicitly if the team wants one icon system
  everywhere.
- **`provideNzI18n(en_US)` is a placeholder** in `app.config.ts`. ng-zorro-antd doesn't ship an
  official Thai locale; if TH-language date pickers/pagination labels are needed, write a custom
  `NzI18nInterface` locale (see ng-zorro-antd i18n docs) rather than relying on the app's own
  `Language` toggle, which only affects app-authored copy, not ng-zorro's internal component text.

## Prototype extras (not for porting)

- `/design-process` — a hidden page (no menu entry; type the URL) that describes how the prototype is
  designed with Claude ("vibe design") — benefits (a tree diagram above the five cards shows who gets what; source `docs/diagrams/benefits.html`, embedded as `design-process/benefits.svg`; the card wording uses the same plain Thai words as the diagram, no English jargon), principles, the 6-step build loop, the outer loop
  with the PO and the customer (requirement → flow → prototype → PO / customer review → changes go
  back as a new requirement), prompt patterns, tools, mock-data and copy rules, checklist, a case
  study, the dev handoff and lessons learned: `prototype/components/DesignProcessPage.tsx`, routed by
  pathname in `prototype/index.tsx`; on desktop (lg+) the section menu is a fixed left column that
  highlights the section in view, on narrow screens it is a top bar; menu links smooth-scroll to
  anchors (skipped under `prefers-reduced-motion`, scoped to this page). Section order (menu and body
  match): Benefit, principles (shown as "แนวทางหลัก 5 ข้อ"; anchor id stays `principles`), roles, build loop, prompts, tools (the toolchain diagram and the Git card also cover the deploy: GitHub → Vercel auto deploy → a web demo URL that can be shared), mock data, copy, checklist, case study,
  lessons, PO / customer, dev handoff. The handoff section explains the dashed "do not follow" box of its
  diagram with a pair of cards (what dev must follow vs demo-only parts such as the random compare result). Its four diagrams (the design loop, the PO / customer review loop, the toolchain and this
  handoff route) are drawn with the diagram-design skill; sources are
  `docs/diagrams/design-loop.html`, `docs/diagrams/po-loop.html`, `docs/diagrams/tools.html` and
  `docs/diagrams/dev-handoff.html`, and the embedded copies are the matching `.svg` files in
  `prototype/components/design-process/`. Each diagram card has an expand button that opens a
  full-screen modal (`design-process/DiagramFigure.tsx`): drag to pan, mouse wheel zooms around the
  cursor, −/+/fit buttons (25–250%, opens at fit width), and the SVG viewBox is cropped to its
  content plus 32px on every side.
  The page links to `/docs` (hero, side menu and the narrow-screen bar).
- `/docs` — a hidden page (no menu entry; type the URL) with the system documentation of Data Comparison
  as sub-pages, chosen from a menu group in the left column (hash routes, so it works without server
  rewrites): `#system-flow` ("Flow ของระบบ", for dev / QA), `#user-flow` ("User flow": Shipment → close
  the job) and `#admin-flow` ("Admin flow": what an admin sets up before users can create shipments), plus a second menu group "โปรเจกต์" with `#design-system` ("Design system", Redesigned 2026-12-06 to mirror the Figma file (key `7zqiRCcGzBg9K2X6oYBwI6`, read through the Figma MCP): code now lives in `prototype/components/DesignSystemPage.tsx` (DocsPage only imports it). Each frame has the Figma look — grey title bar with breadcrumb + "Version: v1.0" chip, diamond section headings with a "Tag" chip. Sections: Colors (every group of the Figma Colors frame — main, text, bg, border, state main/gray/white/status with default/hover/pressed clusters, component, button base/contained/outlined/texted/component-icon — values from the `--aibox-*` variables; swatch labels are the Figma token names plus the hex), Typography (frame titled "Head" like Figma: "Display" rows header/title/body/caption/remark with a left label, body/caption/remark cards hold bold + regular + underline variants under one spec box, the last "remark" row is faded as in Figma; then Component pairs Medium + Regular for 2xs/xs/sm/md/xl, then Button xs/sm/md/lg; sample text is the generic "ตัวอย่างข้อความภาษาไทย / Sample Text Typography / 0123456789" — no company name — at real size), Radius/Spacing/Shadow/Blur, Button (one wide matrix like Figma: columns = standard/subsidiary/danger × contained/contained-white/outlined/texted/without padding, rows = xsmall/small/medium/large × default/hovered/disabled, drawn with `FButton`; the first (label) column is sticky while the matrix scrolls sideways, with a full-height sticky "rail" behind it that shows one continuous shadow only once scrolled (every cell is placed with explicit gridRow/gridColumn so the rail can overlap column 1); xsmall radius 2, others 4, "without padding" radius 0 and shorter; then Action Sticky Bar, Controller, Secondary icon Button, Floating button — those last three are drawn from the screenshots with Lucide icons, not from tokens; the dark-mode button panel was removed on request), Icon, live antd components, ng-zorro map. Figma token values supersede the earlier guesses: text `#010819`, primary hover `#064bf9`, press `#0644e0`, success `#00b359`, warning `#f9b806`, error `#f25c5a`; antd `DS_THEME` uses them. Not mirrored: dark-mode buttons and the other component pages (Table, Tag, Modal, Input …). Original note: added 2026-12-06: IBM Plex Sans Thai, Lucide icons, ng-zorro ↔ antd component map, colour swatches, radius and message/notification settings; primary `#1f5df9`, notification/message config and lucide-angular were read from the UAT bundle, the font name comes from the user and the other colours/radii from `prototype/index.html` — not verified against UAT CSS). The page also has a Figma link card under the hero (file "BizX Design System", `FIGMA_URL` in `DocsPage.tsx`; not opened by Claude, login needed) and a "ตัวอย่างคอมโพเนนต์" section (`DsComponents`) with live antd components inside a local `ConfigProvider` (colorPrimary `#1f5df9`, radius 4, IBM Plex Sans Thai): Button, Input/Select, Switch/Checkbox/Radio, Tag, Alert, Tabs, Table, Modal/Drawer/message/notification triggers (antd v6: use `title` not `message` on Alert/notification, `size` not `width` on Drawer)) and `#change-logs` ("Change logs": the latest commits of branch `main` on `nui-github/BizX_Ideation_Angular`, newest first, grouped by day, read live from the public GitHub API when the page opens — 50 per load with an "older" button, unauthenticated so rate-limited to about 60 calls an hour per IP, with a retry on error). Wording rule (2026-12-04): hero leads, section subtitles, the user-flow steps and the admin order table use plain Thai and the words shown on screen (status names instead of enum codes, no "UAT" / "read from the code" remarks); enum tables, compare-method tables, test rules and the detailed admin topics 1-7 keep exact codes and routes for dev / QA. The `/docs` diagrams follow the same rule: "Extract" is written "อ่านไฟล์" except where it is text the live web shows (the buttons "Extract Document" / "Extract อีกครั้ง", the status "Extract ไม่สำเร็จ" / "กำลัง Extract", the Progress step "Extract" and the workflow node "Extract"), and the user-flow legend no longer mentions Vercel. Edit `docs/diagrams/*.html`, then run `docs/diagrams/extract-svgs.py`. `prototype/components/DocsPage.tsx`, routed by pathname in `prototype/index.tsx`.
  - *System flow page, live-web part (UAT, read from the web app's public front-end bundle on 2026-12-01,
    not from the prototype):* the shipment swimlane and step table (the web creates only the first job of a
    shipment, later jobs show as "ยังไม่ได้สร้าง" until the back end creates them; upload modal with optional
    start-OCR; extract then automatic re-compare; reject only when the job has a previous job), the job-status section (WAITING / READY / EXTRACTING / REVIEWING / COMPARING /
    SENDING / DONE in progress-bar order, plus COMPLETED and REJECTED), the document-status section (file
    statuses RECEIVED / EXTRACTING / EXTRACTED / EXTRACT_FAILED, PENDING_REVIEW shown like EXTRACTED, and the
    match badge PROCESSING / MATCHED / UNMATCHED), the compare-method table (12 operators of the web's Comparison rule set — EXACT, BILINGUAL_AI, NUMBER_TEXT, EXISTENCE, MASTER_LOOKUP, CONDITIONAL, VALUE_GROUPS, DATE_FORMAT, HS_CODE behind a feature flag, QUANTITY_ROLLUP, ITEM_MATCH for table fields only, NO_COMPARE; there is no FUZZY — plus rule-set-level options), the tester rules, and the "Cell status" section (result
    statuses `MATCH` / `MISMATCH` / `PENDING_REVIEW` / `NOT_COMPARED` plus processing / reading / empty, cell
    roles, rule and row-merge effects, tool effects such as confirm / stale confirmation / edit / bug report;
    the "ทำไม?" link on a mismatch is shown only to individually allow-listed people such as QA, not by
    role), each cell with a mini mock in the live app's colours (`CELL_STATUS_GROUPS` + `CELL_PREVIEWS`).
    The web only displays statuses and the back end changes them, so the diagrams show progress-bar order,
    not guaranteed transitions. Re-check against the live app when it changes.
  - *User flow page (mixed):* a four-row screen flow. The screenshots are of the prototype that is deployed on
    Vercel (`prototype/public/docs/shots/*.jpg`, 1440×900, captured from the same code), while the box titles,
    captions, arrow labels and the 11-step table follow the live web app (UAT). Some screenshots therefore
    differ from the live web (e.g. the group page shows every sub-job locked, the upload dialog is "Replace &
    Merge"); the legend and the page intro say so. Re-capture from the live web once a signed-in session is
    available.
  - *Admin flow page (live-web, UAT, read from the front-end bundle; no screenshots):* a dependency diagram
    (`docs/diagrams/admin-flow.html`) and per-topic notes for Doc Type, Dataset, Label Schema (the three tabs of
    `/doc-type-settings`), Rule Set (`/comparison-rules`), Workflow (`/workflow-designer`), default Shipment
    set (`/shipment-setup`) and optional Master Data (`/master-data`). The 1–6 order is derived from what each
    item needs, not enforced by the web; the web's own navigation menu comes from the back end by permission,
    so pages are cited by route. Content lives in `ADMIN_ORDER` / `ADMIN_TOPICS` in `DocsPage.tsx`. The Dataset topic
    covers the list page (search, card / list, 15 per page, main-table badge), the drawer form (unique name,
    central fields with six field types — text, number, float, yes/no, date, array; the ten-type list belongs to
    Label Schema fields), array tables (first array = main table with key `lineItems` by default, later arrays are
    extra row arrays used for sums only), sum-of-rows computed fields with an optional filter, and the save /
    delete rules (delete is refused while a Label Schema still maps into the dataset). The Doc Type topic
    covers the list page (search, card / list view, 15 per page, a read-only "Schema" column taken from the
    fields of Label Schemas that use the type), the three-field form (name, classifier hint, filename
    patterns — field structure is set in Label Schema, not here), the delete check against workflows, and where a
    doc type is used. The Master Data topic
    covers the list page (cards / list, 20 per page), the create drawer (name, table code rules, duplicate
    code check), the table page (edit table info, search by full value or matching keys, 50 per page, add / edit /
    delete entries, how matching keys are typed) and its use by the Master Lookup rule (one match
    resolves automatically, several or none go to review); the web does not warn when a table still used by a
    rule is deleted. The default Shipment set
    topic covers the list page, the create / edit drawer (name, teams, ordered workflow steps limited to
    active workflows, active switch), copy (created inactive) and delete, and what the user sees in the create
    Shipment drawer (the team's active set is picked and locks the sub-jobs, per-step job number / team /
    assignee come from each workflow's Job node, only the first job is created, the custom-chain fallback and
    its "related / not related" check when the team has no set). The page's access condition (a Settings
    permission plus a JOB_PRESET check in the route) is not documented because its nature is unclear. The
    Workflow topic
    is detailed as well (a second pass added the four trigger types, the mail-pipeline input rule for Hybrid
    Mail Filter, what is recorded on the Job node at save time, per-node summaries, zoom limits, and that a
    copy is always a draft carrying every node's settings): list page (filters, sort, copy, delete rules,
    toggle only when not a draft), canvas
    (header, adding nodes, the 14 selectable node types in 5 palette groups, connection rules, trigger warning),
    per-node settings (Job, Extract, Comparison, Workflow Connect, Classify, Email Ingest, Hybrid Mail Filter,
    Attachment Filter), save / activate rules (eight node types must be configured before saving or
    activating; unique name; activation needs a saved workflow) and the run history drawer; the Job node's
    "behaviour when a job has a problem" is marked "coming later" in the web. The Label Schema topic
    is detailed too (a second pass added the Excel cell-picker modes and AI mapping suggestion, header
    anchors, the XML path picker, the row-split modes and the exact Merge Policy validation rules; a third pass
    added the list card's per-doc-type counts and linked-workflow dots, per-doc-type dataset mapping with table
    binding, multi-select transforms, custom words and constants, and the save order Schema then mapping): list page and its label-count badge, basics and sample document, per-doc-type default
    template and extraction method (LLM / XML / Excel with cell picking, AI mapping suggestion and header
    anchors), field sections and types, array tables (region, key column, stop-when, row collapse), dataset
    mapping (central names, constants, fallbacks, row split, transforms), multi-page documents (merge rules and
    merge policy), and save / duplicate / delete behaviour; the form also has a `prompt` value (max 4,000
    characters) with no visible label found in the bundle, so it is not documented. The Rule Set topic
    is the most detailed (a second pass added the list page — card toggle, edit modal needing two doc types,
    delete check — and the per-operator drawer defaults and validation in the compare-method table: Exact flags
    off, Number Thai digits and currency skip on, Item Match has two unmatched options, Quantity Rollup unit
    defaults, Value Groups validation, HS 6 digits, Date no conversion): create form, header options (instance key, primary doc type for counting items),
    document columns (add / reorder / remove, "combine from previous flow" ticked on the main column of a
    rule row), adding a rule (per-column field path from dataset names or raw paths, per-column operator with
    its drawer), array item matching (AUTO / Aligned / By index, composite primary key, fallback to index,
    lookahead), migration to dataset names, and the save behaviour (rules are only kept after "บันทึกกฎเกณฑ์").
  Diagrams use the same expand-to-modal viewer. Sources are `docs/diagrams/data-comparison-flow.html`,
  `job-status.html`, `doc-status.html`, `user-flow-shipment-export.html` and `admin-flow.html` (screenshots referenced by
  relative path so they open from disk); after editing one run `python3 docs/diagrams/extract-svgs.py`, which
  writes the SVGs in `prototype/components/docs/` and rewrites the screenshot path to `/docs/shots`. These
  replace the two old standalone pages that were served from `prototype/public/diagrams/`.
  `/docs` links back to `/design-process` (side menu and the narrow-screen bar).

## Running things

The prototype's dev server is pinned to **port 3417** with `strictPort` (`prototype/vite.config.ts`,
mirrored in `.claude/launch.json` with `autoPort: false`) so it can't land on a port another local
app is using (3000 / 5173 are commonly taken) and the preview can't end up showing a different app.

```bash
npm install && npm start                          # Angular app (root), the real deliverable, http://localhost:4200
cd prototype && npm install && npm run dev        # React design prototype (reference), http://localhost:3417
```

The two projects have independent `package.json`/`node_modules` — installing one does not
install the other.
