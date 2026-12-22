import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useViewPart } from '../comments/viewBridge';
import { Switch } from 'antd';
import { ArrowLeft, Plus, ShieldCheck, Tag, X, FilePlus, Pencil, Trash2, Check, Copy, ClipboardPaste, ChevronLeft, ChevronRight, AlertCircle, GripVertical, Wand2, Lightbulb } from 'lucide-react';
import { TRANSLATIONS } from '../translations';
import { Language } from '../types';
import { Tooltip } from './Tooltip';
import { DEFAULT_SCHEMAS } from './LabelSchemaSettings';

// Small "type a value and press Enter" tag box. Commas split pasted text into separate values;
// Backspace on an empty box removes the last tag.
const DrawerInfo = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div className="p-4 bg-sky-50 border border-sky-200 flex gap-3" style={{ borderRadius: '8px' }}>
    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border-2 border-blue-500 text-blue-500 text-[11px] font-black shrink-0 mt-0.5">i</span>
    <div className="flex flex-col gap-1">
      <span className="text-sm font-bold text-[#010136]">{title}</span>
      <span className="text-xs text-slate-600 leading-relaxed">{children}</span>
    </div>
  </div>
);

const ChipListInput = ({ values, onChange, placeholder, suggestions = [], noMatchText = 'เพิ่ม', restrict = false }: { values: string[]; onChange: (next: string[]) => void; placeholder: string; tone?: 'green' | 'blue'; suggestions?: string[]; noMatchText?: string; restrict?: boolean }) => {
  // multi-value "tags" input like UAT: grey tags, and a list under the box that suggests earlier values and the one being typed
  const [draft, setDraft] = useState('');
  const [open, setOpen] = useState(false);
  const has = (list: string[], v: string) => list.some(x => x.toLowerCase() === v.toLowerCase());
  const commit = (raw: string) => {
    let parts = raw.split(',').map(x => x.trim()).filter(Boolean);
    // restrict: only the offered values can be picked (use their own spelling)
    if (restrict) parts = parts.map(x => suggestions.find(o => o.toLowerCase() === x.toLowerCase()) || '').filter(Boolean);
    if (parts.length === 0) { if (restrict) setDraft(''); return; }
    const next = [...values];
    parts.forEach(part => { if (!has(next, part)) next.push(part); });
    onChange(next);
    setDraft('');
  };
  const toggle = (v: string) => onChange(has(values, v) ? values.filter(x => x.toLowerCase() !== v.toLowerCase()) : [...values, v]);
  const typed = draft.trim();
  const pool = Array.from(new Set([...values, ...suggestions]));
  const options = pool.filter(v => typed === '' || v.toLowerCase().includes(typed.toLowerCase()));
  const canAdd = !restrict && typed !== '' && !has(pool, typed);
  return (
    <div className="relative w-full">
      <div
        className={`w-full bg-white border rounded p-1.5 flex flex-wrap items-center gap-1.5 min-h-[36px] transition-colors ${open ? 'border-[#1f5df9] ring-2 ring-blue-100' : 'border-slate-300'}`}
        style={{ borderRadius: '4px' }}
      >
        {values.map(v => (
          <span key={v} className="inline-flex items-center gap-1 text-xs font-medium pl-2 pr-1 py-0.5 rounded border bg-slate-100 text-slate-700 border-slate-200">
            {v}
            <button type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => onChange(values.filter(x => x !== v))} className="p-0.5 text-slate-400 hover:text-slate-700 cursor-pointer">
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={draft}
          placeholder={values.length === 0 ? placeholder : ''}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            if (e.target.value.includes(',')) commit(e.target.value);
            else setDraft(e.target.value);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); commit(draft); }
            else if (e.key === 'Escape') setOpen(false);
            else if (e.key === 'Backspace' && draft === '' && values.length > 0) onChange(values.slice(0, -1));
          }}
          onBlur={() => { commit(draft); setOpen(false); }}
          className="flex-1 min-w-[120px] text-sm text-slate-700 outline-none bg-transparent px-1 py-0.5"
        />
      </div>
      {open && (options.length > 0 || canAdd) && (
        <div
          className="absolute z-30 left-0 right-0 top-full mt-1 bg-white border border-slate-200 shadow-lg p-1 max-h-48 overflow-y-auto"
          style={{ borderRadius: '6px' }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {canAdd && (
            <button type="button" onClick={() => commit(typed)} className="w-full text-left px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 cursor-pointer" style={{ borderRadius: '4px' }}>
              {noMatchText} <strong>"{typed}"</strong>
            </button>
          )}
          {options.map(v => {
            const picked = has(values, v);
            return (
              <button
                key={v}
                type="button"
                onClick={() => toggle(v)}
                className={`w-full flex items-center justify-between text-left px-3 py-2 text-sm cursor-pointer ${picked ? 'bg-blue-50 text-[#1f5df9] font-bold' : 'text-slate-700 hover:bg-slate-100'}`}
                style={{ borderRadius: '4px' }}
              >
                <span>{v}</span>
                {picked && <Check size={14} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const RuleMatrix = ({ rule, onBack, onUpdate, language }: any) => {
  const t = TRANSLATIONS[language as Language] || TRANSLATIONS.EN;
  const [activeRule, setActiveRule] = useState(() => {
    // Normalize rule to ensure Remark is always at the end
    const remarkDocType = t.docTypeRemark;
    const docTypes = [...rule.docTypes];
    const remarkIdx = docTypes.indexOf(remarkDocType);
    
    if (remarkIdx === -1) {
      return {
        ...rule,
        docTypes: [...docTypes, remarkDocType],
        parts: rule.parts.map((p: any) => ({
          ...p,
          rows: p.rows.map((r: any) => ({
            ...r,
            values: [...r.values, { type: 'TEXT', text: '' }]
          }))
        }))
      };
    } else if (remarkIdx !== docTypes.length - 1) {
      const newDocTypes = [...docTypes];
      newDocTypes.splice(remarkIdx, 1);
      newDocTypes.push(remarkDocType);
      
      return {
        ...rule,
        docTypes: newDocTypes,
        parts: rule.parts.map((p: any) => ({
          ...p,
          rows: p.rows.map((r: any) => {
            const newValues = [...r.values];
            const remarkVal = newValues.splice(remarkIdx, 1)[0];
            newValues.push(remarkVal);
            return { ...r, values: newValues };
          })
        }))
      };
    }
    return rule;
  });

  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const timer = setTimeout(() => {
      onUpdate(activeRule);
    }, 100);
    return () => clearTimeout(timer);
  }, [activeRule, onUpdate]);

  const [editingFieldId, setEditingFieldId] = useState<string | null>(null);
  const [deletingField, setDeletingField] = useState<{partIdx: number, rowIdx: number} | null>(null);
  const [deletingDocType, setDeletingDocType] = useState<number | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const [editFormData, setEditFormData] = useState<any>(null);
  const [newSynonym, setNewSynonym] = useState('');
  const [copiedSynonyms, setCopiedSynonyms] = useState<string[] | null>(null);
  const [openDrawerInfo, setOpenDrawerInfo] = useState<{
    colIdx: number;
    rowId: string;
    fieldName: string;
    docType: string;
  } | null>(null);

  const openDrawerColIdx = openDrawerInfo?.colIdx;
  const openDrawerRowId = openDrawerInfo?.rowId;
  const openDrawerFieldName = openDrawerInfo?.fieldName;

  useEffect(() => {
    if (openDrawerColIdx !== undefined && openDrawerColIdx !== null && editFormData) {
      const drawerVal = editFormData.values[openDrawerColIdx];
      // UAT has no "if no case applies" choice: a value that fits no case is simply a mismatch
      if (drawerVal && drawerVal.type === 'VALUE_GROUPS' && drawerVal.vgElse !== 'REVIEW') {
        const nv = [...editFormData.values];
        nv[openDrawerColIdx] = { ...drawerVal, vgElse: 'REVIEW' };
        setEditFormData((prev: any) => (prev ? { ...prev, values: nv } : prev));
      }
      if (drawerVal && drawerVal.type === 'ITEM_MATCH') {
        // UAT: the rows follow the row's main document and its field; they are changed on the row, not here
        const main = editFormData.values.findIndex((v: any, i: number) => v?.isMain && i !== openDrawerColIdx);
        if (main !== -1) {
          const imRefDoc = activeRule.docTypes[main];
          const imRefField = editFormData.values[main].schemaField || drawerVal.imRefField || '';
          if (drawerVal.imRefDoc !== imRefDoc || drawerVal.imRefField !== imRefField) {
            const nv = [...editFormData.values];
            nv[openDrawerColIdx] = { ...drawerVal, imRefDoc, imRefField };
            setEditFormData((prev: any) => (prev ? { ...prev, values: nv } : prev));
          }
        }
      }
      if (drawerVal && drawerVal.type === 'CONDITIONAL') {
        // pre-fill the field to check with this cell's own field, but let the user pick another one
        const expectedField = drawerVal.condField || drawerVal.schemaField || openDrawerFieldName || '';
        if (drawerVal.condField !== expectedField) {
          const newValues = [...editFormData.values];
          newValues[openDrawerColIdx] = {
            ...drawerVal,
            condField: expectedField
          };
          setEditFormData((prev: any) => {
            if (!prev) return prev;
            return { ...prev, values: newValues };
          });
        }
      }
    }
  }, [openDrawerColIdx, openDrawerRowId, openDrawerFieldName]);

  const [isAddDocTypeModalOpen, setIsAddDocTypeModalOpen] = useState(false);
  const [selfCmpOpen, setSelfCmpOpen] = useState<Record<string, boolean>>({});
  const [isCommonNameOpen, setIsCommonNameOpen] = useState(false);
  const [selectedNewDocTypes, setSelectedNewDocTypes] = useState<string[]>([]);
  const isTh = language === 'TH';

  const getDocTypeIdFromColName = (colName: string): string => {
    const norm = colName.toLowerCase().trim();
    if (norm.includes('invoice')) return 'INV';
    if (norm.includes('ขนสินค้า') || norm.includes('ลนสินค้า') || norm.includes('import dec')) return 'INV';
    if (norm.includes('packing') || norm.startsWith('pl')) return 'PL';
    if (norm.includes('lading') || norm.startsWith('bl') || norm.startsWith('b/l')) return 'BL';
    if (norm.includes('po/pi')) return 'POPI';
    if (norm.includes('purchase') || norm.includes('po') || norm.includes('pi')) return 'PO';
    if (norm.includes('certificate') || norm.startsWith('co') || norm.includes('origin')) return 'CO';
    return colName;
  };

  const isDocTypeBoundToSchema = (docName: string): boolean => {
    if (docName === t.docTypeHSCode) return true;
    const docTypeId = getDocTypeIdFromColName(docName);
    return DEFAULT_SCHEMAS.some(schema =>
      schema.docTypes.includes(docTypeId) ||
      schema.configs?.some(cfg => cfg.docTypeId === docTypeId)
    );
  };

  const availableDocTypes = [
    t.docTypeShort, t.docTypePO, t.docTypeInvoice, t.docTypePL, 
    t.docTypeBL, t.docTypeFreightInv, t.docTypeHSCode, 
    t.docTypeFTADraft, t.docTypeFTAOriginal, t.docTypeRemark
  ].filter(isDocTypeBoundToSchema);

  const uniqueSchemaLabels = Array.from(new Set(
    DEFAULT_SCHEMAS.flatMap(schema => 
      schema.configs?.flatMap(config => 
        config.labels.map(label => label.name)
      ) || []
    )
  )).sort();

  const getSchemasForDocType = (colName: string): any[] => {
    const docTypeId = getDocTypeIdFromColName(colName);
    return DEFAULT_SCHEMAS.filter(schema => 
      schema.configs?.some(cfg => cfg.docTypeId === docTypeId)
    );
  };

  const isArrayField = (field: string) => {
    if (!field) return false;
    const fL = field.toLowerCase();
    return fL.startsWith('items.') || fL.startsWith('item.') || fL.includes('items') || fL.includes('goods') || fL.includes('packed') || fL.includes('containers');
  };

  /** a list field: one value per line of the document (schema "Description" section, an array, or an `items.` path) */
  const isLineItemField = (cell: any, colName: string): boolean => {
    const field: string = cell?.schemaField || '';
    if (!field) return false;
    if (isArrayField(field)) return true;
    const schemas = cell.schemaId ? DEFAULT_SCHEMAS.filter(s => s.id === cell.schemaId) : getSchemasForDocType(colName);
    return schemas.some((schema: any) => schema.configs?.some((cfg: any) => cfg.labels.some((l: any) =>
      (l.name === field && (l.section === 'Description' || l.type === 'array')) ||
      (l.type === 'array' && l.subLabels?.some((sub: any) => sub.name === field))
    )));
  };

  /** ITEM MATCH pairs lines, so it is offered only when the row's main document has a list field selected */
  const canItemMatch = (values: any[], colIdx: number): boolean => {
    const main = values.findIndex((v: any, i: number) => v?.isMain && i !== colIdx);
    return main !== -1 && isLineItemField(values[main], activeRule.docTypes[main]);
  };

  // the main document or its field changed: drop ITEM MATCH where it is no longer possible
  useEffect(() => {
    if (!editFormData) return;
    const bad = editFormData.values.map((v: any, i: number) => v?.type === 'ITEM_MATCH' && !canItemMatch(editFormData.values, i));
    if (!bad.some(Boolean)) return;
    setEditFormData((prev: any) => (prev ? { ...prev, values: prev.values.map((v: any, i: number) => (bad[i] ? { ...v, type: '' } : v)) } : prev));
    if (openDrawerInfo && bad[openDrawerInfo.colIdx]) setOpenDrawerInfo(null);
  }, [editFormData]);

  const getLabelsForDocTypeAndSchema = (colName: string, schemaId: string): string[] => {
    const docTypeId = getDocTypeIdFromColName(colName);
    if (schemaId) {
      const schema = DEFAULT_SCHEMAS.find(s => s.id === schemaId);
      if (schema) {
        const config = schema.configs?.find(cfg => cfg.docTypeId === docTypeId);
        if (config) {
          return config.labels.map(lbl => lbl.name);
        }
      }
    } else {
      const schemas = getSchemasForDocType(colName);
      if (schemas.length === 1) {
        const config = schemas[0].configs?.find((cfg: any) => cfg.docTypeId === docTypeId);
        if (config) {
          return config.labels.map((lbl: any) => lbl.name);
        }
      }
    }
    return [];
  };

  const handleCopyTags = (synonyms: string[]) => {
    if (!synonyms || synonyms.length === 0) return;
    setCopiedSynonyms([...synonyms]);
    setToastMessage(t.copyTagsSuccess);
  };

  const handlePasteTags = (vIdx: number) => {
    if (!copiedSynonyms || copiedSynonyms.length === 0) return;
    
    const newValues = [...editFormData.values];
    const currentSynonyms = newValues[vIdx].synonyms || [];
    
    // Merge and remove duplicates
    const merged = Array.from(new Set([...currentSynonyms, ...copiedSynonyms]));
    
    const currentType = newValues[vIdx].type;
    const finalType = (currentType === 'FUZZY' || currentType === 'NEARLY') ? currentType : 'NEARLY';
    newValues[vIdx] = { 
      ...newValues[vIdx], 
      synonyms: merged,
      type: finalType
    };
    
    setEditFormData({ ...editFormData, values: newValues });
    setToastMessage(t.pasteTagsSuccess);
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'EXACT': 
        return language === 'TH' ? 'ตรงกันทุกตัวอักษร (Exact)' : 'Exact match';
      case 'BILINGUAL':
        return language === 'TH' ? 'เทียบความหมายด้วย AI (Bilingual AI)' : 'Cross-language match (Bilingual AI)';
      case 'NUMBER_WORD':
        return language === 'TH' ? 'ตัวเลข / คำอ่าน' : 'Number / Word (NUMBER_WORD)';
      case 'EXISTENCE':
        return language === 'TH' ? 'ตรวจว่ามีค่าหรือไม่' : 'Existence (EXISTENCE)';
      case 'MASTER_LOOKUP':
        return language === 'TH' ? 'Master Lookup (ค้นข้อมูลหลัก)' : 'Master lookup (MASTER_LOOKUP)';
      case 'CONDITIONAL':
        return language === 'TH' ? 'เปรียบเทียบตามเงื่อนไข' : 'Conditional (CONDITIONAL)';
      case 'VALUE_GROUPS':
        return language === 'TH' ? 'เทียบตามกลุ่มค่า' : 'Value groups (VALUE_GROUPS)';
      case 'ITEM_MATCH':
        return language === 'TH' ? 'จับคู่รายการตามชื่อ (ITEM MATCH)' : 'Match items by name (ITEM_MATCH)';
      case 'DATE_NORMALIZATION':
        return language === 'TH' ? 'ปรับรูปแบบวันที่' : 'Date (DATE_NORMALIZATION)';
      case 'HS_CODE':
        return language === 'TH' ? 'เทียบรหัส HS' : 'HS code (HS_CODE)';
      case 'SUM_BY_ITEM':
        return language === 'TH' ? 'รวมยอดตามรายการ' : 'Sum by item (SUM_BY_ITEM)';
      case 'NONE':
        return language === 'TH' ? 'ไม่เปรียบเทียบ (แสดงคู่กัน)' : 'No comparison (show side by side)';
      case '':
      case undefined:
        return language === 'TH' ? 'ยังไม่ได้เลือก' : 'Not Selected';
      default: 
        return type;
    }
  };

  // a cell switched to another compare type, with that type's starting settings
  const withType = (values: any[], vIdx: number, typeVal: string): any[] => {
    const newValues = [...values];
    newValues[vIdx] = {
      ...newValues[vIdx],
      type: typeVal,
      ...(typeVal === 'BILINGUAL' && newValues[vIdx].threshold === undefined ? { threshold: 80 } : {}),
      ...(typeVal === 'VALUE_GROUPS' && !newValues[vIdx].vgCases ? {
        ...(() => {
          // read the condition from the row's main document by default
          const m = newValues.findIndex((v: any, i: number) => v?.isMain && i !== vIdx);
          return m !== -1
            ? { vgRefDefault: true, vgRefDoc: activeRule.docTypes[m] || '', vgRefField: newValues[m].schemaField || '' }
            : { vgRefDoc: activeRule.docTypes.find((d: string) => /lading|b\/l/i.test(d) && d !== activeRule.docTypes[vIdx]) || '', vgRefField: '' };
        })(),
        vgCases: [{ id: `vg_${Date.now()}`, when: [], accept: [] }],
        vgMatchMode: 'EXACT',
        vgElse: 'REVIEW'
      } : {}),
      ...(typeVal === 'ITEM_MATCH' && !newValues[vIdx].imMatchMode ? {
        // rows follow the row's main document, when it has one
        imRefDoc: (() => { const m = newValues.findIndex((v: any, i: number) => v?.isMain && i !== vIdx); return m === -1 ? '' : activeRule.docTypes[m]; })(),
        imRefField: (() => { const m = newValues.findIndex((v: any, i: number) => v?.isMain && i !== vIdx); return m === -1 ? '' : (newValues[m].schemaField || ''); })(),
        imMatchMode: 'CONTAINS',
        imUnmatched: 'REVIEW'
      } : {})
    };
    return newValues;
  };

  // comment pins remember which compare-setting drawer is open (row, column, compare type), and reopen it
  const drawerType = !openDrawerInfo ? '' : (
    editingFieldId === openDrawerInfo.rowId
      ? editFormData?.values[openDrawerInfo.colIdx]?.type
      : activeRule.parts.flatMap((p: any) => p.rows).find((r: any) => r.id === openDrawerInfo.rowId)?.values[openDrawerInfo.colIdx]?.type
  ) || '';
  useViewPart('drawer', openDrawerInfo ? `${openDrawerInfo.rowId}:${openDrawerInfo.colIdx}:${drawerType}` : null, place => {
    if (!place) { setOpenDrawerInfo(null); return; }
    const [rowId, col, type] = place.split(':');
    const row = activeRule.parts.flatMap((p: any) => p.rows).find((r: any) => r.id === rowId);
    if (!row) return;
    startEdit(row);
    // the pin may sit on a type that was picked but not saved: pick it again (still unsaved, Cancel drops it)
    if (type && row.values[Number(col)]?.type !== type) {
      setEditFormData((form: any) => ({ ...form, values: withType(form.values, Number(col), type) }));
    }
    setOpenDrawerInfo({ colIdx: Number(col), rowId, fieldName: row.detail, docType: activeRule.docTypes[Number(col)] });
  });

  const startEdit = (row: any) => {
    setEditingFieldId(row.id);
    setEditFormData({ 
      ...row, 
      values: row.values.map((v: any) => ({ ...v, synonyms: [...(v.synonyms || [])] }))
    });
  };

  const saveEdit = (partIdx: number, rowIdx: number) => {
    const newParts = [...activeRule.parts];
    newParts[partIdx].rows[rowIdx] = { ...editFormData };
    setActiveRule({ ...activeRule, parts: newParts });
    setEditingFieldId(null);
    setOpenDrawerInfo(null);
    setToastMessage('บันทึกการแก้ไขเรียบร้อยแล้ว');
  };

  const handleAddField = (partId: string) => {
    const newField = {
      id: `f_${Date.now()}`,
      detail: 'New Field',
      values: activeRule.docTypes.map((d: string) => 
        d === t.docTypeRemark ? { type: 'TEXT', text: '' } : { type: '', synonyms: [] }
      ),
      note: ''
    };
    const newParts = [...activeRule.parts];
    const partIndex = newParts.findIndex((p: any) => p.title === partId);
    if (partIndex >= 0) {
      newParts[partIndex].rows.push(newField);
    }
    setActiveRule({...activeRule, parts: newParts});
  };

  const handleDeleteField = (partIdx: number, rowIdx: number) => {
    setDeletingField({ partIdx, rowIdx });
  };

  // Drag-to-reorder rows within a single section (Header/Description/Footer) — dragging
  // across sections is a no-op since a field's part determines which section it renders in.
  const [draggedRow, setDraggedRow] = useState<{ partIdx: number; rowIdx: number } | null>(null);
  const [dragOverRowIdx, setDragOverRowIdx] = useState<number | null>(null);

  const handleReorderRow = (partIdx: number, fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx) return;
    setActiveRule((prevRule: any) => {
      const newParts = [...prevRule.parts];
      const rows = [...newParts[partIdx].rows];
      const [moved] = rows.splice(fromIdx, 1);
      rows.splice(toIdx, 0, moved);
      newParts[partIdx] = { ...newParts[partIdx], rows };
      return { ...prevRule, parts: newParts };
    });
  };

  const confirmDelete = () => {
    if (!deletingField) return;
    const newParts = [...activeRule.parts];
    newParts[deletingField.partIdx] = {
      ...newParts[deletingField.partIdx],
      rows: newParts[deletingField.partIdx].rows.filter((_: any, i: number) => i !== deletingField.rowIdx)
    };
    setActiveRule({ ...activeRule, parts: newParts });
    setDeletingField(null);
  };

  const handleAddDocType = () => {
    setSelectedNewDocTypes([]);
    setIsAddDocTypeModalOpen(true);
  };

  const toggleNewDocType = (docType: string) => {
    setSelectedNewDocTypes(prev => {
      if (prev.includes(docType)) {
        return prev.filter(d => d !== docType);
      } else {
        return [...prev, docType];
      }
    });
  };

  const confirmAddDocType = () => {
    if (selectedNewDocTypes.length === 0) return;

    setActiveRule((prevRule: any) => {
      const remarkIdx = prevRule.docTypes.findIndex((d: string) => d === t.docTypeRemark);
      const isRemarkPresent = remarkIdx !== -1;
      const insertIdx = isRemarkPresent ? remarkIdx : prevRule.docTypes.length;

      const newDocTypes = [...prevRule.docTypes];
      newDocTypes.splice(insertIdx, 0, ...selectedNewDocTypes);

      return {
        ...prevRule,
        docTypes: newDocTypes,
        parts: prevRule.parts.map((p: any) => ({
          ...p,
          rows: p.rows.map((r: any) => {
            const newValues = [...r.values];
            const emptyVals = selectedNewDocTypes.map(() => ({ type: '', synonyms: [] }));
            newValues.splice(insertIdx, 0, ...emptyVals);
            return {
              ...r,
              values: newValues
            };
          })
        }))
      };
    });
    setIsAddDocTypeModalOpen(false);
  };

  const handleDeleteDocType = (idx: number) => {
    setDeletingDocType(idx);
  };

  const confirmDeleteDocType = () => {
    if (deletingDocType === null) return;
    
    // Prevent deleting Remark column
    if (activeRule.docTypes[deletingDocType] === t.docTypeRemark) {
      setDeletingDocType(null);
      return;
    }
    
    setActiveRule((prevRule: any) => {
      const newDocTypes = prevRule.docTypes.filter((_: any, i: number) => i !== deletingDocType);
      
      return {
        ...prevRule,
        docTypes: newDocTypes,
        parts: prevRule.parts.map((p: any) => ({
          ...p,
          rows: p.rows.map((r: any) => ({
            ...r,
            values: r.values.filter((_: any, i: number) => i !== deletingDocType)
          }))
        }))
      };
    });
    setDeletingDocType(null);
  };

  const handleMoveDocType = (idx: number, direction: 'left' | 'right') => {
    const targetIdx = direction === 'left' ? idx - 1 : idx + 1;
    const lastIdx = activeRule.docTypes.length - 1;
    
    if (idx < 0 || idx >= lastIdx || targetIdx < 0 || targetIdx >= lastIdx) {
      return;
    }

    setActiveRule((prevRule: any) => {
      const newDocTypes = [...prevRule.docTypes];
      const tempDocType = newDocTypes[idx];
      newDocTypes[idx] = newDocTypes[targetIdx];
      newDocTypes[targetIdx] = tempDocType;

      const newParts = prevRule.parts.map((p: any) => ({
        ...p,
        rows: p.rows.map((r: any) => {
          const newValues = [...r.values];
          const tempValue = newValues[idx];
          newValues[idx] = newValues[targetIdx];
          newValues[targetIdx] = tempValue;
          return {
            ...r,
            values: newValues
          };
        })
      }));

      return {
        ...prevRule,
        docTypes: newDocTypes,
        parts: newParts
      };
    });
  };

  const isAnyEditing = editingFieldId !== null;
  const colWidth = isAnyEditing ? 320 : 160;

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-sm space-y-6 animate-in fade-in duration-500 w-full" id="rule-matrix-wrapper">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-y-3 pb-4 border-b border-slate-100 mb-2">
        <div className="flex items-center gap-4 flex-1 min-w-[20rem]">
          <button onClick={onBack} className="w-10 h-10 rounded-[4px] bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-600 transition-colors flex-shrink-0">
            <ArrowLeft size={20} />
          </button>
          <div className="flex-1 min-w-0">
            <div className="mb-2">
              <div className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black tracking-tight border ${
                activeRule.status === 'Active' 
                  ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                  : 'bg-slate-50 text-slate-600 border-slate-200'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                  activeRule.status === 'Active' ? 'bg-emerald-500' : 'bg-slate-400'
                }`}></span>
                {activeRule.status === 'Active' ? t.active : t.inactive}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input 
                type="text" 
                className="text-xl md:text-2xl font-black text-slate-800 tracking-tight bg-transparent border-b-2 border-transparent hover:border-slate-200 focus:border-blue-500 outline-none w-full transition-colors"
                value={language === 'TH' ? (activeRule.nameTh || activeRule.name || '') : (activeRule.name || '')}
                maxLength={250}
                onChange={(e) => {
                  if (language === 'TH') {
                    setActiveRule({...activeRule, nameTh: e.target.value});
                  } else {
                    setActiveRule({...activeRule, name: e.target.value});
                  }
                }}
              />
            </div>
            <input 
              type="text" 
              className="text-slate-500 text-sm tracking-tight bg-transparent border-b border-transparent hover:border-slate-200 focus:border-blue-500 outline-none w-full transition-colors mt-1"
              value={language === 'TH' ? (activeRule.descriptionTh || activeRule.description || '') : (activeRule.description || '')}
              maxLength={250}
              onChange={(e) => {
                if (language === 'TH') {
                  setActiveRule({...activeRule, descriptionTh: e.target.value});
                } else {
                  setActiveRule({...activeRule, description: e.target.value});
                }
              }}
            />
          </div>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-2 flex-shrink-0 ml-4">
           <div className="flex items-center gap-2 px-3 py-1.5 bg-white rounded-lg border border-slate-200 shadow-sm h-9">
             <span className="font-bold text-xs tracking-tight text-slate-700">
               {language === 'TH' ? 'เปิด/ปิดการใช้งาน' : 'Enable/Disable'}
             </span>
             <Switch
               size="small"
               checked={activeRule.status === 'Active'}
               onChange={(checked) => {
                 setActiveRule({...activeRule, status: checked ? 'Active' : 'Inactive'});
               }}
             />
           </div>
           <button onClick={() => setIsCommonNameOpen(true)} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 rounded-[4px] transition-colors font-bold text-xs">
             <Wand2 size={14} />
             <span>{language === 'TH' ? 'เปลี่ยนเป็นชื่อกลาง' : 'Switch to common names'}</span>
           </button>
           <button onClick={handleAddDocType} className="flex items-center gap-2 px-3 py-1.5 bg-white border border-blue-600 hover:bg-blue-50 text-blue-600 rounded-[4px] transition-colors font-bold text-xs md:text-sm tracking-tight w-full sm:w-auto h-9 shadow-sm whitespace-nowrap">
             <FilePlus size={14} />
             <span>{language === 'TH' ? 'เพิ่ม Doc Type' : 'Add Doc Type'}</span>
           </button>
           <button 
             onClick={() => {
               onUpdate(activeRule);
               setToastMessage(language === 'TH' ? 'บันทึกกฎเกณฑ์สำเร็จ' : 'Rule saved successfully');
               setTimeout(() => onBack(), 700);
             }} 
             className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 border border-transparent hover:bg-blue-700 text-white rounded-[4px] transition-colors font-bold text-xs md:text-sm tracking-tight w-full sm:w-auto h-9 shadow-sm whitespace-nowrap"
           >
             <Check size={14} />
             <span>{language === 'TH' ? 'บันทึกกฎเกณฑ์' : 'Save Rule'}</span>
           </button>
        </div>
      </div>

            <div className="flex flex-col gap-2 -mt-2 pb-4 border-b border-slate-100 px-1">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-600 shrink-0 w-[9.5rem]">{language === 'TH' ? 'จับคู่เอกสารด้วยฟิลด์' : 'Match documents by field'}</label>
                <select
                  className="h-9 min-w-[12rem] bg-white border border-slate-200 rounded px-2.5 text-xs font-bold text-slate-700 focus:border-blue-400 outline-none cursor-pointer"
                  style={{ borderRadius: '4px' }}
                  value={activeRule.matchField || ''}
                  onChange={(e) => setActiveRule({ ...activeRule, matchField: e.target.value })}
                >
                  <option value="">{language === 'TH' ? 'เลือกฟิลด์' : 'Choose a field'}</option>
                  {Array.from(new Set([
                    ...((activeRule?.parts || []).flatMap((p: any) => p.rows.flatMap((r: any) => (r.values || []).map((v: any) => v?.schemaField).filter(Boolean)))),
                    ...(activeRule.matchField ? [activeRule.matchField] : [])
                  ])).map((f: any) => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug -mt-1 ml-[10.25rem] max-w-3xl">
                {language === 'TH'
                  ? 'เช่น invoiceNo — ใช้ชื่อกลางเดียวกันทุก Doc Type ในชุดนี้ ระบบจะหาที่หัวเอกสารก่อน ถ้าไม่เจอจะแยกจากแถวในตารางให้เอง'
                  : 'e.g. invoiceNo — use one common name across every Doc Type in this set. The system looks in the document header first and splits it from the table rows if it is not there'}
              </p>
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-600 shrink-0 w-[9.5rem]">{language === 'TH' ? 'นับรายการจาก' : 'Count items from'}</label>
                <select
                  className="h-9 min-w-[12rem] bg-white border border-slate-200 rounded px-2.5 text-xs font-bold text-slate-700 focus:border-blue-400 outline-none cursor-pointer"
                  style={{ borderRadius: '4px' }}
                  value={activeRule.countFrom || ''}
                  onChange={(e) => setActiveRule({ ...activeRule, countFrom: e.target.value })}
                >
                  <option value="">{language === 'TH' ? 'ไม่ระบุ (ให้ระบบเดา)' : 'Not set (let the system guess)'}</option>
                  {(activeRule.docTypes || []).filter((d: string) => d && d.trim() !== '' && d !== t.docTypeRemark).map((d: string) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug -mt-1 ml-[10.25rem] max-w-3xl">
                {language === 'TH'
                  ? 'เอกสารที่หน้าเปรียบเทียบใช้นับรายการสินค้า — การ์ดชุดแรกคือบรรทัดของใบนี้ทั้งหมด แถวของใบอื่นที่จับคู่ไม่ได้จะไปต่อท้ายพร้อมบอกว่ามาจากใบไหน ไม่ระบุ = เดาจากใบที่มีกฎอ้างถึงมากที่สุด ซึ่งจะเปลี่ยนเองเมื่อเพิ่มกฎ'
                  : 'The document the compare page uses to count items — the first set of cards is all of its lines. Unmatched rows from other documents are appended with the document they came from. Not set = guessed from the document most rules refer to, which changes as rules are added'}
              </p>
            </div>

      {/* Compare Type Legend */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 -mt-4 -mb-2 px-1">
        {[
          { color: 'bg-emerald-500', label: language === 'TH' ? 'ตรงกัน' : 'Exact' },
          { color: 'bg-indigo-500', label: 'Bilingual' },
          { color: 'bg-sky-500', label: language === 'TH' ? 'เลข/คำอ่าน' : 'Number/Word' },
          { color: 'bg-orange-500', label: language === 'TH' ? 'ความมีอยู่' : 'Existence' },
          { color: 'bg-rose-500', label: 'Master Lookup' },
          { color: 'bg-pink-500', label: language === 'TH' ? 'ตามเงื่อนไข' : 'Conditional' },
          { color: 'bg-lime-500', label: language === 'TH' ? 'จับคู่รายการตามชื่อ' : 'Item Match' },
          { color: 'bg-amber-500', label: language === 'TH' ? 'วันที่' : 'Date' },
          { color: 'bg-fuchsia-500', label: language === 'TH' ? 'รหัส HS' : 'HS Code' },
          { color: 'bg-violet-500', label: language === 'TH' ? 'รวมยอดตามรายการ' : 'Sum by item' },
          { color: 'bg-slate-400', label: language === 'TH' ? 'ไม่เปรียบเทียบ (แสดงคู่กัน)' : 'No comparison (show side by side)' },
        ].map((item, idx) => (
          <div key={idx} className="flex items-center gap-1">
            <span className={`w-2 h-2 rounded-full shrink-0 ${item.color}`}></span>
            <span className="text-[10px] font-bold text-slate-500 whitespace-nowrap">{item.label}</span>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-auto relative pb-32 max-h-[75vh]"> {/* Added padding for dropdowns and max-height for sticky to work */}
          <table className="w-full text-left border-collapse" style={{ minWidth: `${180 + activeRule.docTypes.length * colWidth}px`}}>
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-3 text-[10px] font-black text-slate-500 uppercase tracking-widest sticky top-0 left-0 bg-slate-50 z-[50] shadow-[2px_2px_5px_rgba(0,0,0,0.02)] min-w-[280px] w-[280px] max-w-[280px] outline outline-1 outline-slate-200 h-[40px]">Field Name</th>
                {activeRule.docTypes.map((col: string, idx: number) => {
                  const isRemark = col === t.docTypeRemark;
                  const canMoveLeft = !isRemark && idx > 0;
                  const canMoveRight = !isRemark && idx < activeRule.docTypes.length - 2;

                  return (
                    <th key={idx} className="px-4 py-3 text-center text-[10px] font-black uppercase tracking-tight sticky top-0 z-[30] outline outline-1 outline-slate-200 h-[40px] bg-slate-100 text-slate-500" style={{ minWidth: `${colWidth}px`, maxWidth: `${colWidth}px`, width: `${colWidth}px` }}>
                      <div className="flex items-center justify-between gap-1 w-full group/head relative">
                        {/* Left button space to keep centering */}
                        <div className="flex items-center w-[20px] justify-start shrink-0">
                          {canMoveLeft && (
                            <button 
                              type="button"
                              onClick={() => handleMoveDocType(idx, 'left')} 
                              className="opacity-0 group-hover/head:opacity-100 text-slate-400 hover:text-blue-600 transition-all p-0.5 rounded-[4px] hover:bg-slate-200 flex-shrink-0 active:scale-95 cursor-pointer"
                              title={language === 'TH' ? 'ย้ายไปซ้าย' : 'Move Left'}
                            >
                              <ChevronLeft size={13} />
                            </button>
                          )}
                        </div>

                        {/* Title text */}
                        <div className="truncate flex-1 text-center font-black px-1" title={col}>
                          {col}
                        </div>

                        {/* Right buttons container */}
                        <div className="flex items-center w-[36px] justify-end gap-1 shrink-0">
                          {canMoveRight && (
                            <button 
                              type="button"
                              onClick={() => handleMoveDocType(idx, 'right')} 
                              className="opacity-0 group-hover/head:opacity-100 text-slate-400 hover:text-blue-600 transition-all p-0.5 rounded-[4px] hover:bg-slate-200 flex-shrink-0 active:scale-95 cursor-pointer"
                              title={language === 'TH' ? 'ย้ายไปขวา' : 'Move Right'}
                            >
                              <ChevronRight size={13} />
                            </button>
                          )}

                          {!isRemark && (
                            <button 
                              type="button"
                              onClick={() => handleDeleteDocType(idx)} 
                              className="opacity-0 group-hover/head:opacity-100 text-slate-350 hover:text-red-500 transition-all p-0.5 rounded-[4px] hover:bg-red-50 flex-shrink-0 cursor-pointer"
                              title={language === 'TH' ? 'ลบประเภทเอกสาร' : 'Delete Document Type'}
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {activeRule.parts.map((section: any, sIdx: number) => (
                <React.Fragment key={sIdx}>
                  <tr className="bg-blue-50/50">
                    <td colSpan={activeRule.docTypes.length + 1} className="py-2.5 text-[11px] font-black text-blue-700 uppercase tracking-widest sticky top-[40px] bg-blue-50 z-[35] shadow-[0_2px_5px_rgba(0,0,0,0.02)] outline outline-1 outline-blue-100">
                      <div className="sticky left-6 w-fit px-6">{section.title}</div>
                    </td>
                  </tr>
                  {section.rows.map((row: any, rIdx: number) => {
                    const isEditing = editingFieldId === row.id;
                    const isDragging = draggedRow?.partIdx === sIdx && draggedRow?.rowIdx === rIdx;
                    const isDragOver = draggedRow?.partIdx === sIdx && dragOverRowIdx === rIdx && !isDragging;
                    return (
                      <tr
                        key={row.id}
                        className={`${isEditing ? 'bg-blue-50/30' : 'hover:bg-slate-50/50'} transition-colors group ${isDragging ? 'opacity-40' : ''} ${isDragOver ? 'shadow-[inset_0_2px_0_0_#1f5df9]' : ''}`}
                        onDragOver={(e) => {
                          if (draggedRow?.partIdx !== sIdx) return;
                          e.preventDefault();
                          if (dragOverRowIdx !== rIdx) setDragOverRowIdx(rIdx);
                        }}
                        onDrop={(e) => {
                          if (draggedRow?.partIdx !== sIdx) return;
                          e.preventDefault();
                          handleReorderRow(sIdx, draggedRow.rowIdx, rIdx);
                          setDraggedRow(null);
                          setDragOverRowIdx(null);
                        }}
                      >
                        <td className="px-6 py-4 text-xs font-bold text-slate-700 sticky left-0 bg-white z-[20] shadow-[2px_0_5px_rgba(0,0,0,0.02)] border-r border-slate-100 align-top min-w-[280px] w-[280px] max-w-[280px]">
                          {isEditing ? (
                             <div className="flex flex-col gap-2 relative">
                               <input type="text" className="w-full bg-white border border-blue-300 rounded-md px-2 py-1 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-100" 
                                  value={language === 'TH' ? (editFormData?.detailTh || editFormData?.detail || '') : (editFormData?.detail || '')} 
                                  onChange={(e) => {
                                    if (language === 'TH') {
                                      setEditFormData({...editFormData, detailTh: e.target.value});
                                    } else {
                                      setEditFormData({...editFormData, detail: e.target.value});
                                    }
                                  }} 
                                  autoFocus
                               />
                               <div className="flex items-center justify-start gap-2 pt-1">
                                  <button 
                                    onClick={() => saveEdit(sIdx, rIdx)} 
                                    disabled={!(language === 'TH' ? (editFormData?.detailTh || editFormData?.detail) : editFormData?.detail) || !editFormData?.values.every((v: any, vIdx: number) => {
                                      const isRemarkCol = activeRule.docTypes[vIdx] === t.docTypeRemark;
                                      return v.type === 'NONE' || !v.type || isRemarkCol || !!v.schemaField;
                                    })}
                                    className="px-3 py-1 bg-blue-600 text-white rounded-[4px] text-[10px] font-bold uppercase tracking-widest shadow-sm hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed">Save</button>
                                  <button onClick={() => { setEditingFieldId(null); setOpenDrawerInfo(null); }} className="px-3 py-1 bg-slate-100 text-slate-600 rounded-[4px] text-[10px] font-bold uppercase tracking-widest hover:bg-slate-200">Cancel</button>
                               </div>
                             </div>
                          ) : (
                             <div className="flex items-start justify-between min-h-[24px] gap-1">
                               <div className="flex items-start gap-1.5 min-w-0">
                                 <span
                                   draggable
                                   onDragStart={(e) => {
                                     e.dataTransfer.effectAllowed = 'move';
                                     setDraggedRow({ partIdx: sIdx, rowIdx: rIdx });
                                   }}
                                   onDragEnd={() => {
                                     setDraggedRow(null);
                                     setDragOverRowIdx(null);
                                   }}
                                   title={language === 'TH' ? 'ลากเพื่อจัดลำดับ' : 'Drag to reorder'}
                                   className="shrink-0 text-slate-300 hover:text-slate-500 cursor-grab active:cursor-grabbing touch-none"
                                 >
                                   <GripVertical size={14} />
                                 </span>
                                 <span className="break-words whitespace-normal leading-snug">{language === 'TH' && row.detailTh ? row.detailTh : row.detail}</span>
                               </div>
                               <div className="flex items-center gap-1 opacity-100 transition-opacity">
                                 <Tooltip content="แก้ไข">
                                   <button onClick={() => startEdit(row)} className="w-6 h-6 rounded-[4px] flex items-center justify-center text-slate-300 hover:text-blue-600 hover:bg-blue-50 transition-colors">
                                     <Pencil size={12} />
                                   </button>
                                 </Tooltip>
                                 <Tooltip content="ลบ">
                                   <button onClick={() => handleDeleteField(sIdx, rIdx)} className="w-6 h-6 rounded-[4px] flex items-center justify-center text-slate-300 hover:text-red-600 hover:bg-red-50 transition-colors">
                                     <Trash2 size={12} />
                                   </button>
                                 </Tooltip>
                               </div>
                             </div>
                          )}
                        </td>
                        {row.values.map((val: any, vIdx: number) => {
                           const currentVal = isEditing ? editFormData.values[vIdx] : val;
                           const isRemarkCol = activeRule.docTypes[vIdx] === t.docTypeRemark;
                           const allRuleFields = activeRule?.parts?.flatMap((p: any) => p.rows.map((r: any) => r.detail)) || [];
                           const isMergedAway = !isEditing && row.values.some((v: any, idx: number) =>
                             idx !== vIdx && v?.isMain && v?.combineFromPrevFlow && (v?.combineDocTypes || []).includes(activeRule.docTypes[vIdx])
                           );
                           return (
                             <td key={vIdx} style={{ minWidth: `${colWidth}px`, maxWidth: `${colWidth}px`, width: `${colWidth}px` }} className={`px-4 py-4 text-center border-r border-slate-50 transition-colors last:border-r-0 align-top ${isEditing ? 'bg-white' : ''}`}>
                               {isEditing ? (
                                  isRemarkCol ? (
                                    <textarea
                                      rows={2}
                                      className="w-full bg-slate-50 border border-slate-200 rounded-md px-2 py-1.5 text-[10px] font-bold text-slate-700 focus:border-blue-400 outline-none transition-colors resize-none"
                                      value={currentVal?.text || ''}
                                      onChange={(e) => {
                                        const newValues = [...editFormData.values];
                                        newValues[vIdx] = { ...newValues[vIdx], text: e.target.value, type: 'TEXT' };
                                        setEditFormData({...editFormData, values: newValues});
                                      }}
                                      placeholder="Type remark here..."
                                    />
                                  ) : (
                                  <div className="flex flex-col gap-2">
                                    <div className="flex items-center gap-1.5 justify-center mb-1">
                                      <input 
                                        type="checkbox" 
                                        id={`main-doc-${row.id}-${vIdx}`}
                                        checked={currentVal?.isMain || false}
                                        onChange={(e) => {
                                          const checked = e.target.checked;
                                          // self-compare belongs to the main document only, so a column that stops being main loses it
                                          const newValues = editFormData.values.map((v: any, index: number) => {
                                            const nowMain = index === vIdx ? checked : false;
                                            const { selfCmpField, selfCmpType, ...rest } = v || {};
                                            return {
                                              ...(nowMain ? v : rest),
                                              isMain: nowMain,
                                              type: index === vIdx && checked ? '' : v.type
                                            };
                                          });
                                          setEditFormData({...editFormData, values: newValues});
                                        }}
                                        className="w-3 h-3 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer accent-blue-600"
                                      />
                                      <label htmlFor={`main-doc-${row.id}-${vIdx}`} className="text-[9px] font-bold tracking-tight uppercase text-blue-600 cursor-pointer select-none">
                                        {language === 'TH' ? 'เอกสารหลัก' : 'Main Doc'}
                                      </label>
                                    </div>
                                    {currentVal?.isMain && (
                                      <div className="flex items-center gap-1.5 justify-center mb-1">
                                        <input
                                          type="checkbox"
                                          id={`combine-flow-${row.id}-${vIdx}`}
                                          checked={currentVal?.combineFromPrevFlow || false}
                                          onChange={(e) => {
                                            const checked = e.target.checked;
                                            const newValues = [...editFormData.values];
                                            newValues[vIdx] = {
                                              ...newValues[vIdx],
                                              combineFromPrevFlow: checked,
                                              combineDocTypes: newValues[vIdx].combineDocTypes || []
                                            };
                                            setEditFormData({...editFormData, values: newValues});
                                            if (checked) {
                                              setOpenDrawerInfo({
                                                colIdx: vIdx,
                                                rowId: row.id,
                                                fieldName: row.detail,
                                                docType: activeRule.docTypes[vIdx]
                                              });
                                            } else {
                                              if (openDrawerInfo?.rowId === row.id && openDrawerInfo?.colIdx === vIdx) {
                                                setOpenDrawerInfo(null);
                                              }
                                              // Turning off a merged column is table-wide too: restore
                                              // every other row's cell right away, no drawer needed.
                                              const existingSnapshot = activeRule.combineSnapshots?.[vIdx];
                                              if (existingSnapshot) {
                                                const newParts = activeRule.parts.map((part: any) => ({
                                                  ...part,
                                                  rows: part.rows.map((r: any) => {
                                                    if (r.id === row.id || !(r.id in existingSnapshot)) return r;
                                                    const rowValues = [...r.values];
                                                    rowValues[vIdx] = existingSnapshot[r.id];
                                                    return { ...r, values: rowValues };
                                                  })
                                                }));
                                                const remainingSnapshots = { ...activeRule.combineSnapshots };
                                                delete remainingSnapshots[vIdx];
                                                setActiveRule({ ...activeRule, parts: newParts, combineSnapshots: remainingSnapshots });
                                                setToastMessage(language === 'TH' ? 'ยกเลิกการรวมข้อมูล คืนค่าฟิลด์อื่นแล้ว' : 'Combine turned off — other fields restored');
                                              }
                                            }
                                          }}
                                          className="w-3 h-3 text-blue-600 rounded border-slate-300 focus:ring-blue-500 cursor-pointer accent-blue-600"
                                        />
                                        <label htmlFor={`combine-flow-${row.id}-${vIdx}`} className="text-[9px] font-bold tracking-tight uppercase text-blue-600 cursor-pointer select-none">
                                          {language === 'TH' ? 'รวมข้อมูลทุกเอกสารจากโฟลว์ก่อนหน้า' : 'Combine all docs from previous flow'}
                                        </label>
                                        {currentVal?.combineFromPrevFlow && (
                                          <button
                                            type="button"
                                            onClick={() => setOpenDrawerInfo({
                                              colIdx: vIdx,
                                              rowId: row.id,
                                              fieldName: row.detail,
                                              docType: activeRule.docTypes[vIdx]
                                            })}
                                            className={`p-1 rounded-[4px] transition-all shrink-0 cursor-pointer ${
                                              openDrawerInfo && openDrawerInfo.rowId === row.id && openDrawerInfo.colIdx === vIdx
                                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-blue-600'
                                            }`}
                                            title={language === 'TH' ? 'เลือกประเภทเอกสาร' : 'Select document types'}
                                          >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-settings-2"><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>
                                          </button>
                                        )}
                                      </div>
                                    )}
                                    {(() => {
                                      const docColName = activeRule.docTypes[vIdx];
                                      const schemasForDoc = getSchemasForDocType(docColName);
                                      const hasMultipleSchemas = schemasForDoc.length > 1;
                                      
                                      const docTypeId = getDocTypeIdFromColName(docColName);
                                      const selectedSchemaId = currentVal?.schemaId || (currentVal?.schemaField ? DEFAULT_SCHEMAS.find(schema => 
                                        schema.configs?.some(cfg => 
                                          cfg.docTypeId === docTypeId && 
                                          cfg.labels.some(lbl => lbl.name === currentVal.schemaField)
                                        )
                                      )?.id : '');

                                      const labelsToDisplay = getLabelsForDocTypeAndSchema(docColName, selectedSchemaId);

                                      return (
                                        <>
                                          {hasMultipleSchemas && (
                                            <select
                                              className="w-full border border-slate-200 bg-slate-50 rounded px-2 py-1.5 text-[10px] font-bold text-slate-700 outline-none focus:border-blue-400 mb-2"
                                              style={{ borderRadius: '4px' }}
                                              value={selectedSchemaId}
                                              onChange={(e) => {
                                                const sId = e.target.value;
                                                const newValues = [...editFormData.values];
                                                newValues[vIdx] = { 
                                                  ...newValues[vIdx], 
                                                  schemaId: sId,
                                                  schemaField: '' // reset label map when schema changes
                                                };
                                                setEditFormData({...editFormData, values: newValues});
                                              }}
                                            >
                                              <option value="">{language === 'TH' ? 'เลือกรูปแบบเอกสาร' : 'Choose a format'}</option>
                                              {schemasForDoc.map(schema => (
                                                <option key={schema.id} value={schema.id}>{schema.name}</option>
                                              ))}
                                            </select>
                                          )}

                                          <select
                                            className={`w-full border rounded-md px-2 py-1.5 text-[10px] font-bold text-slate-700 outline-none transition-colors mb-2 ${
                                              currentVal?.type !== 'NONE' && currentVal?.type && !currentVal?.schemaField 
                                                ? 'border-red-400 focus:border-red-500 ring-1 ring-red-400 bg-red-50' 
                                                : 'border-slate-200 focus:border-blue-400 bg-slate-50'
                                            }`}
                                            value={currentVal?.schemaField || ''}
                                            disabled={hasMultipleSchemas && !selectedSchemaId}
                                            onChange={(e) => {
                                              const labelVal = e.target.value;
                                              const newValues = [...editFormData.values];
                                              newValues[vIdx] = { 
                                                ...newValues[vIdx], 
                                                schemaField: labelVal,
                                                schemaId: selectedSchemaId 
                                              };
                                              if (!labelVal) {
                                                newValues[vIdx].type = '';
                                              }
                                              setEditFormData({...editFormData, values: newValues});
                                            }}
                                            style={{ borderRadius: '4px' }}
                                          >
                                            <option value="">
                                              {hasMultipleSchemas && !selectedSchemaId 
                                                ? (language === 'TH' ? 'เลือกรูปแบบเอกสารก่อน' : 'Choose a format first')
                                                : (language === 'TH' ? 'เลือก Label' : 'Select Label')
                                              }
                                            </option>
                                            {(currentVal?.schemaField && !labelsToDisplay.includes(currentVal.schemaField)
                                              ? [currentVal.schemaField, ...labelsToDisplay]
                                              : labelsToDisplay
                                            ).map(label => (
                                              <option key={label} value={label}>{label}</option>
                                            ))}
                                          </select>
                                        </>
                                      );
                                    })()}
                                    {!!currentVal?.schemaField && currentVal?.isMain && isArrayField(currentVal?.schemaField) && (
                                      <div className="bg-slate-50 border border-slate-200/60 p-3 rounded-lg text-left mt-2 flex flex-col gap-2.5 shadow-sm relative">
                                        <div className="text-[10px] font-black tracking-wider text-slate-400 uppercase select-none">
                                          {language === 'TH' ? 'ARRAY ITEM MATCHING' : 'ARRAY ITEM MATCHING'}
                                        </div>
                                        
                                        {/* Radios for Mode Selection */}
                                        <div className="flex gap-4 items-center">
                                          <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-slate-700 select-none">
                                            <input 
                                              type="radio"
                                              name={`arrayMatchingMode-${row.id}-${vIdx}`}
                                              checked={currentVal?.arrayMatchingMode !== 'position'}
                                              onChange={() => {
                                                const newValues = [...editFormData.values];
                                                newValues[vIdx] = {
                                                  ...newValues[vIdx],
                                                  arrayMatchingMode: 'key-based',
                                                  arrayMatchingKey: newValues[vIdx].arrayMatchingKey || ['itemId'],
                                                  arrayMatchingFields: newValues[vIdx].arrayMatchingFields || ['hsCode', 'description', 'quantity'],
                                                  fallbackToIndex: newValues[vIdx].fallbackToIndex !== false
                                                };
                                                setEditFormData({...editFormData, values: newValues});
                                              }}
                                              className="w-3.5 h-3.5 text-blue-600 border-slate-300 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                                            />
                                            <span>Key-based</span>
                                          </label>
                                          
                                          <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-slate-700 select-none">
                                            <input 
                                              type="radio"
                                              name={`arrayMatchingMode-${row.id}-${vIdx}`}
                                              checked={currentVal?.arrayMatchingMode === 'position'}
                                              onChange={() => {
                                                const newValues = [...editFormData.values];
                                                newValues[vIdx] = {
                                                  ...newValues[vIdx],
                                                  arrayMatchingMode: 'position'
                                                };
                                                setEditFormData({...editFormData, values: newValues});
                                              }}
                                              className="w-3.5 h-3.5 text-blue-600 border-slate-300 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                                            />
                                            <span>By position</span>
                                          </label>
                                        </div>

                                        {/* Inputs if Key-based is selected */}
                                        {currentVal?.arrayMatchingMode !== 'position' && (
                                          <div className="flex flex-col gap-2 mt-0.5 animate-in fade-in duration-150">
                                            {/* Key Selection Multi-Select */}
                                            <div className="relative" id={`array-key-wrapper-${row.id}-${vIdx}`}>
                                              <div className="w-full bg-white border border-slate-200 focus:border-blue-500 rounded p-1.5 flex flex-wrap items-center gap-1 min-h-[30px] pr-6 cursor-pointer" style={{ borderRadius: '4px' }} onClick={() => {
                                                const el = document.getElementById(`array-keys-dropdown-${row.id}-${vIdx}`);
                                                if (el) el.classList.toggle('hidden');
                                              }}>
                                                {(Array.isArray(currentVal?.arrayMatchingKey) ? currentVal.arrayMatchingKey : (typeof currentVal?.arrayMatchingKey === 'string' ? [currentVal.arrayMatchingKey] : ['itemId'])).map((fld: string) => (
                                                  <span key={fld} className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[9.5px] font-bold px-1.5 py-0.5 rounded border border-slate-200">
                                                    {fld}
                                                    <button 
                                                      type="button"
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        const currentKeys = Array.isArray(currentVal?.arrayMatchingKey) ? currentVal.arrayMatchingKey : (typeof currentVal?.arrayMatchingKey === 'string' ? [currentVal.arrayMatchingKey] : ['itemId']);
                                                        const nextKeys = currentKeys.filter((f: string) => f !== fld);
                                                        const newValues = [...editFormData.values];
                                                        newValues[vIdx] = {
                                                          ...newValues[vIdx],
                                                          arrayMatchingKey: nextKeys.length > 0 ? nextKeys : ['itemId'] // prevent empty
                                                        };
                                                        setEditFormData({...editFormData, values: newValues});
                                                      }}
                                                      className="text-slate-400 hover:text-red-500 font-bold ml-0.5 select-none cursor-pointer"
                                                    >
                                                      ×
                                                    </button>
                                                  </span>
                                                ))}
                                                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-down"><path d="m6 9 6 6 6-6"/></svg>
                                                </div>
                                              </div>

                                              {/* Toggle popup options for multi-select */}
                                              <div id={`array-keys-dropdown-${row.id}-${vIdx}`} className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-[200] hidden p-1.5 text-left flex flex-col gap-1 max-h-[150px] overflow-y-auto">
                                                {['itemId', 'itemCode', 'sku', 'productName'].map(opt => {
                                                  const currentKeys = Array.isArray(currentVal?.arrayMatchingKey) ? currentVal.arrayMatchingKey : (typeof currentVal?.arrayMatchingKey === 'string' ? [currentVal.arrayMatchingKey] : ['itemId']);
                                                  const isSelected = currentKeys.includes(opt);
                                                  return (
                                                    <label key={opt} className="flex items-center gap-2 px-1.5 py-1 hover:bg-slate-50 text-[9.5px] font-bold text-slate-600 cursor-pointer select-none">
                                                      <input 
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => {
                                                          const nextKeys = isSelected 
                                                            ? currentKeys.filter((f: string) => f !== opt)
                                                            : [...currentKeys, opt];
                                                          const newValues = [...editFormData.values];
                                                          newValues[vIdx] = {
                                                            ...newValues[vIdx],
                                                            arrayMatchingKey: nextKeys.length > 0 ? nextKeys : ['itemId']
                                                          };
                                                          setEditFormData({...editFormData, values: newValues});
                                                        }}
                                                        className="w-3 h-3 text-blue-600 border-slate-300 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                                                      />
                                                      <span>{opt}</span>
                                                    </label>
                                                  );
                                                })}
                                              </div>
                                            </div>

                                            {/* Multi-select for field lists */}
                                            <div className="relative">
                                              <div className="w-full bg-white border border-blue-400 focus:border-blue-500 rounded p-1.5 flex flex-wrap items-center gap-1 min-h-[30px] pr-6 cursor-pointer" style={{ borderRadius: '4px' }} onClick={() => {
                                                const el = document.getElementById(`array-fields-dropdown-${row.id}-${vIdx}`);
                                                if (el) el.classList.toggle('hidden');
                                              }}>
                                                {(currentVal?.arrayMatchingFields || ['hsCode', 'description', 'quantity']).map((fld: string) => (
                                                  <span key={fld} className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[9.5px] font-bold px-1.5 py-0.5 rounded border border-slate-200">
                                                    {fld}
                                                    <button 
                                                      type="button"
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        const currentFields = currentVal?.arrayMatchingFields || ['hsCode', 'description', 'quantity'];
                                                        const nextFields = currentFields.filter((f: string) => f !== fld);
                                                        const newValues = [...editFormData.values];
                                                        newValues[vIdx] = {
                                                          ...newValues[vIdx],
                                                          arrayMatchingFields: nextFields
                                                        };
                                                        setEditFormData({...editFormData, values: newValues});
                                                      }}
                                                      className="text-slate-400 hover:text-red-500 font-bold ml-0.5 select-none cursor-pointer"
                                                    >
                                                      ×
                                                    </button>
                                                  </span>
                                                ))}
                                                <div className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                                                  <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-down"><path d="m6 9 6 6 6-6"/></svg>
                                                </div>
                                              </div>

                                              {/* Toggle popup options for multi-select */}
                                              <div id={`array-fields-dropdown-${row.id}-${vIdx}`} className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-[200] hidden p-1.5 text-left flex flex-col gap-1 max-h-[150px] overflow-y-auto">
                                                {['hsCode', 'description', 'quantity', 'itemId', 'price', 'amount'].map(opt => {
                                                  const isSelected = (currentVal?.arrayMatchingFields || ['hsCode', 'description', 'quantity']).includes(opt);
                                                  return (
                                                    <label key={opt} className="flex items-center gap-2 px-1.5 py-1 hover:bg-slate-50 text-[9.5px] font-bold text-slate-600 cursor-pointer select-none">
                                                      <input 
                                                        type="checkbox"
                                                        checked={isSelected}
                                                        onChange={() => {
                                                          const currentFields = currentVal?.arrayMatchingFields || ['hsCode', 'description', 'quantity'];
                                                          const nextFields = isSelected 
                                                            ? currentFields.filter((f: string) => f !== opt)
                                                            : [...currentFields, opt];
                                                          const newValues = [...editFormData.values];
                                                          newValues[vIdx] = {
                                                            ...newValues[vIdx],
                                                            arrayMatchingFields: nextFields
                                                          };
                                                          setEditFormData({...editFormData, values: newValues});
                                                        }}
                                                        className="w-3 h-3 text-blue-600 border-slate-300 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                                                      />
                                                      <span>{opt}</span>
                                                    </label>
                                                  );
                                                })}
                                              </div>
                                            </div>

                                            {/* Checkbox Fallback to Index */}
                                            <label className="flex items-center gap-2 cursor-pointer text-[10px] font-bold text-slate-600 select-none mt-1">
                                              <input 
                                                type="checkbox"
                                                checked={currentVal?.fallbackToIndex !== false}
                                                onChange={(e) => {
                                                  const newValues = [...editFormData.values];
                                                  newValues[vIdx] = {
                                                    ...newValues[vIdx],
                                                    fallbackToIndex: e.target.checked
                                                  };
                                                  setEditFormData({...editFormData, values: newValues});
                                                }}
                                                className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300 accent-blue-600 focus:outline-none cursor-pointer"
                                              />
                                              <span>{language === 'TH' ? 'Fallback to index' : 'Fallback to index'}</span>
                                            </label>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                    {!!currentVal?.schemaField && !currentVal?.isMain && (
                                      <div className="flex items-center gap-1.5 w-full animate-in fade-in slide-in-from-top-1 duration-200">
                                        <select 
                                          className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-[10px] font-bold text-slate-700 focus:border-blue-400 outline-none transition-colors"
                                          style={{ borderRadius: '4px' }}
                                          value={currentVal?.type || ''}
                                          onChange={(e) => {
                                             const typeVal = e.target.value;
                                             setEditFormData({...editFormData, values: withType(editFormData.values, vIdx, typeVal)});
                                             
                                             // Auto open the drawer when a compare type is newly selected
                                             if (typeVal && typeVal !== 'NONE') {
                                               setOpenDrawerInfo({
                                                 colIdx: vIdx,
                                                 rowId: row.id,
                                                 fieldName: row.detail,
                                                 docType: activeRule.docTypes[vIdx]
                                               });
                                             } else {
                                               if (openDrawerInfo?.rowId === row.id && openDrawerInfo?.colIdx === vIdx) {
                                                 setOpenDrawerInfo(null);
                                               }
                                             }
                                          }}
                                        >
                                          <option value="" disabled hidden>{language === 'TH' ? 'เลือกวิธีการเปรียบเทียบ' : 'Select Style'}</option>
                                          <option value="EXACT">{language === 'TH' ? 'ตรงกันทุกตัวอักษร (Exact)' : 'Exact match'}</option>
                                          <option value="BILINGUAL">{language === 'TH' ? 'เทียบความหมายด้วย AI (Bilingual AI)' : 'Cross-language match (Bilingual AI)'}</option>
                                          <option value="NUMBER_WORD">{language === 'TH' ? 'ตัวเลข / คำอ่าน' : 'Number / Word'}</option>
                                          <option value="EXISTENCE">{language === 'TH' ? 'ตรวจว่ามีค่าหรือไม่' : 'Existence'}</option>
                                          <option value="MASTER_LOOKUP">{language === 'TH' ? 'Master Lookup (ค้นข้อมูลหลัก)' : 'Master lookup'}</option>
                                          <option value="CONDITIONAL">{language === 'TH' ? 'เปรียบเทียบตามเงื่อนไข' : 'Conditional'}</option>
                                          <option value="VALUE_GROUPS">{language === 'TH' ? 'เทียบตามกลุ่มค่า' : 'Value groups'}</option>
                                          <option value="DATE_NORMALIZATION">{language === 'TH' ? 'ปรับรูปแบบวันที่' : 'Date normalization'}</option>
                                          <option value="HS_CODE">{language === 'TH' ? 'เทียบรหัส HS' : 'HS code'}</option>
                                          <option value="SUM_BY_ITEM">{language === 'TH' ? 'รวมยอดตามรายการ' : 'Sum by item'}</option>
                                          {canItemMatch(editFormData.values, vIdx) && (
                                            <option value="ITEM_MATCH">{language === 'TH' ? 'จับคู่รายการตามชื่อ (ITEM MATCH)' : 'Match items by name'}</option>
                                          )}
                                          <option value="NONE">{language === 'TH' ? 'ไม่เปรียบเทียบ (แสดงคู่กัน)' : 'No comparison (show side by side)'}</option>
                                        </select>
                                        {currentVal?.type && currentVal?.type !== 'NONE' && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (openDrawerInfo && openDrawerInfo.rowId === row.id && openDrawerInfo.colIdx === vIdx) {
                                                setOpenDrawerInfo(null);
                                              } else {
                                                setOpenDrawerInfo({
                                                  colIdx: vIdx,
                                                  rowId: row.id,
                                                  fieldName: row.detail,
                                                  docType: activeRule.docTypes[vIdx]
                                                });
                                              }
                                            }}
                                            className={`p-1.5 rounded-[4px] transition-all shrink-0 cursor-pointer ${
                                              openDrawerInfo && openDrawerInfo.rowId === row.id && openDrawerInfo.colIdx === vIdx
                                                ? 'bg-blue-600 text-white hover:bg-blue-700'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-blue-600'
                                            }`}
                                            style={{ borderRadius: '4px' }}
                                            title={language === 'TH' ? 'เปิด-ปิด การตั้งค่าย่อย' : 'Toggle sub-settings'}
                                          >
                                            <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-settings-2"><path d="M20 7h-9"/><path d="M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg>
                                          </button>
                                        )}
                                      </div>
                                    )}
                                    {!!currentVal?.schemaField && !!currentVal?.isMain && (
                                      <div className="flex flex-col gap-1.5 w-full">
                                        <button
                                          type="button"
                                          className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-blue-600 cursor-pointer text-left"
                                          onClick={() => setSelfCmpOpen({ ...selfCmpOpen, [`${row.id}-${vIdx}`]: !selfCmpOpen[`${row.id}-${vIdx}`] })}
                                        >
                                          <span className="text-[8px]">{(selfCmpOpen[`${row.id}-${vIdx}`] || currentVal?.selfCmpField) ? '▼' : '▶'}</span>
                                          <span>{language === 'TH' ? 'เทียบกับฟิลด์อื่นในเอกสารนี้' : 'Compare with another field in this document'}</span>
                                        </button>
                                        {(selfCmpOpen[`${row.id}-${vIdx}`] || currentVal?.selfCmpField) && (
                                          <div className="flex flex-col gap-1.5">
                                            <input
                                              type="text"
                                              className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-[10px] font-bold text-slate-700 focus:border-blue-400 outline-none"
                                              style={{ borderRadius: '4px' }}
                                              placeholder={language === 'TH' ? 'เช่น totalCBMComputed' : 'e.g. totalCBMComputed'}
                                              value={currentVal?.selfCmpField || ''}
                                              onChange={(e) => {
                                                const newValues = [...editFormData.values];
                                                newValues[vIdx] = { ...newValues[vIdx], selfCmpField: e.target.value };
                                                setEditFormData({ ...editFormData, values: newValues });
                                              }}
                                            />
                                            <select
                                              className="w-full bg-slate-50 border border-slate-200 rounded px-2 py-1.5 text-[10px] font-bold text-slate-700 focus:border-blue-400 outline-none cursor-pointer"
                                              style={{ borderRadius: '4px' }}
                                              value={currentVal?.selfCmpType || 'NONE'}
                                              onChange={(e) => {
                                                const newValues = [...editFormData.values];
                                                newValues[vIdx] = { ...newValues[vIdx], selfCmpType: e.target.value };
                                                setEditFormData({ ...editFormData, values: newValues });
                                              }}
                                            >
                                              <option value="NONE">{language === 'TH' ? 'ไม่เปรียบเทียบ (แสดงคู่กัน)' : 'No comparison (show side by side)'}</option>
                                              <option value="EXACT">{language === 'TH' ? 'ตรงกันทุกตัวอักษร (Exact)' : 'Exact match'}</option>
                                              <option value="NUMBER_WORD">{language === 'TH' ? 'ตัวเลข / คำอ่าน' : 'Number / Word'}</option>
                                              <option value="EXISTENCE">{language === 'TH' ? 'ตรวจว่ามีค่าหรือไม่' : 'Existence'}</option>
                                              <option value="DATE_NORMALIZATION">{language === 'TH' ? 'ปรับรูปแบบวันที่' : 'Date normalization'}</option>
                                            </select>
                                          </div>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                  )
                                ) : (
                                  isRemarkCol ? (
                                    <div className="text-[10px] font-bold text-slate-500 whitespace-pre-wrap">
                                      {val?.text || '-'}
                                    </div>
                                  ) : isMergedAway ? (
                                    <div className="flex flex-col gap-1 items-center justify-center w-full px-2">
                                      <div className="flex items-center gap-1 bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full text-[8px] font-black border border-blue-200">
                                        <Check size={9} className="text-blue-600 shrink-0" />
                                        <span>{language === 'TH' ? 'รวมข้อมูล' : 'Combined'}</span>
                                      </div>
                                    </div>
                                  ) : (
                                  <div className="flex flex-col gap-1 items-center justify-center relative w-full px-2">
                                    {val?.schemaField && (val?.isMain || (val?.type !== 'NONE' && val?.type)) ? (
                                      <div className="flex items-center gap-1.5 w-full mb-1">
                                        <div className="flex-1 text-center px-1.5 py-0.5 rounded border border-slate-200 bg-slate-50 max-w-full overflow-hidden text-ellipsis whitespace-nowrap h-[22px] flex items-center justify-center">
                                          <span className="text-[9px] font-bold text-slate-600 block truncate">{val.schemaField}</span>
                                        </div>
                                        {val?.isMain && (
                                          <div className="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded text-[8px] font-black border border-blue-200 h-[22px] flex items-center justify-center shrink-0">
                                            MAIN
                                          </div>
                                        )}
                                      </div>
                                    ) : (
                                      val?.isMain && (
                                        <div className="bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded text-[8px] font-black border border-blue-200 h-[22px] flex items-center justify-center mb-1">
                                          MAIN
                                        </div>
                                      )
                                    )}
                                    {val?.isMain && val?.combineFromPrevFlow && (
                                      <div className="flex items-center gap-1 bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded-full text-[8px] font-black border border-blue-200 mb-1">
                                        <Check size={9} className="text-blue-600 shrink-0" />
                                        <span>{language === 'TH' ? 'รวมข้อมูล' : 'Combined'}</span>
                                      </div>
                                    )}
                                    {val?.isMain ? (
                                      isArrayField(val?.schemaField) && (
                                        <div className="bg-blue-50 border border-blue-200 text-[#1f5df9] text-[8.5px] font-bold px-2 py-1 rounded-full text-center tracking-tight shadow-sm">
                                          Key: {Array.isArray(val?.arrayMatchingKey) ? val.arrayMatchingKey.join(', ') : (val?.arrayMatchingKey || 'itemId')} • {val?.fallbackToIndex !== false ? '1 fallback' : 'no fallback'}
                                        </div>
                                      )
                                    ) : (
                                      <div className={`inline-flex items-center justify-center w-full min-w-[100px] px-2 py-1.5 rounded-md text-[9px] font-bold tracking-tight uppercase ${
                                      val?.type === 'EXACT' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 
                                      val?.type === 'BILINGUAL' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' :
                                      val?.type === 'NUMBER_WORD' ? 'bg-sky-50 text-sky-700 border-sky-200' :
                                      val?.type === 'EXISTENCE' ? 'bg-orange-50 text-orange-700 border-orange-200' :
                                      val?.type === 'MASTER_LOOKUP' ? 'bg-rose-50 text-rose-700 border-rose-200' :
                                      val?.type === 'CONDITIONAL' ? 'bg-pink-50 text-pink-700 border-pink-200' :
                                      val?.type === 'VALUE_GROUPS' ? 'bg-cyan-50 text-cyan-700 border-cyan-200' :
                                      val?.type === 'ITEM_MATCH' ? 'bg-lime-50 text-lime-700 border-lime-200' :
                                      val?.type === 'DATE_NORMALIZATION' ? 'bg-amber-50 text-amber-700 border-amber-200' :
                                      val?.type === 'HS_CODE' ? 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200' :
                                      val?.type === 'SUM_BY_ITEM' ? 'bg-violet-50 text-violet-700 border-violet-200' :
                                      val?.type === 'NONE' ? 'bg-slate-100 text-slate-500 border-slate-300' :
                                      'bg-slate-50 text-slate-400 border-slate-200'
                                    } border`}>
                                      {getTypeLabel(val?.type ?? '')}
                                    </div>
                                    )}
                                    {(() => {
                                      const type = val?.type;
                                      if (val?.isMain || !type || type === 'NONE') return null;

                                      switch (type) {
                                        case 'BILINGUAL':
                                          return (
                                            <div className="flex items-center justify-center gap-1 mt-1.5 text-[8px] font-black text-slate-500 bg-slate-100/80 px-1.5 py-0.5 rounded-lg border border-slate-200/50">
                                              <ShieldCheck size={10} className="text-blue-500 shrink-0" />
                                              <span>Threshold: {val.threshold !== undefined ? val.threshold : 80}%</span>
                                            </div>
                                          );
                                        case 'NUMBER_WORD':
                                          return (
                                            <div className="flex flex-col items-center gap-0.5 mt-1.5 text-[8px] font-bold text-slate-500 bg-slate-50 px-1.5 py-1 rounded border border-slate-200/50 max-w-full text-center">
                                              <div>Tolerance: {val.tolerance !== undefined ? val.tolerance : 0}</div>
                                              {val.thaiDigits !== false && <div className="text-[7.5px] text-blue-600 font-black">✓ Thai Numerals</div>}
                                            </div>
                                          );
                                        case 'MASTER_LOOKUP':
                                          return (
                                            <div className="flex items-center justify-center gap-1 mt-1.5 text-[8px] font-black text-rose-600 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200/50 text-center max-w-full">
                                              {val.lookupSource === 'DOC_TYPE' ? (
                                                <span className="truncate">{val.lookupDocType || '—'}{val.lookupMatchColumns ? ` · ${val.lookupMatchColumns}` : ''}</span>
                                              ) : (
                                                <span>DB: {val.masterDb || 'Customers'}</span>
                                              )}
                                            </div>
                                          );
                                        case 'CONDITIONAL':
                                          return (
                                            <div className="flex flex-col gap-0.5 mt-1.5 text-[7.5px] font-black text-pink-600 bg-pink-50/50 px-1.5 py-1 rounded border border-pink-200/40 text-left w-full overflow-hidden text-ellipsis">
                                              <div className="opacity-75 font-bold">If: {val.condField || 'Payment Term'}</div>
                                              <div className="font-bold">= {val.condValue || 'L/C'}</div>
                                              <div className="text-[7px] text-slate-500 font-extrabold border-t border-pink-200/30 pt-0.5 mt-0.5">Use: {val.condSource || 'L/C No.'}</div>
                                            </div>
                                          );
                                        case 'VALUE_GROUPS': {
                                          const groups: { when: string[]; accept: string[] }[] = (val.vgCases || []).filter((c: any) => c.when?.length > 0 && c.accept?.length > 0);
                                          return (
                                            <div className="flex flex-col gap-0.5 mt-1.5 text-[7.5px] font-black text-cyan-700 bg-cyan-50/60 px-1.5 py-1 rounded border border-cyan-200/50 text-left w-full overflow-hidden">
                                              <div className="opacity-75 font-bold truncate">{val.vgRefDoc || '—'} · {val.vgRefField || '—'}</div>
                                              {groups.length === 0 ? (
                                                <div className="text-slate-400 font-bold">{language === 'TH' ? 'ยังไม่ได้ตั้งกลุ่มค่า' : 'No groups yet'}</div>
                                              ) : groups.slice(0, 2).map((c, i) => (
                                                <div key={i} className="font-bold truncate border-t border-cyan-200/30 pt-0.5 mt-0.5">{c.when.join('/')} → {c.accept.join('/')}</div>
                                              ))}
                                              {groups.length > 2 && <div className="text-slate-400 font-bold">+{groups.length - 2} {language === 'TH' ? 'กรณี' : 'more'}</div>}
                                            </div>
                                          );
                                        }
                                        case 'ITEM_MATCH':
                                          return (
                                            <div className="flex flex-col gap-0.5 mt-1.5 text-[7.5px] font-black text-lime-700 bg-lime-50/70 px-1.5 py-1 rounded border border-lime-200/60 text-left w-full overflow-hidden">
                                              <div className="opacity-75 font-bold truncate">{language === 'TH' ? 'แถวตามเอกสาร' : 'Rows follow'}: {val.imRefDoc || '—'}</div>
                                              <div className="font-bold truncate border-t border-lime-200/40 pt-0.5 mt-0.5">
                                                {val.imMatchMode === 'EXACT' ? (language === 'TH' ? 'ชื่อเหมือนกันทุกตัว' : 'Same name') : val.imMatchMode === 'STARTS' ? (language === 'TH' ? 'ชื่ออ้างอิงขึ้นต้นด้วยชื่อนี้' : 'Reference name starts with this') : (language === 'TH' ? 'มีคำเหมือนกันครบ' : 'All words of the name')}
                                              </div>
                                            </div>
                                          );
                                        case 'DATE_NORMALIZATION':
                                          return (
                                            <div className="flex items-center justify-center gap-1 mt-1.5 text-[8px] font-black text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200/40">
                                              <div className="flex flex-col gap-0.5 items-center">
                                                {val.dateBuddhist === true && val.dateADToBE !== true && <span>{language === 'TH' ? 'พ.ศ. → ค.ศ.' : 'BE → AD'}</span>}
                                                {val.dateADToBE === true && <span>{language === 'TH' ? 'ค.ศ. → พ.ศ.' : 'AD → BE'}</span>}
                                                {val.dateBuddhist !== true && !val.dateADToBE && <span>{language === 'TH' ? 'ไม่แปลงปี' : 'No year conversion'}</span>}
                                              </div>
                                            </div>
                                          );
                                        case 'HS_CODE':
                                          return (
                                            <div className="flex items-center justify-center gap-1 mt-1.5 text-[8px] font-black text-fuchsia-700 bg-fuchsia-50 px-1.5 py-0.5 rounded border border-fuchsia-200/50">
                                              <span>{language === 'TH' ? `HS ${val.hsDigits === 8 ? 8 : 6} หลัก` : `HS ${val.hsDigits === 8 ? 8 : 6} digits`}</span>
                                            </div>
                                          );
                                        case 'SUM_BY_ITEM':
                                          return (
                                            <div className="flex flex-col gap-0.5 mt-1.5 text-[7.5px] font-black text-violet-700 bg-violet-50/70 px-1.5 py-1 rounded border border-violet-200/60 text-left w-full overflow-hidden">
                                              <div className="font-bold truncate">{language === 'TH' ? 'เทียบเป็นหน่วย' : 'Compared in'}: {val.sbiBaseUnit ?? 'PC'}</div>
                                              <div className="font-bold truncate border-t border-violet-200/40 pt-0.5 mt-0.5">{language === 'TH' ? 'ต่างได้ไม่เกิน' : 'Allowed difference'}: {val.sbiTolerance ?? 0}</div>
                                            </div>
                                          );
                                        default:
                                          return null;
                                      }
                                    })()}
                                    {val?.isMain && val?.selfCmpField && val?.selfCmpType && val.selfCmpType !== 'NONE' && (
                                      <div className="flex flex-col items-center gap-0.5 mt-1.5 text-[8px] font-black text-slate-600 bg-slate-50 px-1.5 py-1 rounded border border-slate-200/70 text-center max-w-full">
                                        <div className="opacity-70">{language === 'TH' ? 'เทียบกับฟิลด์ในใบนี้' : 'vs field in this doc'}</div>
                                        <div className="truncate max-w-[110px]">{val.selfCmpField} · {getTypeLabel(val.selfCmpType).replace(/ \(.*\)$/, '')}</div>
                                      </div>
                                    )}
                                  </div>
                                  )
                                )}
                             </td>
                           );
                        })}
                      </tr>
                    );
                  })}
                  <tr>
                     <td colSpan={1} className="px-6 py-3 sticky left-0 bg-white z-10 shadow-[2px_0_5px_rgba(0,0,0,0.02)] border-r border-slate-100 border-b border-slate-100">
                       <button onClick={() => handleAddField(section.title)} className="flex items-center gap-2 text-blue-600 hover:text-blue-700 font-bold text-xs group">
                          <div className="w-6 h-6 rounded-md bg-blue-50 flex items-center justify-center group-hover:bg-blue-100 transition-colors">
                            <Plus size={14} />
                          </div>
                          Add Field
                       </button>
                     </td>
                     <td colSpan={activeRule.docTypes.length} className="border-b border-slate-100 bg-slate-50/20"></td>
                  </tr>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {deletingField && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="flex items-center justify-center mx-auto mb-4 text-amber-500">
                <AlertCircle size={48} />
              </div>
              <h3 className="text-lg font-black text-slate-800 mb-2">ลบรายการนี้?</h3>
              <p className="text-slate-500 text-sm mb-6">คุณแน่ใจหรือไม่ว่าต้องการลบรายการนี้ ข้อมูลที่ลบจะไม่สามารถกู้คืนได้</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeletingField(null)} 
                  className="flex-1 py-2.5 rounded-[4px] text-slate-600 font-bold bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  ยกเลิก
                </button>
                <button 
                  onClick={confirmDelete}
                  className="flex-1 py-2.5 rounded-[4px] text-white font-bold bg-[#1F5DF9] hover:bg-[#104BE3] transition-colors shadow-sm"
                >
                  ลบข้อมูล
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {isCommonNameOpen && createPortal(
        <div className="fixed inset-0 z-[300] flex items-center justify-center p-4" style={{ fontFamily: 'inherit' }}>
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setIsCommonNameOpen(false)} />
          <div className="relative bg-white w-full max-w-md border border-slate-200 shadow-xl" style={{ borderRadius: '8px' }}>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
              <span className="text-sm font-black text-slate-800">{isTh ? 'เปลี่ยนเป็นชื่อกลาง' : 'Switch to common names'}</span>
              <button type="button" className="text-slate-400 hover:text-slate-600 cursor-pointer" onClick={() => setIsCommonNameOpen(false)}><X size={16} /></button>
            </div>
            <div className="px-5 py-4 text-xs text-slate-600 leading-relaxed flex flex-col gap-2">
              <p>{isTh ? 'ระบบจะเปลี่ยนชื่อฟิลด์ของทุก Doc Type ในชุดนี้ให้ใช้ชื่อกลางเดียวกัน เพื่อให้ใช้กับเอกสารหลายรูปแบบได้ (ใช้ร่วมกับ "จับคู่เอกสารด้วยฟิลด์")' : 'Renames the fields of every Doc Type in this set to one common name so the set works with several document layouts (used together with "Match documents by field").'}</p>
              <p className="text-slate-400">{isTh ? 'การเปลี่ยนยังไม่ถูกบันทึกจนกว่าจะกด "บันทึกกฎเกณฑ์"' : 'Nothing is saved until you press "Save Rule".'}</p>
              <p className="text-amber-600 font-bold">{isTh ? 'หมายเหตุ: ใน demo ปุ่มนี้เป็นตัวอย่างการทำงาน ยังไม่ได้เปลี่ยนข้อมูลจริง' : 'Note: in this demo the button only shows the flow; it does not change data.'}</p>
            </div>
            <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50" style={{ borderRadius: '0 0 8px 8px' }}>
              <button type="button" className="px-4 py-1.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 font-bold text-xs cursor-pointer" style={{ borderRadius: '4px' }} onClick={() => setIsCommonNameOpen(false)}>{isTh ? 'ยกเลิก' : 'Cancel'}</button>
              <button type="button" className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer" style={{ borderRadius: '4px' }} onClick={() => { setIsCommonNameOpen(false); setToastMessage(isTh ? 'เปลี่ยนเป็นชื่อกลางแล้ว (ตัวอย่าง)' : 'Switched to common names (demo)'); }}>{isTh ? 'เปลี่ยนเป็นชื่อกลาง' : 'Switch'}</button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {isAddDocTypeModalOpen && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-slate-50/50">
              <h2 className="text-xl font-black text-slate-800 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
                  <FilePlus size={16} />
                </div>
                {isTh ? 'เพิ่มประเภทเอกสารใหม่' : 'Add New Document Type'}
              </h2>
              <button 
                onClick={() => setIsAddDocTypeModalOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-[4px] text-slate-400 hover:bg-slate-200 hover:text-slate-600 transition-colors"
              >
                <X size={18} />
              </button>
            </div>
            
            <div className="p-5 overflow-y-auto">
              <label className="block text-xs font-black text-slate-700 mb-3 uppercase tracking-wide">
                {isTh ? 'เลือก Document Type' : 'Select Document Type'}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {availableDocTypes.filter(doc => !activeRule.docTypes.includes(doc)).map(doc => (
                  <label 
                    key={doc} 
                    onClick={(e) => { e.preventDefault(); toggleNewDocType(doc); }}
                    className={`flex items-center gap-3 p-3 rounded-lg border-2 cursor-pointer transition-all ${
                      selectedNewDocTypes.includes(doc) 
                        ? 'border-blue-500 bg-blue-50/50' 
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 ${
                      selectedNewDocTypes.includes(doc)
                        ? 'bg-blue-600'
                        : 'border-2 border-slate-300'
                    }`}>
                      {selectedNewDocTypes.includes(doc) && <Check size={14} className="text-white" />}
                    </div>
                    <span className={`text-xs font-bold leading-tight ${
                      selectedNewDocTypes.includes(doc) ? 'text-blue-800' : 'text-slate-600'
                    }`}>
                      {doc}
                    </span>
                  </label>
                ))}
                
                {availableDocTypes.filter(doc => !activeRule.docTypes.includes(doc)).length === 0 && (
                  <div className="col-span-2 text-center py-6 text-slate-500 text-sm font-medium">
                    {isTh ? 'ไม่มี Document Type เหลือให้เลือกแล้ว' : 'No more Document Types available'}
                  </div>
                )}
              </div>
            </div>
            
            <div className="p-5 border-t border-slate-100 bg-slate-50 flex items-center justify-end gap-3 rounded-b-xl">
              <button 
                onClick={() => setIsAddDocTypeModalOpen(false)} 
                className="px-5 py-2.5 rounded-[4px] text-slate-600 font-bold text-sm bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
              >
                {isTh ? 'ยกเลิก' : 'Cancel'}
              </button>
              <button 
                onClick={confirmAddDocType}
                disabled={selectedNewDocTypes.length === 0}
                className="px-5 py-2.5 rounded-[4px] text-white font-bold text-sm bg-blue-600 hover:bg-blue-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
              >
                {isTh ? 'เพิ่มข้อมูล' : 'Add Selected'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
      {deletingDocType !== null && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 text-center">
              <div className="flex items-center justify-center mx-auto mb-4 text-amber-500">
                <AlertCircle size={48} />
              </div>
              <h3 className="text-lg font-black text-slate-800 mb-2">ลบประเภทเอกสาร?</h3>
              <p className="text-slate-500 text-sm mb-6">คุณแน่ใจหรือไม่ว่าต้องการลบเอกสาร <span className="font-bold text-slate-800">"{activeRule.docTypes[deletingDocType]}"</span> ข้อมูลที่เกี่ยวข้องทั้งหมดจะถูกลบและไม่สามารถกู้คืนได้</p>
              <div className="flex gap-3">
                <button 
                  onClick={() => setDeletingDocType(null)} 
                  className="flex-1 py-2.5 rounded-[4px] text-slate-600 font-bold bg-slate-100 hover:bg-slate-200 transition-colors"
                >
                  ยกเลิก
                </button>
                <button 
                  onClick={confirmDeleteDocType}
                  className="flex-1 py-2.5 rounded-[4px] text-white font-bold bg-[#1F5DF9] hover:bg-[#104BE3] transition-colors shadow-sm"
                >
                  ลบข้อมูล
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Slide-over Drawer for Sub-settings */}
      {openDrawerInfo && createPortal(
        <>
          {/* Backdrop Overlay */}
          <div 
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-sm z-[9990] transition-opacity duration-300"
            onClick={() => setOpenDrawerInfo(null)}
          />
          
          {/* Slide-over Panel */}
          <div 
            className="fixed top-0 right-0 h-full w-[600px] max-w-full bg-white shadow-2xl z-[9995] border-l border-slate-200 flex flex-col transition-all duration-300 ease-in-out font-sans"
            style={{ 
              color: '#010136', 
              boxShadow: '-10px 0 30px -10px rgba(1, 1, 54, 0.15)'
            }}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
              <div className="flex flex-col gap-0.5">
                <span className="text-[10px] font-black text-[#1f5df9] uppercase tracking-widest">
                  {language === 'TH' ? 'ตั้งค่าการเปรียบเทียบย่อย' : 'Comparison Config'}
                </span>
                <h3 className="text-sm font-black text-[#010136] tracking-tight">
                  {openDrawerInfo.fieldName} <span className="text-slate-400 font-medium">({openDrawerInfo.docType})</span>
                </h3>
              </div>
              <button 
                onClick={() => setOpenDrawerInfo(null)}
                className="w-8 h-8 rounded-[4px] flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Scrollable Settings Panel */}
            <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5 font-sans [&_select:has(option[hidden]:checked)]:!text-slate-400 [&_select:has(option[hidden]:checked)]:!font-normal">
              {(() => {
                const drawerVal = editFormData?.values[openDrawerInfo.colIdx];
                if (drawerVal?.combineFromPrevFlow) {
                  return (
                    <div className="flex flex-col select-none border-b border-slate-100 pb-3">
                      <span className="text-lg font-black text-[#010136]">
                        {language === 'TH' ? 'รวมข้อมูลทุกเอกสารจากโฟล์ก่อนหน้าสำหรับฟิลด์ข้อมูลนี้' : 'Combine all docs from previous flow for this field'}
                      </span>
                    </div>
                  );
                }
                const type = drawerVal?.type;
                if (!type || type === 'NONE') return null;
                const typeLabel = getTypeLabel(type);
                return (
                  <div className="flex flex-col select-none border-b border-slate-100 pb-3">
                    <span className="text-lg font-black text-[#010136]">
                      {typeLabel}
                    </span>
                  </div>
                );
              })()}

              {(() => {
                const drawerVal = editFormData?.values[openDrawerInfo.colIdx];
                const type = drawerVal?.type;
                const allRuleFields = activeRule?.parts?.flatMap((p: any) => p.rows.map((r: any) => r.detail)) || [];

                if (drawerVal?.combineFromPrevFlow) {
                  const selectedDocTypes: string[] = drawerVal?.combineDocTypes || [];
                  const availableDocTypes: string[] = (activeRule?.docTypes || []).filter((dt: string) => dt !== t.docTypeRemark && dt !== openDrawerInfo.docType);
                  return (
                    <div className="flex flex-col gap-4">
                      <div className="bg-slate-50 p-4 border border-slate-200" style={{ borderRadius: '8px' }}>
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-wide block mb-1">
                          {language === 'TH' ? 'เลือกเอกสารที่จะรวมเป็นคอลัมน์เดียว' : 'Choose documents to merge into one column'}
                        </span>
                        <p className="text-xs text-slate-500 leading-relaxed mb-3">
                          {language === 'TH'
                            ? 'ตัวเลือกด้านล่างคือเอกสารทั้งหมดที่มีอยู่ใน Compare Rule นี้ เอกสารที่คุณเลือกจะถูกรวมเป็นคอลัมน์เดียว และแสดงข้อมูลที่รวบรวมมาจากโฟลว์ก่อนหน้าให้อัตโนมัติ โดยไม่ต้องให้ผู้ใช้อัปโหลดหรือเทียบเอกสารเหล่านั้นทีละไฟล์อีก'
                            : 'The choices below are all the document types in this Compare Rule. Whichever ones you pick get merged into a single column that automatically shows data combined from the previous flow — no need to upload or compare those documents one by one anymore.'}
                        </p>
                        <div className="relative" id={`combine-doctypes-wrapper-${openDrawerInfo.colIdx}`}>
                          <div
                            className="w-full bg-white border border-blue-400 focus:border-blue-500 rounded p-1.5 flex flex-wrap items-center gap-1 min-h-[34px] pr-6 cursor-pointer"
                            style={{ borderRadius: '4px' }}
                            onClick={() => {
                              const el = document.getElementById(`combine-doctypes-dropdown-${openDrawerInfo.colIdx}`);
                              if (el) el.classList.toggle('hidden');
                            }}
                          >
                            {selectedDocTypes.length === 0 && (
                              <span className="text-[10px] text-slate-400 font-bold px-1">
                                {language === 'TH' ? 'เลือกประเภทเอกสาร...' : 'Select document types...'}
                              </span>
                            )}
                            {selectedDocTypes.map((dt: string) => (
                              <span key={dt} className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 text-[10px] font-bold px-1.5 py-0.5 rounded border border-blue-200">
                                {dt}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const newValues = [...editFormData.values];
                                    newValues[openDrawerInfo.colIdx] = {
                                      ...newValues[openDrawerInfo.colIdx],
                                      combineDocTypes: selectedDocTypes.filter((d: string) => d !== dt)
                                    };
                                    setEditFormData({...editFormData, values: newValues});
                                  }}
                                  className="text-blue-400 hover:text-red-500 font-bold ml-0.5 select-none cursor-pointer"
                                >
                                  ×
                                </button>
                              </span>
                            ))}
                            <div className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                              <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="lucide lucide-chevron-down"><path d="m6 9 6 6 6-6"/></svg>
                            </div>
                          </div>
                          <div id={`combine-doctypes-dropdown-${openDrawerInfo.colIdx}`} className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg z-[200] hidden p-1 text-left flex flex-col gap-0.5 max-h-[180px] overflow-y-auto">
                            {availableDocTypes.length === 0 && (
                              <span className="text-[10px] text-slate-400 font-bold px-2 py-1.5">
                                {language === 'TH' ? 'ไม่มีประเภทเอกสารอื่นใน Compare Rule นี้' : 'No other document types in this Compare Rule'}
                              </span>
                            )}
                            {availableDocTypes.map((dt: string) => {
                              const isSelected = selectedDocTypes.includes(dt);
                              return (
                                <div
                                  key={dt}
                                  onClick={() => {
                                    const nextDocTypes = isSelected
                                      ? selectedDocTypes.filter((d: string) => d !== dt)
                                      : [...selectedDocTypes, dt];
                                    const newValues = [...editFormData.values];
                                    newValues[openDrawerInfo.colIdx] = {
                                      ...newValues[openDrawerInfo.colIdx],
                                      combineDocTypes: nextDocTypes
                                    };
                                    setEditFormData({...editFormData, values: newValues});
                                  }}
                                  className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded text-[10px] font-bold cursor-pointer select-none transition-colors ${
                                    isSelected ? 'bg-blue-50 text-blue-700' : 'text-slate-600 hover:bg-slate-50'
                                  }`}
                                >
                                  <span>{dt}</span>
                                  {isSelected && <Check size={13} className="text-blue-600 shrink-0" />}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                      <div className="p-4 bg-blue-50 border border-blue-100 text-xs text-blue-700 font-bold flex items-center gap-2" style={{ borderRadius: '8px' }}>
                        <span className="inline-block w-2 h-2 rounded-full bg-blue-500 shrink-0"></span>
                        <span>{language === 'TH' ? 'การตั้งค่านี้มีผลกับทุกฟิลด์ที่ใช้เอกสารนี้ในตาราง ไม่ใช่แค่ฟิลด์นี้ฟิลด์เดียว' : 'This setting applies to every field in the table that uses this document, not just this one.'}</span>
                      </div>
                    </div>
                  );
                }

                if (!type || type === 'NONE') {
                  return (
                    <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="mb-2 opacity-50"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.1a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
                      <span className="text-xs font-bold">{language === 'TH' ? 'ไม่มีวิธีเปรียบเทียบที่ตั้งค่าได้' : 'No configurable comparison method selected.'}</span>
                    </div>
                  );
                }

                switch (type) {
                  case 'EXACT': {
                    const setExactOpt = (patch: Record<string, any>) => {
                      const newValues = [...editFormData.values];
                      newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], ...patch };
                      setEditFormData({...editFormData, values: newValues});
                    };
                    return (
                      <div className="flex flex-col gap-5">
                        <div className="p-4 bg-sky-50 border border-sky-200 flex gap-3" style={{ borderRadius: '8px' }}>
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border-2 border-blue-500 text-blue-500 text-[11px] font-black shrink-0 mt-0.5">i</span>
                          <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-[#010136]">{language === 'TH' ? 'ต้องตรงกันทุกตัวอักษร' : 'Must match exactly'}</span>
                            <span className="text-xs text-slate-600 leading-relaxed">
                              {language === 'TH' ? 'ข้อมูลสองฝั่งต้องเหมือนกันทุกตัวอักษร ระบบจะตัดช่องว่างหน้า-หลังข้อความออกให้ก่อนเทียบ' : 'Both sides must be identical, character for character. Spaces at the start and end are removed before comparing.'}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="flex items-center gap-2.5 cursor-pointer text-[#010136] font-bold select-none text-sm">
                            <input type="checkbox" checked={drawerVal.caseSensitive === true}
                              onChange={(e) => setExactOpt({ caseSensitive: e.target.checked })}
                              className="w-4 h-4 text-blue-600 rounded border-slate-300 accent-blue-600 focus:outline-none" />
                            <span>{language === 'TH' ? 'แยกตัวพิมพ์เล็ก-ใหญ่' : 'Treat upper and lower case as different'}</span>
                          </label>
                          <p className="text-xs text-slate-500 pl-6">
                            {language === 'TH' ? 'เปิดแล้ว "ABC" กับ "abc" จะถือว่าไม่ตรงกัน' : 'When on, "ABC" and "abc" count as a mismatch'}
                          </p>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label className="flex items-center gap-2.5 cursor-pointer text-[#010136] font-bold select-none text-sm">
                            <input type="checkbox" checked={drawerVal.ignorePunctuation === true}
                              onChange={(e) => setExactOpt({ ignorePunctuation: e.target.checked })}
                              className="w-4 h-4 text-blue-600 rounded border-slate-300 accent-blue-600 focus:outline-none" />
                            <span>{language === 'TH' ? 'ข้ามเครื่องหมายและช่องว่าง' : 'Skip punctuation and spaces'}</span>
                          </label>
                          <p className="text-xs text-slate-500 pl-6">
                            {language === 'TH' ? 'เปิดแล้ว "6116.93" กับ "611693" จะถือว่าตรงกัน เหมาะกับรหัสที่เขียนไม่เหมือนกัน เช่น รหัส HS' : 'When on, "6116.93" and "611693" count as a match. Useful for codes written in different styles, such as HS codes'}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  case 'BILINGUAL': {
                    const bilThreshold = drawerVal.threshold !== undefined ? drawerVal.threshold : 80;
                    const setBilThreshold = (n: number) => {
                      const newValues = [...editFormData.values];
                      newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], threshold: n };
                      setEditFormData({...editFormData, values: newValues});
                    };
                    return (
                      <div className="flex flex-col gap-5">
                        <div className="p-4 bg-sky-50 border border-sky-200 flex gap-3" style={{ borderRadius: '8px' }}>
                          <span className="inline-flex items-center justify-center w-5 h-5 rounded-full border-2 border-blue-500 text-blue-500 text-[11px] font-black shrink-0 mt-0.5">i</span>
                          <div className="flex flex-col gap-1">
                            <span className="text-sm font-bold text-[#010136]">{language === 'TH' ? 'ให้ AI เทียบข้ามภาษา' : 'Let AI compare across languages'}</span>
                            <span className="text-xs text-slate-600 leading-relaxed">
                              {language === 'TH'
                                ? 'ใช้เมื่อข้อมูลเขียนต่างกันแต่หมายถึงสิ่งเดียวกัน เช่น ภาษาต่างกัน คำย่อ หรือตัวพิมพ์ใหญ่เล็ก'
                                : 'AI compares Thai and English text that means the same thing. If AI is confident enough to reach the level you set, it counts as a match. If not, it waits for a person to review.'}
                            </span>
                            <div className="mt-1 flex flex-col gap-0.5 text-xs text-slate-600 leading-relaxed">
                              <span className="font-bold text-[#010136]">{language === 'TH' ? 'ตัวอย่างที่ถือว่าตรงกัน' : 'Examples that count as a match'}</span>
                              <span>ถนนสุขุมวิท กรุงเทพฯ = Sukhumvit Road, Bangkok</span>
                              <span>Dist. 7, Viet Nam = DISTRICT 7, VIETNAM</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between w-full">
                            <span className="text-sm text-[#010136] font-bold">{language === 'TH' ? 'ความมั่นใจขั้นต่ำของ AI (%)' : 'Minimum AI confidence (%)'}</span>
                            <input
                              type="number"
                              min="10"
                              max="100"
                              className="w-20 bg-white border border-slate-300 px-2 py-1 text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                              style={{ borderRadius: '4px' }}
                              value={bilThreshold}
                              onChange={(e) => {
                                let valNum = parseInt(e.target.value);
                                if (isNaN(valNum)) valNum = 80;
                                setBilThreshold(Math.min(100, Math.max(10, valNum)));
                              }}
                            />
                          </div>
                          <input
                            type="range"
                            min="30"
                            max="100"
                            step="5"
                            className="w-full accent-blue-600 h-1.5 bg-slate-200 rounded-lg cursor-pointer my-2"
                            value={bilThreshold}
                            onChange={(e) => setBilThreshold(parseInt(e.target.value) || 80)}
                          />
                          <div className="flex gap-2">
                            {[50, 70, 80, 90, 100].map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setBilThreshold(preset)}
                                className={`px-3 py-1 text-sm font-bold border transition-all cursor-pointer ${
                                  bilThreshold === preset
                                    ? 'bg-blue-600 border-blue-600 text-white'
                                    : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400'
                                }`}
                                style={{ borderRadius: '4px' }}
                              >
                                {preset}%
                              </button>
                            ))}
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {language === 'TH'
                              ? 'ตั้งสูง = เข้มงวดขึ้น มีรายการรอคนตรวจมากขึ้น ตั้งต่ำ = ผ่านง่ายขึ้น แต่อาจพลาดได้'
                              : 'Higher = stricter, more items wait for review. Lower = passes more easily, but may miss errors.'}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  case 'NUMBER_WORD': {
                    const setNum = (patch: Record<string, any>) => {
                      const newValues = [...editFormData.values];
                      newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], ...patch };
                      setEditFormData({...editFormData, values: newValues});
                    };
                    return (
                      <div className="flex flex-col gap-5">
                        <DrawerInfo title={language === 'TH' ? 'เทียบเป็นตัวเลข' : 'Compare as numbers'}>
                          {language === 'TH'
                            ? 'แปลงค่าสองฝั่งเป็นตัวเลขก่อนเทียบ อ่านเลขที่มีจุลภาคได้ (เช่น 12,500) ถ้าแปลงเป็นตัวเลขไม่ได้ ระบบจะส่งให้คนตรวจ'
                            : 'Turns both values into numbers before comparing. Numbers with commas (e.g. 12,500) are fine. If a value cannot be read as a number, it is sent for a person to review.'}
                        </DrawerInfo>
                        <div className="flex flex-col gap-1.5">
                          <label className="text-sm font-bold text-[#010136]">{language === 'TH' ? 'ยอมให้ต่างกันได้ไม่เกิน' : 'Allowed difference'}</label>
                          <input
                            type="number"
                            min="0"
                            className="w-full bg-white border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            style={{ borderRadius: '4px' }}
                            placeholder="0"
                            value={drawerVal.tolerance !== undefined ? drawerVal.tolerance : 0}
                            onChange={(e) => setNum({ tolerance: parseFloat(e.target.value) || 0 })}
                          />
                          <p className="text-xs text-slate-500">{language === 'TH' ? 'ใส่ 0 = ตัวเลขสองฝั่งต้องเท่ากันพอดี เช่น ถ้าใส่ 1 ค่า 100 กับ 101 จะนับว่าตรงกัน' : 'Enter 0 for an exact match. For example, with 1, 100 and 101 count as a match.'}</p>
                        </div>
                        <div className="flex flex-col gap-3">
                          <label className="flex items-center gap-2.5 cursor-pointer text-[#010136] font-bold select-none text-sm">
                            <input type="checkbox" checked={drawerVal.thaiDigits !== false}
                              onChange={(e) => setNum({ thaiDigits: e.target.checked })}
                              className="w-4 h-4 text-blue-600 rounded border-slate-300 accent-blue-600" />
                            <span>{language === 'TH' ? 'อ่านเลขไทยได้ (๑, ๒, ๓...)' : 'Read Thai digits (๑, ๒, ๓...)'}</span>
                          </label>
                          <label className="flex items-center gap-2.5 cursor-pointer text-[#010136] font-bold select-none text-sm">
                            <input type="checkbox" checked={drawerVal.currencySupport !== false}
                              onChange={(e) => setNum({ currencySupport: e.target.checked })}
                              className="w-4 h-4 text-blue-600 rounded border-slate-300 accent-blue-600" />
                            <span>{language === 'TH' ? 'ไม่นำสกุลเงินและสัญลักษณ์มาเทียบ (USD, THB, ฿, $)' : 'Ignore currency names and symbols (USD, THB, ฿, $)'}</span>
                          </label>
                        </div>
                      </div>
                    );
                  }

                  case 'EXISTENCE':
                    return (
                      <div className="flex flex-col gap-5">
                        <DrawerInfo title={language === 'TH' ? 'ตรวจว่ามีค่าหรือไม่' : 'Check that a value exists'}>
                          {language === 'TH'
                            ? 'ไม่เทียบเนื้อหา ดูแค่ว่าช่องนี้มีข้อมูลหรือเปล่า'
                            : 'Does not compare content. Only checks whether this field has any data.'}
                        </DrawerInfo>
                        <div className="bg-slate-50 border border-slate-200 p-4 flex flex-col gap-2.5" style={{ borderRadius: '8px' }}>
                          <div className="text-sm text-[#010136] flex items-center gap-2">
                            <b>{language === 'TH' ? 'มีค่า' : 'Has a value'}</b>
                            <span className="text-slate-500">{language === 'TH' ? '(ไม่ว่าง)' : '(not empty)'} →</span>
                            <span className="text-[10px] font-black tracking-wide text-emerald-700 bg-emerald-50 border border-emerald-300 px-1.5 py-0.5" style={{ borderRadius: '3px' }}>{language === 'TH' ? 'ตรงกัน' : 'MATCH'}</span>
                          </div>
                          <div className="text-sm text-[#010136] flex items-center gap-2">
                            <b>{language === 'TH' ? 'ไม่มีค่า' : 'No value'}</b>
                            <span className="text-slate-500">{language === 'TH' ? '(ว่างเปล่า)' : '(empty)'} →</span>
                            <span className="text-[10px] font-black tracking-wide text-rose-700 bg-rose-50 border border-rose-300 px-1.5 py-0.5" style={{ borderRadius: '3px' }}>{language === 'TH' ? 'ไม่ตรงกัน' : 'MISMATCH'}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">{language === 'TH' ? 'ไม่มีการตั้งค่าเพิ่มเติม — กด "บันทึก" เพื่อยืนยัน' : 'No extra settings — press "Save" to confirm.'}</p>
                        </div>
                      </div>
                    );

                  case 'MASTER_LOOKUP':
                    const lookupSource = drawerVal.lookupSource === 'DOC_TYPE' ? 'DOC_TYPE' : 'MASTER_DATA';
                    const lookupDocTypeOptions = activeRule.docTypes.filter((d: string) => d !== t.docTypeRemark && d.trim() !== '');

                    return (
                      <div className="flex flex-col gap-5">
                        <DrawerInfo title={language === 'TH' ? 'เทียบกับข้อมูลหลักของบริษัท' : 'Check against your master data'}>
                          {language === 'TH'
                            ? 'ระบบเอาค่าในช่องนี้ไปค้นหาในข้อมูลหลัก ถ้าเจอ 1 รายการ ถือว่าตรงกันและเติมชื่อเต็มให้ ถ้าเจอหลายรายการหรือไม่เจอเลย ระบบจะส่งให้คนตรวจ'
                            : 'The value in this field is looked up in your master data. One hit counts as a match and the full name is filled in. Several hits, or none, are sent for a person to review.'}
                        </DrawerInfo>
                        <div className="flex flex-col gap-2">
                          <span className="text-sm font-bold text-[#010136]">
                            {language === 'TH' ? 'ค้นหาจากที่ไหน' : 'Look it up in'}
                          </span>
                          <div className="flex flex-col gap-2 bg-slate-50 p-3 border border-slate-200" style={{ borderRadius: '8px' }}>
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 select-none">
                              <input
                                type="radio"
                                name={`masterLookupSource-${openDrawerInfo.rowId}-${openDrawerInfo.colIdx}`}
                                checked={lookupSource === 'MASTER_DATA'}
                                onChange={() => {
                                  const newValues = [...editFormData.values];
                                  newValues[openDrawerInfo.colIdx] = {
                                    ...newValues[openDrawerInfo.colIdx],
                                    lookupSource: 'MASTER_DATA'
                                  };
                                  setEditFormData({...editFormData, values: newValues});
                                }}
                                className="w-3.5 h-3.5 text-blue-600 border-slate-300 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                              />
                              <span>{language === 'TH' ? 'ข้อมูลหลัก (Master Data)' : 'Master data'}</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 select-none">
                              <input
                                type="radio"
                                name={`masterLookupSource-${openDrawerInfo.rowId}-${openDrawerInfo.colIdx}`}
                                checked={lookupSource === 'DOC_TYPE'}
                                onChange={() => {
                                  const newValues = [...editFormData.values];
                                  newValues[openDrawerInfo.colIdx] = {
                                    ...newValues[openDrawerInfo.colIdx],
                                    lookupSource: 'DOC_TYPE'
                                  };
                                  setEditFormData({...editFormData, values: newValues});
                                }}
                                className="w-3.5 h-3.5 text-blue-600 border-slate-300 focus:ring-blue-500 accent-blue-600 cursor-pointer"
                              />
                              <span>{language === 'TH' ? 'ใช้เอกสารอีกใบในชุดนี้เป็นข้อมูลอ้างอิง' : 'Use another document in this set as the reference'}</span>
                            </label>
                          </div>
                        </div>

                        {lookupSource === 'MASTER_DATA' ? (
                          <div className="flex flex-col gap-1.5">
                            <label className="text-sm font-bold text-[#010136]">
                              {language === 'TH' ? 'ชุดข้อมูลหลัก (Master Data Set)' : 'Master data set'}
                            </label>
                            <select
                              className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-sm text-slate-700 outline-none focus:ring-1 focus:ring-blue-500"
                              style={{ borderRadius: '4px' }}
                              value={drawerVal.masterDb || ''}
                              onChange={(e) => {
                                const newValues = [...editFormData.values];
                                newValues[openDrawerInfo.colIdx] = {
                                  ...newValues[openDrawerInfo.colIdx],
                                  masterDb: e.target.value
                                };
                                setEditFormData({...editFormData, values: newValues});
                              }}
                            >
                              <option value="" disabled hidden>{language === 'TH' ? 'เลือกชุดข้อมูล' : 'Choose a data set'}</option>
                              <option value="Customers">{language === 'TH' ? 'ข้อมูลลูกค้า (customers)' : 'Customers (customers)'}</option>
                              <option value="Products">{language === 'TH' ? 'ข้อมูลสินค้า (products)' : 'Products (products)'}</option>
                              <option value="Suppliers">{language === 'TH' ? 'ข้อมูลผู้ขาย (suppliers)' : 'Suppliers (suppliers)'}</option>
                              <option value="Currencies">{language === 'TH' ? 'ข้อมูลสกุลเงิน (currencies)' : 'Currencies (currencies)'}</option>
                            </select>
                          </div>
                        ) : (
                          <>
                            <div className="flex flex-col gap-1.5">
                              <label className="text-sm font-bold text-[#010136]">
                                {language === 'TH' ? 'เอกสารที่ใช้เป็นข้อมูลอ้างอิง' : 'Reference document'}
                              </label>
                              <p className="text-xs text-slate-500">
                                {language === 'TH'
                                  ? 'แสดงเฉพาะเอกสารที่อยู่ในกฎเปรียบเทียบนี้'
                                  : 'Only documents in this compare rule are shown.'}
                              </p>
                              <select
                                className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-sm text-slate-700 outline-none focus:ring-1 focus:ring-blue-500"
                                style={{ borderRadius: '4px' }}
                                value={drawerVal.lookupDocType || ''}
                                onChange={(e) => {
                                  const newValues = [...editFormData.values];
                                  newValues[openDrawerInfo.colIdx] = {
                                    ...newValues[openDrawerInfo.colIdx],
                                    lookupDocType: e.target.value,
                                    lookupMatchColumns: ''
                                  };
                                  setEditFormData({...editFormData, values: newValues});
                                }}
                              >
                                <option value="" disabled hidden>{language === 'TH' ? 'เลือกเอกสาร' : 'Choose a document'}</option>
                                {lookupDocTypeOptions.map((d: string) => (
                                  <option key={d} value={d}>{d}</option>
                                ))}
                              </select>
                            </div>

                            {!!drawerVal.lookupDocType && (
                              <div className="flex flex-col gap-1.5 animate-in fade-in duration-200">
                                <label className="text-sm font-bold text-[#010136]">
                                  {language === 'TH' ? `ค้นหาในคอลัมน์ไหนของ ${drawerVal.lookupDocType}` : `Column to search in ${drawerVal.lookupDocType}`}
                                </label>
                                <p className="text-xs text-slate-500">
                                  {language === 'TH'
                                    ? `ระบบเอาค่าของช่องนี้ไปหาใน ${drawerVal.lookupDocType} ที่อยู่ในชุดเอกสารเดียวกัน`
                                    : `The value of this field is searched for in the ${drawerVal.lookupDocType} of the same document set.`}
                                </p>
                                <input
                                  type="text"
                                  className="w-full bg-white border border-slate-300 rounded px-3 py-2 text-sm text-slate-700 outline-none focus:ring-1 focus:ring-blue-500"
                                  style={{ borderRadius: '4px' }}
                                  placeholder={language === 'TH' ? 'พิมพ์ชื่อคอลัมน์ ถ้ามีหลายคอลัมน์ให้คั่นด้วยจุลภาค เช่น HS Code, Description' : 'Type column names, separated by commas if several, e.g. HS Code, Description'}
                                  value={drawerVal.lookupMatchColumns || ''}
                                  onChange={(e) => {
                                    const newValues = [...editFormData.values];
                                    newValues[openDrawerInfo.colIdx] = {
                                      ...newValues[openDrawerInfo.colIdx],
                                      lookupMatchColumns: e.target.value
                                    };
                                    setEditFormData({...editFormData, values: newValues});
                                  }}
                                />
                              </div>
                            )}
                          </>
                        )}

                      </div>
                    );

                  case 'VALUE_GROUPS': {
                    const vgDocOptions = activeRule.docTypes.filter((d: string) => d !== t.docTypeRemark && d.trim() !== '' && d !== openDrawerInfo.docType && d !== (editFormData.values.findIndex((v: any, i: number) => v?.isMain && i !== openDrawerInfo.colIdx) === -1 ? '' : activeRule.docTypes[editFormData.values.findIndex((v: any, i: number) => v?.isMain && i !== openDrawerInfo.colIdx)]));
                    const vgRefDoc: string = drawerVal.vgRefDoc || '';
                    const vgCases: { id: string; when: string[]; accept: string[] }[] = drawerVal.vgCases || [];
                    const vgMatchMode: 'EXACT' | 'CONTAINS' = drawerVal.vgMatchMode === 'CONTAINS' ? 'CONTAINS' : 'EXACT';
                    // the row's main document: the default place to read the condition from (like UAT's "ค่าเริ่มต้น")
                    const vgMainIdx = editFormData.values.findIndex((v: any, i: number) => v?.isMain && i !== openDrawerInfo.colIdx);
                    const vgMainDoc: string = vgMainIdx === -1 ? '' : (activeRule.docTypes[vgMainIdx] || '');
                    const vgMainField: string = vgMainIdx === -1 ? '' : (editFormData.values[vgMainIdx]?.schemaField || '');
                    const vgUseDefault = !!vgMainDoc && drawerVal.vgRefDefault === true;
                    const vgRefFieldLabels = vgRefDoc ? getLabelsForDocTypeAndSchema(vgRefDoc, '') : [];
                    const vgRefFieldOptions: string[] = Array.from(new Set([
                      ...(vgRefFieldLabels.length > 0 ? vgRefFieldLabels : []),
                      ...allRuleFields,
                      ...(drawerVal.vgRefField ? [drawerVal.vgRefField] : [])
                    ]));
                    // autocomplete: values already used in the value-group cases of this rule (including unsaved edits)
                    const vgAllCases: any[] = [
                      ...activeRule.parts.flatMap((part: any) => part.rows.flatMap((row: any) => row.values.flatMap((v: any) => (v?.type === 'VALUE_GROUPS' ? (v.vgCases || []) : [])))),
                      ...vgCases
                    ];
                    const vgWhenSuggestions: string[] = Array.from(new Set(vgAllCases.flatMap((c: any) => c.when || [])));
                    const vgAcceptSuggestions: string[] = Array.from(new Set(vgAllCases.flatMap((c: any) => c.accept || [])));
                    const setVg = (patch: any) => {
                      const newValues = [...editFormData.values];
                      newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], ...patch };
                      setEditFormData({ ...editFormData, values: newValues });
                    };
                    const setCase = (caseId: string, patch: any) => setVg({ vgCases: vgCases.map(c => (c.id === caseId ? { ...c, ...patch } : c)) });
                    const refLabel = `${drawerVal.vgRefField || (language === 'TH' ? 'ฟิลด์' : 'field')} ${language === 'TH' ? 'ใน' : 'in'} ${vgRefDoc || (language === 'TH' ? 'เอกสาร' : 'document')}`;
                    const thisLabel = `${openDrawerInfo.fieldName} ${language === 'TH' ? 'ใน' : 'in'} ${openDrawerInfo.docType}`;
                    const sectionTitle = 'text-[10px] font-black text-slate-500 uppercase tracking-widest select-none';
                    const selectClass = 'w-full h-9 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer';
                                        return (
                      <div className="flex flex-col gap-4">
                        <div className="bg-slate-50 border border-slate-200/80 p-4 flex flex-col gap-1.5" style={{ borderRadius: '12px' }}>
                          <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 select-none">
                            <Lightbulb size={13} className="text-amber-500 shrink-0" />{language === 'TH' ? 'ใช้เมื่อไหร่' : 'When to use'}
                          </span>
                          <p className="text-xs text-slate-500 leading-relaxed font-medium">
                            {language === 'TH'
                              ? <>ใช้เมื่อ <strong>ค่าที่ถูกต้อง</strong> ของฟิลด์นี้ขึ้นอยู่กับค่าในอีกเอกสาร เช่น ถ้า B/L ระบุ <strong>COLLECT</strong> ให้ Incoterm ใน Invoice ต้องเป็น <strong>EXW, FCA</strong> หรือ <strong>FOB</strong> อย่างใดอย่างหนึ่ง แต่ถ้าระบุ <strong>PREPAID</strong> ให้เป็นกลุ่มอื่น</>
                              : <>Use this when the <strong>correct value</strong> of this field depends on a value in another document — e.g. if the B/L says <strong>COLLECT</strong>, the Invoice's Incoterm must be one of <strong>EXW, FCA, FOB</strong>; if it says <strong>PREPAID</strong>, a different group applies.</>}
                          </p>
                        </div>

                        {/* 1. where to look */}
                        <div className="bg-[#F0FDF4]/80 border border-[#DCFCE7] p-4 flex flex-col gap-3" style={{ borderRadius: '8px' }}>
                          <span className="text-[10px] font-black text-[#166534] uppercase tracking-wider select-none">
                            {language === 'TH' ? '1. ดูค่าจากเอกสารไหน' : '1. Which document to read the value from'}
                          </span>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1">
                              <label className={sectionTitle}>{language === 'TH' ? 'เอกสาร' : 'Document'}</label>
                              <select
                                className={`${selectClass} ${vgUseDefault || !vgRefDoc ? '!text-slate-400 !font-normal' : ''}`}
                                style={{ borderRadius: '4px' }}
                                value={vgUseDefault ? '' : vgRefDoc}
                                onChange={(e) => e.target.value === ''
                                  ? setVg({ vgRefDefault: true, vgRefDoc: vgMainDoc, vgRefField: vgMainField })
                                  : setVg({ vgRefDefault: false, vgRefDoc: e.target.value, vgRefField: '' })}
                              >
                                <option value="" disabled hidden>{vgMainDoc
                                  ? (language === 'TH' ? 'เอกสารหลักของแถวนี้' : 'Main document of this row')
                                  : (language === 'TH' ? 'เลือกเอกสาร' : 'Select document')}</option>
                                {vgDocOptions.map((d: string) => <option key={d} value={d}>{d}</option>)}
                              </select>
                            </div>
                            <div className="flex flex-col gap-1">
                              <label className={sectionTitle}>{language === 'TH' ? 'ฟิลด์' : 'Field'}</label>
                              <select
                                className={`${selectClass} ${(!vgRefDoc || vgUseDefault) ? '!bg-slate-50 !text-slate-400 !font-normal !cursor-not-allowed' : ''}`}
                                style={{ borderRadius: '4px' }}
                                disabled={!vgRefDoc || vgUseDefault}
                                value={vgUseDefault ? '' : (drawerVal.vgRefField || '')}
                                onChange={(e) => setVg({ vgRefField: e.target.value })}
                              >
                                <option value="" disabled={!vgUseDefault} hidden={!vgUseDefault}>{vgUseDefault
                                  ? (language === 'TH' ? 'ฟิลด์ของแถวนี้' : 'Field of this row')
                                  : (language === 'TH' ? 'เลือกฟิลด์' : 'Select field')}</option>
                                {vgRefFieldOptions.map((f: string) => <option key={f} value={f}>{f}</option>)}
                              </select>
                            </div>
                          </div>
                        </div>

                        {/* 2. the groups */}
                        <div className="flex flex-col gap-3">
                          <span className="text-[10px] font-black text-[#1E40AF] uppercase tracking-wider select-none">
                            {language === 'TH' ? '2. ตั้งกรณี (ไล่จากบนลงล่าง ใช้กรณีแรกที่ตรง)' : '2. Cases (checked top to bottom, the first match is used)'}
                          </span>
                          {vgCases.map((c, idx) => (
                            <div key={c.id} className="bg-[#EFF6FF]/90 border border-[#DBEAFE] p-4 flex flex-col gap-3" style={{ borderRadius: '8px' }}>
                              <div className="flex items-center justify-between">
                                <span className="text-xs font-black text-[#1E40AF]">{language === 'TH' ? `กรณีที่ ${idx + 1}` : `Case ${idx + 1}`}</span>
                                {vgCases.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => setVg({ vgCases: vgCases.filter(x => x.id !== c.id) })}
                                    className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer"
                                    title={language === 'TH' ? 'ลบกรณีนี้' : 'Remove this case'}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                )}
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <span className="text-[11px] font-bold text-slate-600">
                                  {language === 'TH' ? <>ถ้า <span className="text-[#166534] font-black">{refLabel}</span> เป็นค่าใดค่าหนึ่งต่อไปนี้ (ใส่ได้หลายค่า)</> : <>If <span className="text-[#166534] font-black">{refLabel}</span> is (one or more values)</>}
                                </span>
                                <ChipListInput
                                  values={c.when}
                                  suggestions={vgWhenSuggestions}
                                  noMatchText={language === 'TH' ? 'เพิ่ม' : 'Add'}
                                  placeholder={language === 'TH' ? 'พิมพ์ค่า เช่น COLLECT แล้วกด Enter' : 'Type a value, e.g. COLLECT, then press Enter'}
                                  onChange={(next) => setCase(c.id, { when: next })}
                                />
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <span className="text-[11px] font-bold text-slate-600">
                                  {language === 'TH' ? <>ให้ <span className="text-[#1E40AF] font-black">{thisLabel}</span> ต้องเป็นค่าใดค่าหนึ่งต่อไปนี้ (ใส่ได้หลายค่า)</> : <>Then <span className="text-[#1E40AF] font-black">{thisLabel}</span> must be (one or more values)</>}
                                </span>
                                <ChipListInput
                                  values={c.accept}
                                  suggestions={vgAcceptSuggestions}
                                  noMatchText={language === 'TH' ? 'เพิ่ม' : 'Add'}
                                  placeholder={language === 'TH' ? 'พิมพ์ค่า เช่น EXW แล้วกด Enter' : 'Type a value, e.g. EXW, then press Enter'}
                                  onChange={(next) => setCase(c.id, { accept: next })}
                                />
                              </div>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => setVg({ vgCases: [...vgCases, { id: `vg_${Date.now()}`, when: [], accept: [] }] })}
                            className="w-full flex items-center justify-center gap-1.5 py-2 border border-dashed border-slate-300 hover:border-blue-400 text-slate-700 hover:text-blue-600 font-bold text-sm cursor-pointer transition-colors"
                            style={{ borderRadius: '4px' }}
                          >
                            <Plus size={14} />
                            {language === 'TH' ? 'เพิ่มกรณี' : 'Add a case'}
                          </button>
                        </div>

                        {/* 3. contains toggle (matches UAT) */}
                        <div className="flex items-start gap-3">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={vgMatchMode === 'CONTAINS'}
                            onClick={() => setVg({ vgMatchMode: vgMatchMode === 'CONTAINS' ? 'EXACT' : 'CONTAINS' })}
                            className={`mt-0.5 w-9 h-5 rounded-full relative shrink-0 transition-colors cursor-pointer ${vgMatchMode === 'CONTAINS' ? 'bg-[#1f5df9]' : 'bg-slate-300'}`}
                          >
                            <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${vgMatchMode === 'CONTAINS' ? 'left-[18px]' : 'left-0.5'}`} />
                          </button>
                          <div className="flex flex-col gap-0.5">
                            <span className="text-sm font-bold text-[#010136]">{language === 'TH' ? 'จับคู่แบบมีคำนี้อยู่ในข้อความ' : 'Match when the text contains the value'}</span>
                            <span className="text-xs text-slate-500 leading-relaxed">
                              {language === 'TH'
                                ? 'เปิดเมื่อเอกสารพิมพ์คำติดกัน เช่น FOBSHA ให้นับว่ามีคำว่า FOB (ใช้กับคำที่ยาวไม่เกิน 30 ตัวอักษร)'
                                : 'Turn on when a document runs words together, e.g. FOBSHA counts as containing FOB (for values up to 30 characters).'}
                            </span>
                          </div>
                        </div>

                        <ul className="text-xs text-slate-500 leading-relaxed list-disc pl-5 flex flex-col gap-1">
                          <li>{language === 'TH' ? 'พิมพ์เล็กหรือพิมพ์ใหญ่ถือว่าเหมือนกัน เช่น fob กับ FOB' : 'Upper and lower case count as the same, e.g. fob and FOB'}</li>
                          <li>{language === 'TH' ? 'ระบบดูทีละคำ เช่น "FOB ShenZhen" นับว่ามีคำว่า FOB แต่ "FOBSHA" ไม่นับ ถ้าอยากให้นับ ให้เปิดสวิตช์ด้านบน' : 'The system reads whole words: "FOB ShenZhen" counts as containing FOB, but "FOBSHA" does not. Turn on the switch above if it should'}</li>
                          <li>{language === 'TH' ? 'ถ้าค่าไม่ตรงกับกรณีไหนเลย ระบบจะแสดงว่าไม่ตรงกัน' : 'If the value fits none of the cases, it is shown as a mismatch'}</li>
                        </ul>
                      </div>
                    );
                  }

                  case 'ITEM_MATCH': {
                    const th = language === 'TH';
                    const imRefDoc: string = drawerVal.imRefDoc || '';
                    const imMode: 'CONTAINS' | 'STARTS' | 'EXACT' = drawerVal.imMatchMode === 'EXACT' ? 'EXACT' : drawerVal.imMatchMode === 'STARTS' ? 'STARTS' : 'CONTAINS';
                    const imUnmatched: 'REVIEW' | 'SKIP' = drawerVal.imUnmatched === 'SKIP' ? 'SKIP' : 'REVIEW';
                    const thisDocName = openDrawerInfo.docType;
                    // line-item fields of a document, for the optional quantity / code checks
                    const fieldsOf = (doc: string, schemaId: string, current: string): string[] => {
                      const own = doc ? getLabelsForDocTypeAndSchema(doc, schemaId) : [];
                      const names: string[] = own.length > 0 ? own : allRuleFields;
                      return Array.from(new Set([...names, ...(current ? [current] : [])])).filter(Boolean);
                    };
                    const setIm = (patch: any) => {
                      const newValues = [...editFormData.values];
                      newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], ...patch };
                      setEditFormData({ ...editFormData, values: newValues });
                    };
                    const sectionTitle = 'text-[10px] font-black text-slate-500 uppercase tracking-widest select-none';
                    const selectClass = 'w-full h-9 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer';
                    const readBox = 'w-full h-9 bg-white border border-slate-200 rounded px-2.5 text-xs font-bold text-slate-700 flex items-center';
                    // optional field: grey placeholder while empty, X clears it again
                    const optionalField = (key: string, placeholder: string, options: string[]) => (
                      <div className="relative">
                        <select
                          className={`${selectClass} ${drawerVal[key] ? 'pr-12' : ''}`}
                          style={{ borderRadius: '4px' }}
                          value={drawerVal[key] || ''}
                          onChange={(e) => setIm({ [key]: e.target.value })}
                        >
                          <option value="" disabled hidden>{placeholder}</option>
                          {options.map((f: string) => <option key={f} value={f}>{f}</option>)}
                        </select>
                        {drawerVal[key] && (
                          <button
                            type="button"
                            aria-label={th ? 'ล้างค่า' : 'Clear'}
                            onClick={() => setIm({ [key]: '' })}
                            className="absolute right-7 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 cursor-pointer"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                    );
                    const choiceCard = (selected: boolean, onClick: () => void, title: string, hint: string) => (
                      <button
                        type="button"
                        onClick={onClick}
                        className={`text-left rounded-lg border p-2.5 flex items-start gap-2.5 cursor-pointer transition-colors ${selected ? 'border-[#1f5df9] bg-blue-50/50' : 'border-slate-200 bg-white hover:border-slate-300'}`}
                      >
                        <span className={`mt-0.5 w-3.5 h-3.5 rounded-full border-2 shrink-0 flex items-center justify-center ${selected ? 'border-[#1f5df9]' : 'border-slate-300'}`}>
                          {selected && <span className="w-1.5 h-1.5 rounded-full bg-[#1f5df9]" />}
                        </span>
                        <span className="flex flex-col gap-0.5">
                          <span className="text-xs font-black text-slate-700">{title}</span>
                          <span className="text-[10px] font-medium text-slate-400 leading-snug">{hint}</span>
                        </span>
                      </button>
                    );
                    const refName = imRefDoc || (th ? 'เอกสารอ้างอิง' : 'the reference document');
                    const thisDoc = thisDocName;
                    const modeText = imMode === 'EXACT'
                      ? (th ? 'เหมือนกับรายการนั้นทุกตัวอักษร' : 'identical')
                      : imMode === 'STARTS'
                        ? (th ? 'เป็นคำขึ้นต้นของชื่อรายการนั้น' : 'is the beginning of the reference item name')
                        : (th ? 'มีคำเหมือนกับรายการนั้นครบ (สลับลำดับได้)' : 'has all the words of the reference item name (any order)');

                    return (
                      <div className="flex flex-col gap-4">
                        <div className="bg-slate-50 border border-slate-200/80 p-4 flex flex-col gap-1.5" style={{ borderRadius: '12px' }}>
                          <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 select-none">
                            <Lightbulb size={13} className="text-amber-500 shrink-0" />{th ? 'ใช้เมื่อไหร่' : 'When to use'}
                          </span>
                          <p className="text-xs text-slate-500 leading-relaxed font-medium">
                            {th
                              ? <>ใช้เมื่อเอกสารนี้ <strong>รวมสินค้าหลายรายการไว้ในแถวเดียว</strong> จึงมีแถวน้อยกว่าเอกสารอ้างอิง เช่น เอกสารอ้างอิงแยกแถวตามสีหรือไซส์ แต่เอกสารนี้รวมไว้แถวเดียว ระบบจะหาให้ว่า<strong>แต่ละรายการตรงกับแถวไหน</strong> แล้วเทียบข้อมูลทีละรายการ</>
                              : <>Use this when this document <strong>groups lines together</strong> and so has <strong>fewer lines</strong> than the reference document, but the <strong>item names are the same or similar</strong> — the reference may add details such as colour, size, model or period. Lines are paired up so the comparison table has exactly one row per reference item. Works for any document that lists items as lines — invoices, quotations, claims, contracts…</>}
                          </p>
                        </div>

                        {/* example */}
                        <div className="bg-white border border-slate-200 p-3.5 flex flex-col gap-2" style={{ borderRadius: '8px' }}>
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider select-none">{th ? 'ตัวอย่าง' : 'Example'}</span>
                          <div className="grid grid-cols-[1fr_auto_1fr] gap-x-2 gap-y-1 items-stretch text-[11px] font-bold">
                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{refName}</div>
                            <div />
                            <div className="text-[9px] font-black text-slate-400 uppercase tracking-wider">{thisDoc}</div>
                            <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 leading-snug">Item A / Black / M</div>
                            <div className="row-span-2 flex items-center text-[#1f5df9] font-black text-base select-none">⇒</div>
                            <div className="row-span-2 rounded border border-lime-200 bg-lime-50 px-2 py-1 text-lime-800 flex flex-col justify-center leading-snug">
                              <span>Item A</span>
                              <span className="font-mono text-[10px] text-lime-700/80">{th ? 'รหัส' : 'Code'} 111 · {th ? 'จำนวน' : 'Qty'} 3,600</span>
                            </div>
                            <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 leading-snug">Item A / White / L</div>
                            <div className="rounded border border-slate-200 bg-slate-50 px-2 py-1 text-slate-700 leading-snug">Item B / Navy / M</div>
                            <div className="flex items-center text-[#1f5df9] font-black text-base select-none">⇒</div>
                            <div className="rounded border border-lime-200 bg-lime-50 px-2 py-1 text-lime-800 flex flex-col justify-center leading-snug">
                              <span>Item B</span>
                              <span className="font-mono text-[10px] text-lime-700/80">{th ? 'รหัส' : 'Code'} 222 · {th ? 'จำนวน' : 'Qty'} 3,600</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-medium text-slate-400 leading-snug">
                            {th ? 'หนึ่งแถวใช้ได้กับหลายรายการ ข้อมูลในแถวนั้น เช่น รหัสหรือราคา จะถูกนำไปเทียบกับทุกรายการที่จับคู่กัน' : 'One line can serve several items, and its other values (e.g. code, price, category) are compared with each of those reference items.'}
                          </span>
                        </div>

                        {/* 1. rows come from the row's main document */}
                        <div className="bg-[#F0FDF4]/80 border border-[#DCFCE7] p-4 flex flex-col gap-3" style={{ borderRadius: '8px' }}>
                          <span className="text-[10px] font-black text-[#166534] uppercase tracking-wider select-none">
                            {th ? '1. ตารางเทียบจะมีแถวตามเอกสารไหน' : '1. Which document sets the rows of the table'}
                          </span>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1 min-w-0">
                              <label className={sectionTitle}>{th ? 'เอกสาร' : 'Document'}</label>
                              <div className={readBox} style={{ borderRadius: '4px' }}><span className="truncate">{imRefDoc || <span className="font-normal text-slate-400">{th ? 'ยังไม่ได้เลือกเอกสารหลัก' : 'No main document yet'}</span>}</span></div>
                            </div>
                            <div className="flex flex-col gap-1 min-w-0">
                              <label className={sectionTitle}>{th ? 'ฟิลด์ชื่อรายการ' : 'Item-name field'}</label>
                              <div className={readBox} style={{ borderRadius: '4px' }}><span className="truncate">{drawerVal.imRefField || <span className="font-normal text-slate-400">—</span>}</span></div>
                            </div>
                          </div>
                          <span className="text-[10px] font-medium text-slate-500">
                            {th ? 'ใช้เอกสารหลักและฟิลด์ของแถวนี้ ถ้าต้องการเปลี่ยน ให้แก้ที่ตารางกฎ' : "Follows the rule's main document and field — change them on the rule row"}
                          </span>
                        </div>

                        {/* 2. how to pair names */}
                        <div className="flex flex-col gap-2">
                          <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider select-none">
                            {th ? '2. ชื่อรายการต้องตรงกันแค่ไหน' : '2. How to pair the names'}
                          </span>
                          {choiceCard(
                            imMode === 'CONTAINS',
                            () => setIm({ imMatchMode: 'CONTAINS' }),
                            th ? 'มีคำเหมือนกันครบ สลับลำดับได้ (แนะนำ)' : 'All words of the name are there, any order (recommended)',
                            th ? 'ทุกคำในชื่อที่สั้นกว่า ต้องมีอยู่ในอีกชื่อ เช่น "Item A Black" ตรงกับ "Item A White / Black" เหมาะกับเอกสารที่เขียนหลายสีไว้บรรทัดเดียว' : 'Every word of the shorter name must be in the other, in any order, whole words — "Item A Black" pairs with "Item A White / Black". Good for documents that put several colours on one line'
                          )}
                          {choiceCard(
                            imMode === 'STARTS',
                            () => setIm({ imMatchMode: 'STARTS' }),
                            th ? 'ขึ้นต้นเหมือนกัน' : 'Reference item name starts with the name here',
                            th ? 'ชื่อในเอกสารอ้างอิงต้องขึ้นต้นด้วยชื่อในเอกสารนี้ เช่น "Item A" ตรงกับ "Item A / Black" แต่ไม่ตรงกับ "New Item A"' : 'Stricter — the name must be at the start, not somewhere in the middle'
                          )}
                          {choiceCard(
                            imMode === 'EXACT',
                            () => setIm({ imMatchMode: 'EXACT' }),
                            th ? 'เหมือนกันทุกตัวอักษร' : 'Names are identical',
                            th ? 'ถ้าชื่อฝั่งใดมีคำเพิ่ม เช่น สีหรือไซส์ จะจับคู่ไม่ได้' : 'Only when both documents write the name the same; extra detail after the name will not pair'
                          )}
                          <span className="text-[10px] font-medium text-slate-400">
                            {th ? 'ตัวพิมพ์เล็กหรือใหญ่ และการเว้นวรรคเกิน ไม่มีผลกับการจับคู่' : 'Letter case and extra spaces are ignored'}
                          </span>
                        </div>

                        {/* 3. nothing found */}
                        <div className="bg-[#FFFBEB]/70 border border-[#FEF3C7] p-4 flex flex-col gap-2" style={{ borderRadius: '8px' }}>
                          <span className="text-[10px] font-black text-[#92400e] uppercase tracking-wider select-none">
                            {th ? '3. ถ้าหาแถวที่ตรงกันไม่เจอ' : '3. If no line can be paired'}
                          </span>
                          {choiceCard(
                            imUnmatched === 'REVIEW',
                            () => setIm({ imUnmatched: 'REVIEW' }),
                            th ? 'ให้ผู้ตรวจสอบดูเอง' : 'Ask a reviewer to check',
                            th ? 'ขึ้นว่า "ไม่ตรงกัน" และบอกว่าไม่พบใน ' + thisDoc : 'The item is shown as a mismatch, saying it was not found in ' + thisDoc
                          )}
                          {choiceCard(
                            imUnmatched === 'SKIP',
                            () => setIm({ imUnmatched: 'SKIP' }),
                            th ? 'ข้ามรายการนั้น' : 'Skip that item',
                            th ? 'เว้นว่างไว้ และไม่นับว่าผิด' : 'Leave it blank, not counted as a mismatch'
                          )}
                        </div>

                        {/* 4. total quantity */}
                        <div className="bg-white border border-slate-200 p-4 flex flex-col gap-3" style={{ borderRadius: '8px' }}>
                          <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider select-none">
                            {th ? '4. ตรวจยอดจำนวนรวม (ไม่บังคับ)' : '4. Check the total quantity (optional)'}
                          </span>
                          <p className="text-[11px] font-medium text-slate-500 leading-relaxed">
                            {th
                              ? `ถ้าหลายรายการใช้แถวเดียวกัน ระบบจะบวกจำนวนเข้าด้วยกัน แล้วเทียบกับจำนวนในแถวนั้น เช่น ${refName} มี 400 + 400 + 361 = 1,161 และ ${thisDoc} ระบุ 1,161 ถือว่าตรงกัน`
                              : `When several ${refName} items pair with one ${thisDoc} line, their quantities are added and compared with the line's quantity — e.g. 400 + 400 + 361 = 1,161 matches 1,161 on ${thisDoc}`}
                          </p>
                          <div className="grid grid-cols-2 gap-3">
                            <div className="flex flex-col gap-1 min-w-0">
                              <label className={`${sectionTitle} normal-case truncate`}>{th ? `ฟิลด์จำนวนใน ${refName}` : `Quantity field in ${refName}`}</label>
                              {optionalField('imQtyRefField', th ? 'ไม่ตรวจ' : 'Not checked', fieldsOf(imRefDoc, '', drawerVal.imQtyRefField || ''))}
                            </div>
                            <div className="flex flex-col gap-1 min-w-0">
                              <label className={`${sectionTitle} normal-case truncate`}>{th ? `ฟิลด์จำนวนใน ${thisDoc}` : `Quantity field in ${thisDoc}`}</label>
                              {optionalField('imQtyField', th ? 'ไม่ตรวจ' : 'Not checked', fieldsOf(thisDoc, drawerVal.schemaId || '', drawerVal.imQtyField || ''))}
                            </div>
                          </div>
                          <span className="text-[10px] font-medium text-slate-400 leading-snug">
                            {th ? 'เลือกให้ครบทั้งสองช่อง ระบบจึงจะตรวจ ถ้ายอดไม่เท่ากัน ทุกรายการในกลุ่มนั้นจะขึ้นว่าไม่ตรงกัน' : 'If the totals differ, every item of that group is a mismatch. Choose both fields to turn the check on.'}
                          </span>
                        </div>

                        {/* 5. item code */}
                        <div className="bg-white border border-slate-200 p-4 flex flex-col gap-3" style={{ borderRadius: '8px' }}>
                          <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider select-none">
                            {th ? '5. ถ้าชื่อไม่ตรง ให้ดูรหัสสินค้าแทน (ไม่บังคับ)' : '5. Pair by item code when the names differ (optional)'}
                          </span>
                          <p className="text-[11px] font-medium text-slate-500 leading-relaxed">
                            {th
                              ? `ใช้เมื่อ ${thisDoc} พิมพ์รหัสสินค้าไว้ในชื่อรายการ เช่น "STYLE NO.: 2164271" ถ้าจับคู่ด้วยชื่อไม่ได้ ระบบจะหาแถวใน ${thisDoc} ที่มีรหัสเดียวกับรายการใน ${refName}`
                              : `Use this when ${thisDoc} prints the item code inside the item name, e.g. "STYLE NO.: 2164271". A ${refName} item that cannot be paired by name is paired with the ${thisDoc} line that prints its code.`}
                          </p>
                          <div className="flex flex-col gap-1">
                            <label className={`${sectionTitle} normal-case truncate`}>{th ? `ฟิลด์รหัสสินค้าใน ${refName}` : `Item-code field in ${refName}`}</label>
                            {optionalField('imCodeField', th ? 'ไม่ใช้รหัส' : 'No code', fieldsOf(imRefDoc, '', drawerVal.imCodeField || ''))}
                          </div>
                          <span className="text-[10px] font-medium text-slate-400 leading-snug">
                            {th ? `เลือกเฉพาะฟิลด์รหัสสินค้า อย่าเลือกเลขใบสั่งซื้อหรือเลขอินวอยซ์ เพราะสินค้าหลายตัวใช้เลขเดียวกัน ถ้า ${thisDoc} มีรหัสเดียวกันหลายแถว ระบบจะไม่จับคู่ให้` : `Pick the item-code field only. A purchase-order or invoice number would pair different items that print the same number. If several ${thisDoc} lines print the same code, no pair is made.`}
                          </span>
                        </div>

                        {/* summary in plain words */}
                        <div className="bg-slate-50 border border-slate-200 p-4 flex flex-col gap-1.5" style={{ borderRadius: '8px' }}>
                          <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider select-none">
                            {th ? 'สรุปว่าระบบทำอะไร' : 'Summary'}
                          </span>
                          <ol className="text-xs font-bold text-slate-600 leading-relaxed list-decimal pl-4 flex flex-col gap-1">
                            <li>{th ? 'ตารางเทียบแสดงหนึ่งแถวต่อหนึ่งรายการใน' : 'The table has one row per item in'} <span className="text-[#166534]">{refName}</span></li>
                            <li>{th ? 'ระบบหาแถวใน' : 'For each item, find the line in'} <span className="text-[#1E40AF]">{thisDoc}</span> {th ? 'ที่ชื่อ' : 'whose name'} <span className="text-[#1E40AF]">{modeText}</span></li>
                            <li>{th ? 'เมื่อเจอ จะนำข้อมูลอื่นในแถวนั้น (เช่น รหัส ราคา หมวด) มาเทียบกับรายการนั้น' : 'If found, its other values (e.g. code, price, category) are compared with that item — one line can serve several items'}</li>
                            <li className="text-amber-700">{th ? 'ถ้าไม่เจอ ระบบจะ' : 'If not found → '}{imUnmatched === 'REVIEW' ? (th ? 'ให้ผู้ตรวจสอบดูเอง' : 'ask a reviewer') : (th ? 'ข้ามรายการนั้น' : 'skip the item')}</li>
                          </ol>
                        </div>
                      </div>
                    );
                  }

                  case 'CONDITIONAL':
                    const documentTypeOptions = activeRule.docTypes.filter((d: string) => d !== t.docTypeRemark && d.trim() !== '');
                    const currentCondField = drawerVal.condField || drawerVal.schemaField || '';

                    return (
                      <div className="flex flex-col gap-5">
                        <div className="text-xs font-black text-[#010136]/60 uppercase tracking-widest mb-1 select-none">
                          {language === 'TH' ? 'เลือกว่าจะเทียบกับค่าไหน ขึ้นอยู่กับข้อมูลในเอกสาร' : 'Choose what to compare with, depending on the data in the document'}
                        </div>

                        {/* Hierarchical Line Container */}
                        <div className="relative pl-7 flex flex-col gap-4">
                          {/* Left Connection Line */}
                          <div className="absolute left-[13px] top-6 bottom-14 w-[1.5px] bg-slate-200/80"></div>

                          {/* 1. IF Block */}
                          <div className="relative">
                            {/* Step Bubble 1 */}
                            <div className="absolute left-[-26px] top-3.5 w-6 h-6 rounded-full bg-[#22C55E] border-2 border-white flex items-center justify-center text-white text-[11px] font-black z-10 shadow-sm select-none">
                              1
                            </div>

                            <div className="bg-[#F0FDF4]/80 border border-[#DCFCE7] p-4 flex flex-col gap-3 relative transition-all" style={{ borderRadius: '8px' }}>
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black text-[#166534] uppercase tracking-wider flex items-center gap-1 select-none">
                                  {language === 'TH' ? 'ขั้นที่ 1 · ตรวจค่าก่อน' : 'Step 1 · Check a value first'}
                                </span>
                                <span className="text-[9px] font-black text-[#15803D] bg-[#DCFCE7] px-1.5 py-0.5 rounded tracking-widest select-none">
                                  {language === 'TH' ? 'ถ้าตรง' : 'IF MET'}
                                </span>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col gap-1 w-full">
                                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest select-none">
                                    {language === 'TH' ? 'ดูค่าจากฟิลด์' : 'Look at the field'}
                                  </label>
                                  <select
                                    className="w-full h-9 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer"
                                    style={{ borderRadius: '4px' }}
                                    value={currentCondField}
                                    onChange={(e) => {
                                      const newValues = [...editFormData.values];
                                      newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], condField: e.target.value };
                                      setEditFormData({...editFormData, values: newValues});
                                    }}
                                  >
                                    <option value="" disabled hidden>{language === 'TH' ? 'เลือกฟิลด์' : 'Select field'}</option>
                                    {(() => {
                                      const own = getLabelsForDocTypeAndSchema(openDrawerInfo.docType, drawerVal.schemaId || '');
                                      const names: string[] = own.length > 0 ? own : allRuleFields;
                                      const all = currentCondField && !names.includes(currentCondField) ? [currentCondField, ...names] : names;
                                      return all.map((f: string) => <option key={f} value={f}>{f}</option>);
                                    })()}
                                  </select>
                                </div>

                                <div className="flex flex-col gap-1 w-full">
                                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest select-none">
                                    {language === 'TH' ? 'ถ้าค่าในฟิลด์นั้นเป็น' : 'If its value is'}
                                  </label>
                                  <input 
                                    type="text"
                                    className="w-full h-9 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none"
                                    style={{ borderRadius: '4px' }}
                                    placeholder={language === 'TH' ? 'เช่น L/C' : 'e.g. L/C'}
                                    maxLength={200}
                                    value={drawerVal.condValue || ''}
                                    onChange={(e) => {
                                      const newValues = [...editFormData.values];
                                      newValues[openDrawerInfo.colIdx] = { 
                                        ...newValues[openDrawerInfo.colIdx], 
                                        condValue: e.target.value 
                                      };
                                      setEditFormData({...editFormData, values: newValues});
                                    }}
                                  />
                                  <span className="text-[10px] text-slate-400 font-medium text-right select-none">{(drawerVal.condValue || '').length}/200</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 2. THEN Block */}
                          <div className="relative">
                            {/* Step Bubble 2 */}
                            <div className="absolute left-[-26px] top-3.5 w-6 h-6 rounded-full bg-[#3B82F6] border-2 border-white flex items-center justify-center text-white text-[11px] font-black z-10 shadow-sm select-none">
                              2
                            </div>

                            <div className="bg-[#EFF6FF]/90 border border-[#DBEAFE] p-4 flex flex-col gap-3 relative transition-all" style={{ borderRadius: '8px' }}>
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black text-[#1E40AF] uppercase tracking-wider select-none">
                                  {language === 'TH' ? 'ขั้นที่ 2 · ถ้าตรง ให้เทียบกับค่านี้แทน' : 'Step 2 · If it matches, compare with this instead'}
                                </span>
                                {/* Link icon */}
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-blue-500/80"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                              </div>

                              <div className="grid grid-cols-2 gap-4 font-sans">
                                {(() => {
                                  const selectedCondDoc = drawerVal.condDocType || 'B/L';
                                  const schemasForCondDoc = getSchemasForDocType(selectedCondDoc);
                                  const hasMultipleSchemasForCondDoc = schemasForCondDoc.length > 1;
                                  const selectedSchemaId = drawerVal.condSchemaId || '';
                                  const labelsToDisplay = getLabelsForDocTypeAndSchema(selectedCondDoc, selectedSchemaId);

                                  const renderFromDocType = (
                                    <div className="flex flex-col gap-1 w-full">
                                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest select-none">
                                        {language === 'TH' ? 'เอกสารที่จะนำค่ามาเทียบ' : 'Document to take the value from'}
                                      </label>
                                      <select 
                                        className="w-full h-9 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer"
                                        style={{ borderRadius: '4px' }}
                                        value={drawerVal.condDocType || 'B/L'}
                                        onChange={(e) => {
                                          const nextDocType = e.target.value;
                                          const newValues = [...editFormData.values];
                                          newValues[openDrawerInfo.colIdx] = { 
                                            ...newValues[openDrawerInfo.colIdx], 
                                            condDocType: nextDocType,
                                            condSchemaId: '', // Reset schema on docType change
                                            condSource: '' // Reset override field on docType change
                                          };
                                          setEditFormData({...editFormData, values: newValues});
                                        }}
                                      >
                                        <option value="B/L">B/L</option>
                                        <option value="INVOICE">INVOICE</option>
                                        <option value="PACKING LIST">PACKING LIST</option>
                                        {documentTypeOptions.filter((d: string) => d !== 'B/L' && d !== 'INVOICE' && d !== 'PACKING LIST').map((d: string) => (
                                          <option key={d} value={d}>{d}</option>
                                        ))}
                                      </select>
                                    </div>
                                  );

                                  const renderSchemaSelection = (
                                    <div className="flex flex-col gap-1 w-full animate-in fade-in duration-200">
                                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest select-none">
                                        {language === 'TH' ? 'รูปแบบเอกสาร' : 'Document format'}
                                      </label>
                                      <select 
                                        className="w-full h-9 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer"
                                        style={{ borderRadius: '4px' }}
                                        value={drawerVal.condSchemaId || ''}
                                        onChange={(e) => {
                                          const sId = e.target.value;
                                          const newValues = [...editFormData.values];
                                          newValues[openDrawerInfo.colIdx] = { 
                                            ...newValues[openDrawerInfo.colIdx], 
                                            condSchemaId: sId,
                                            condSource: '' // Reset override field on schema change
                                          };
                                          setEditFormData({...editFormData, values: newValues});
                                        }}
                                      >
                                        <option value="" disabled hidden>{language === 'TH' ? 'เลือกรูปแบบเอกสาร' : 'Choose a format'}</option>
                                        {schemasForCondDoc.map(schema => (
                                          <option key={schema.id} value={schema.id}>{schema.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                  );

                                  const renderOverrideField = (colSpanValue: string) => (
                                    <div className={`flex flex-col gap-1 w-full ${colSpanValue}`}>
                                      <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest select-none">
                                        {language === 'TH' ? 'ฟิลด์ที่จะนำมาเทียบแทน' : 'Field to compare instead'} <span className="text-red-500 ml-0.5">*</span>
                                      </label>
                                      <select 
                                        className={`w-full h-9 border rounded px-2.5 py-1.5 text-xs font-bold transition-all outline-none ${
                                          hasMultipleSchemasForCondDoc && !selectedSchemaId
                                            ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed select-none'
                                            : 'bg-white border-slate-200 text-slate-700 focus:ring-1 focus:ring-blue-500 cursor-pointer'
                                        }`}
                                        style={{ borderRadius: '4px' }}
                                        disabled={hasMultipleSchemasForCondDoc && !selectedSchemaId}
                                        value={drawerVal.condSource || ''}
                                        onChange={(e) => {
                                          const newValues = [...editFormData.values];
                                          newValues[openDrawerInfo.colIdx] = { 
                                            ...newValues[openDrawerInfo.colIdx], 
                                            condSource: e.target.value 
                                          };
                                          setEditFormData({...editFormData, values: newValues});
                                        }}
                                      >
                                        <option value="" disabled hidden>
                                          {hasMultipleSchemasForCondDoc && !selectedSchemaId 
                                            ? (language === 'TH' ? 'เลือกรูปแบบเอกสารก่อน' : 'Choose a format first')
                                            : (language === 'TH' ? 'เลือกฟิลด์' : 'Select Field')
                                          }
                                        </option>
                                        {labelsToDisplay.map((lbl: string) => (
                                          <option key={lbl} value={lbl}>{lbl}</option>
                                        ))}
                                        {labelsToDisplay.length === 0 && (
                                          <>
                                            <option value="L/C No.">L/C No.</option>
                                            <option value="BL No.">B/L No.</option>
                                            <option value="Invoice No.">Invoice No.</option>
                                            {allRuleFields.filter((f: string) => f !== 'L/C No.' && f !== 'BL No.' && f !== 'Invoice No.').map((f: string) => (
                                              <option key={f} value={f}>{f}</option>
                                            ))}
                                          </>
                                        )}
                                      </select>
                                    </div>
                                  );

                                  return (
                                    <>
                                      {renderFromDocType}
                                      {renderSchemaSelection}
                                      {renderOverrideField('col-span-2')}
                                    </>
                                  );
                                })()}
                              </div>

                              <div className="flex flex-col bg-blue-100/30 p-2.5 mt-1 border border-blue-200/40" style={{ borderRadius: '6px' }}>
                                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider select-none mb-0.5">{language === 'TH' ? 'วิธีเทียบ' : 'How it is compared'}</span>
                                <div className="flex items-center justify-between text-xs font-black text-[#010136]">
                                  <span>{language === 'TH' ? 'ต้องตรงกันทุกตัวอักษร' : 'Must match exactly'}</span>
                                  <span className="text-[9px] text-slate-400 font-bold flex items-center gap-1 select-none bg-slate-100 px-1.5 py-0.5 rounded">
                                    {language === 'TH' ? 'ระบบกำหนดให้' : 'Set by system'}
                                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-slate-400"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* 3. ELSE Block */}
                          <div className="relative">
                            <div className="bg-[#FFFBEB]/70 border border-[#FEF3C7] p-4 flex flex-col gap-3 relative transition-all" style={{ borderRadius: '8px' }}>
                              <div className="flex items-center justify-between">
                                <span className="text-[10px] font-black text-[#92400e] uppercase tracking-wider select-none">
                                  {language === 'TH' ? 'ขั้นที่ 3 · ถ้าไม่ตรง' : 'Step 3 · If it does not match'}
                                </span>
                                {/* Link icon */}
                                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-amber-500/80"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                              </div>

                              <div className="grid grid-cols-2 gap-4">
                                <div className="flex flex-col">
                                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest select-none">
                                    {language === 'TH' ? 'ให้ทำอย่างไร' : 'What to do'}
                                  </span>
                                  <span className="text-xs font-black text-[#010136] mt-0.5">
                                    {language === 'TH' ? 'เทียบฟิลด์นี้ตามปกติ' : 'Compare this field as usual'}
                                  </span>
                                </div>

                                <div className="flex flex-col">
                                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest select-none">
                                    {language === 'TH' ? 'วิธีเทียบ' : 'How it is compared'}
                                  </span>
                                  <span className="text-xs font-black text-[#010136] mt-0.5">
                                    {language === 'TH' ? 'ต้องตรงกันทุกตัวอักษร' : 'Must match exactly'}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Beautiful Informative Explanation Box */}
                        <div className="bg-slate-50 border border-slate-200/80 p-4 flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-1 duration-200" style={{ borderRadius: '12px' }}>
                          <span className="text-[10px] font-black text-slate-800 uppercase tracking-wider flex items-center gap-1.5 select-none direct-heading">
                            <Lightbulb size={13} className="text-amber-500 shrink-0" />{language === 'TH' ? 'ตัวอย่างการทำงาน' : 'How it works'}
                          </span>
                          <p className="text-xs text-slate-500 leading-relaxed font-medium">
                            {language === 'TH' ? (
                              <>
                                ใช้เมื่อ <strong>สิ่งที่ต้องเทียบขึ้นอยู่กับค่าในอีกช่องหนึ่ง</strong> เช่น ถ้าวิธีชำระเงินเป็น L/C ให้เทียบกับเลขที่ L/C ถ้าไม่ใช่ ให้เทียบตามปกติ ระบบทำตามลำดับนี้:
                              </>
                            ) : (
                              <>
                                Use this when <strong>the field to compare depends on another value</strong>, e.g. if payment is L/C, compare with the L/C number; otherwise compare as usual. The system works in this order:
                              </>
                            )}
                          </p>
                          <ul className="text-[11px] text-slate-600 space-y-1.5 list-disc pl-4 font-bold leading-relaxed mt-1">
                            {language === 'TH' ? (
                              <>
                                <li><strong>ตรวจค่าก่อน:</strong> ดูว่าค่าในฟิลด์ที่เลือกไว้ตรงกับค่าที่ใส่หรือไม่</li>
                                <li><strong>ถ้าไม่ตรง:</strong> เทียบฟิลด์นี้ตามปกติ</li>
                                <li><strong>ถ้าตรง:</strong> ไม่เทียบฟิลด์นี้ แต่เทียบกับฟิลด์ที่เลือกในขั้นที่ 2 แทน</li>
                              </>
                            ) : (
                              <>
                                <li><strong>Check the condition first:</strong> see whether the chosen field holds the value you set.</li>
                                <li><strong>If not:</strong> compare this field as usual, character for character.</li>
                                <li><strong>If it does:</strong> skip this field and compare against the field chosen under "THEN" instead, character for character.</li>
                              </>
                            )}
                          </ul>
                        </div>
                      </div>
                    );

                  case 'DATE_NORMALIZATION': {
                    const dateMode: 'NONE' | 'BE_TO_AD' | 'AD_TO_BE' = drawerVal.dateADToBE === true ? 'AD_TO_BE' : drawerVal.dateBuddhist === true ? 'BE_TO_AD' : 'NONE';
                    const setDateMode = (m: 'NONE' | 'BE_TO_AD' | 'AD_TO_BE') => {
                      const newValues = [...editFormData.values];
                      newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], dateBuddhist: m === 'BE_TO_AD', dateADToBE: m === 'AD_TO_BE' };
                      setEditFormData({...editFormData, values: newValues});
                    };
                    return (
                      <div className="flex flex-col gap-5">
                        <DrawerInfo title={language === 'TH' ? 'ปรับรูปแบบวันที่ให้ตรงกันก่อนเทียบ' : 'Make dates look the same before comparing'}>
                          {language === 'TH'
                            ? 'ระบบอ่านวันที่ได้หลายแบบ เช่น 29/04/2025, 29-04-2025, 29/APR/2025, APR 29 2025 แล้วแปลงเป็นแบบเดียวกันก่อนเทียบ ถ้าอ่านวันที่ไม่ได้ จะส่งให้คนตรวจ'
                            : 'The system reads many date styles, e.g. 29/04/2025, 29-04-2025, 29/APR/2025, APR 29 2025, and converts them to one style before comparing. If a date cannot be read, it is sent for a person to review.'}
                        </DrawerInfo>
                        <div className="flex flex-col gap-2">
                          <span className="text-sm font-bold text-[#010136]">{language === 'TH' ? 'ปีในเอกสารนี้เขียนเป็นแบบไหน' : 'Which year style does this document use'}</span>
                          <div className="flex flex-wrap gap-2">
                            {([
                              ['NONE', language === 'TH' ? 'ไม่ต้องแปลงปี' : 'No conversion'],
                              ['BE_TO_AD', language === 'TH' ? 'พ.ศ. → ค.ศ. (ลบ 543)' : 'Buddhist → AD (minus 543)'],
                              ['AD_TO_BE', language === 'TH' ? 'ค.ศ. → พ.ศ. (บวก 543)' : 'AD → Buddhist (plus 543)'],
                            ] as const).map(([k, text]) => (
                              <button
                                key={k}
                                type="button"
                                onClick={() => setDateMode(k)}
                                className={`px-3 py-1.5 text-sm font-bold border transition-all cursor-pointer ${dateMode === k ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-slate-300 text-slate-700 hover:border-slate-400'}`}
                                style={{ borderRadius: '4px' }}
                              >
                                {text}
                              </button>
                            ))}
                          </div>
                          <p className="text-xs text-slate-500">{language === 'TH' ? 'เลือกเมื่อสองเอกสารเขียนปีไม่เหมือนกัน เช่น ใบหนึ่งเขียน 2568 อีกใบเขียน 2025' : 'Choose this when the two documents write the year differently, e.g. 2568 on one and 2025 on the other.'}</p>
                        </div>
                      </div>
                    );
                  }

                  case 'HS_CODE': {
                    const th = language === 'TH';
                    const hsDigits: 6 | 8 = drawerVal.hsDigits === 8 ? 8 : 6;
                    return (
                      <div className="flex flex-col gap-4">
                        <DrawerInfo title={th ? 'เทียบรหัส HS (พิกัดศุลกากร)' : 'Compare HS code (customs tariff code)'}>
                          {th ? 'เทียบเฉพาะตัวเลขหลักแรก ๆ ของรหัส HS ทั้งสองฝั่ง' : 'Compares only the first digits of the HS code on both sides.'}
                        </DrawerInfo>
                        <div className="flex flex-col gap-1.5">
                          <span className="text-sm font-bold text-[#010136]">{th ? 'เทียบกี่หลัก' : 'Digits to compare'}</span>
                          <select
                            className="w-full h-9 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none cursor-pointer"
                            style={{ borderRadius: '4px' }}
                            value={hsDigits}
                            onChange={(e) => {
                              const newValues = [...editFormData.values];
                              newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], hsDigits: Number(e.target.value) === 8 ? 8 : 6 };
                              setEditFormData({ ...editFormData, values: newValues });
                            }}
                          >
                            <option value={6}>{th ? '6 หลัก (ระดับประเภทย่อย)' : '6 digits (subheading level)'}</option>
                            <option value={8}>{th ? '8 หลัก (พิกัดศุลกากรไทย)' : '8 digits (Thai customs tariff)'}</option>
                          </select>
                          <span className="text-xs text-slate-500 leading-snug">
                            {th ? 'ระบบไม่สนใจจุด ช่องว่าง และเลข 0 ที่ระบบศุลกากรเติมไว้ข้างหน้า เช่น "000062034300", "6203.43" และ "620343" ถือว่าเหมือนกัน' : 'Dots, spaces and the extra leading zeros added by customs systems are ignored, so "000062034300", "6203.43" and "620343" all count as the same.'}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  case 'SUM_BY_ITEM': {
                    const th = language === 'TH';
                    const sbiMainIdx = editFormData.values.findIndex((v: any) => v?.isMain);
                    const sbiMainDoc = sbiMainIdx === -1 ? '' : activeRule.docTypes[sbiMainIdx];
                    const sbiOpts = (doc: string, cur: string): string[] => Array.from(new Set([
                      ...(doc ? getLabelsForDocTypeAndSchema(doc, '') : []),
                      ...allRuleFields,
                      ...(cur ? [cur] : [])
                    ]));
                    const sbiAliases: { from: string; to: string }[] = drawerVal.sbiAliases || [{ from: 'ST', to: 'PC' }, { from: 'PCS', to: 'PC' }, { from: 'KAR', to: 'CAR' }];
                    const sbiConv: { unit: string; factor: number }[] = drawerVal.sbiConv || [{ unit: 'DZ', factor: 12 }];
                    const sbiBase: string = drawerVal.sbiBaseUnit ?? 'PC';
                    // fields that tell two lines are the same item (older cells stored a single field)
                    const sbiKeysMain: string[] = drawerVal.sbiKeysMain ?? (drawerVal.sbiKeyMain ? [drawerVal.sbiKeyMain] : []);
                    const sbiKeysRef: string[] = drawerVal.sbiKeysRef ?? (drawerVal.sbiKeyRef ? [drawerVal.sbiKeyRef] : []);
                    const sbiCode: 'EXACT' | 'PREFIX' = drawerVal.sbiCodeMode === 'PREFIX' ? 'PREFIX' : 'EXACT';
                    const setSbi = (patch: any) => {
                      const newValues = [...editFormData.values];
                      newValues[openDrawerInfo.colIdx] = { ...newValues[openDrawerInfo.colIdx], ...patch };
                      setEditFormData({ ...editFormData, values: newValues });
                    };
                    const sec = 'text-xs font-black text-slate-700 select-none';
                    const lbl = 'text-[10px] font-black text-slate-500 uppercase tracking-widest select-none';
                    const inp = 'w-full h-9 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs font-bold text-slate-700 focus:ring-1 focus:ring-blue-500 outline-none';
                    const autoOpts = (
                      <>
                        <option value="">{th ? 'ให้ระบบเลือกให้' : 'Let the system choose'}</option>
                      </>
                    );
                    const advanced: { key: string; label: string; labelEn: string }[] = [
                      { key: 'sbiUnitColMain', label: 'ช่องที่เก็บหน่วยนับ (เอกสารหลัก)', labelEn: 'Unit column (main document)' },
                      { key: 'sbiUnitColRef', label: 'ช่องที่เก็บหน่วยนับ (เอกสารที่เทียบ)', labelEn: 'Unit column (compared document)' },
                      { key: 'sbiInvColMain', label: 'ช่องเลขที่ Invoice ของแต่ละบรรทัด (เอกสารหลัก)', labelEn: 'Row invoice no. (main document)' },
                      { key: 'sbiInvColRef', label: 'ช่องเลขที่ Invoice ของแต่ละบรรทัด (เอกสารที่เทียบ)', labelEn: 'Row invoice no. (compared document)' },
                      { key: 'sbiConvCol', label: 'ช่องที่เขียนอัตราแปลงหน่วยไว้', labelEn: 'Column that states the unit conversion' },
                      { key: 'sbiLineMain', label: 'ช่องเลขที่บรรทัด (เอกสารหลัก)', labelEn: 'Line no. (main document)' },
                      { key: 'sbiLineRef', label: 'ช่องเลขที่บรรทัด (เอกสารที่เทียบ)', labelEn: 'Line no. (compared document)' },
                    ];
                    return (
                      <div className="flex flex-col gap-5">
                        <DrawerInfo title={th ? 'รวมยอดตามรายการ และแปลงหน่วยให้' : 'Add up by item and convert units'}>
                          {th ? 'ระบบรวมจำนวนของสินค้าชนิดเดียวกันในแต่ละเอกสาร แล้วเทียบยอดรวมกัน เช่น Invoice เขียน 35 PC บรรทัดเดียว ส่วน Packing List แยกเป็น 20 + 9 + 6 ST ระบบจะรวมเป็น 35 แล้วเทียบให้' : 'Adds up the same item in both documents, then compares total with total. For example, the invoice lists 35 PC on one line while the packing list splits it into 20 + 9 + 6 ST.'}
                        </DrawerInfo>

                        <div className="flex flex-col gap-2">
                          <span className={sec}>{th ? '1. ดูว่าสินค้าตัวไหนคือสินค้าเดียวกัน' : '1. How to tell which lines are the same item'}</span>
                          <div className="flex flex-col gap-1">
                            <label className={lbl}>{th ? 'ฟิลด์ในเอกสารหลัก' : 'Fields in the main document'}</label>
                            <ChipListInput
                              restrict
                              values={sbiKeysMain}
                              suggestions={sbiOpts(sbiMainDoc, '')}
                              placeholder={th ? 'เลือกฟิลด์' : 'Choose fields'}
                              onChange={(next) => setSbi({ sbiKeysMain: next, sbiKeyMain: next[0] || '' })}
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className={lbl}>{th ? 'ฟิลด์ในเอกสารที่เทียบ' : 'Fields in the compared document'}</label>
                            <ChipListInput
                              restrict
                              values={sbiKeysRef}
                              suggestions={sbiOpts(openDrawerInfo.docType, '')}
                              placeholder={th ? 'เลือกฟิลด์' : 'Choose fields'}
                              onChange={(next) => setSbi({ sbiKeysRef: next, sbiKeyRef: next[0] || '' })}
                            />
                          </div>
                          <span className="text-[10px] font-medium text-slate-400 leading-snug">{th ? 'เลือกฟิลด์ที่ใช้ระบุสินค้า เช่น รหัสสินค้า แล้วตามด้วยชื่อสินค้า โดยเลือกเรียงลำดับเดียวกันทั้งสองฝั่ง' : 'Pick the fields that identify an item, e.g. item code, then item name, in the same order on both sides'}</span>
                        </div>

                        <div className="flex flex-col gap-2">
                          <span className={sec}>{th ? '2. ถ้ารหัสสินค้าในสองเอกสารเขียนไม่เหมือนกัน' : '2. If the item codes are written differently in the two documents'}</span>
                          <div className="flex items-center gap-5">
                            {([
                              ['EXACT', th ? 'ต้องเหมือนกันทุกตัวอักษร' : 'Must be identical'],
                              ['PREFIX', th ? 'ขึ้นต้นเหมือนกันก็ถือว่าเป็นสินค้าเดียวกัน' : 'Same beginning counts as the same item'],
                            ] as const).map(([k, text]) => (
                              <label key={k} className="flex items-center gap-2 cursor-pointer text-xs font-bold text-slate-700 select-none">
                                <input type="radio" name={`sbiCode-${openDrawerInfo.rowId}-${openDrawerInfo.colIdx}`} checked={sbiCode === k} onChange={() => setSbi({ sbiCodeMode: k })} className="w-3.5 h-3.5 accent-blue-600 cursor-pointer" />
                                <span>{text}</span>
                              </label>
                            ))}
                          </div>
                          <span className="text-[10px] font-medium text-slate-400 leading-snug">{th ? 'เช่น 232026 กับ 232026-U20-11 ถือว่าเป็นสินค้าเดียวกัน แต่ 2320 ไม่ใช่' : 'e.g. 232026 and 232026-U20-11 count as the same item, but 2320 does not'}</span>
                        </div>

                        <div className="flex flex-col gap-3">
                          <span className={sec}>{th ? '3. หน่วยนับ' : '3. Units'}</span>
                          <div className="flex flex-col gap-1">
                            <label className={lbl}>{th ? 'หน่วยที่ใช้เปรียบเทียบ' : 'Unit to compare in'}</label>
                            <input className={inp} style={{ borderRadius: '4px' }} placeholder="PC" value={sbiBase} onChange={(e) => setSbi({ sbiBaseUnit: e.target.value })} />
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className={lbl}>{th ? 'หน่วยที่เรียกต่างกันแต่เป็นอย่างเดียวกัน' : 'Different names for the same unit'}</label>
                            {sbiAliases.map((r, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <input className={inp} style={{ borderRadius: '4px' }} placeholder="ST" value={r.from} onChange={(e) => setSbi({ sbiAliases: sbiAliases.map((x, j) => j === i ? { ...x, from: e.target.value } : x) })} />
                                <span className="text-[10px] font-bold text-slate-400 shrink-0">{th ? 'คือ' : 'is'}</span>
                                <input className={inp} style={{ borderRadius: '4px' }} placeholder="PC" value={r.to} onChange={(e) => setSbi({ sbiAliases: sbiAliases.map((x, j) => j === i ? { ...x, to: e.target.value } : x) })} />
                                <button type="button" className="text-xs font-bold text-rose-600 hover:text-rose-700 shrink-0 cursor-pointer" onClick={() => setSbi({ sbiAliases: sbiAliases.filter((_, j) => j !== i) })}>{th ? 'ลบ' : 'Delete'}</button>
                              </div>
                            ))}
                            <button type="button" className="self-start h-8 px-3 border border-dashed border-slate-300 text-xs font-bold text-blue-600 hover:bg-blue-50 cursor-pointer" style={{ borderRadius: '4px' }} onClick={() => setSbi({ sbiAliases: [...sbiAliases, { from: '', to: '' }] })}>+ {th ? 'เพิ่มแถว' : 'Add row'}</button>
                          </div>
                          <div className="flex flex-col gap-1.5">
                            <label className={lbl}>{th ? 'หน่วยที่ต้องแปลง (1 หน่วยเท่ากับกี่หน่วยที่ใช้เปรียบเทียบ)' : 'Units to convert (how many compare-units in 1 unit)'}</label>
                            {sbiConv.map((r, i) => (
                              <div key={i} className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-slate-400 shrink-0">1</span>
                                <input className={inp} style={{ borderRadius: '4px' }} placeholder="DZ" value={r.unit} onChange={(e) => setSbi({ sbiConv: sbiConv.map((x, j) => j === i ? { ...x, unit: e.target.value } : x) })} />
                                <span className="text-[10px] font-bold text-slate-400 shrink-0">=</span>
                                <input type="number" className={inp} style={{ borderRadius: '4px' }} placeholder="12" value={r.factor} onChange={(e) => setSbi({ sbiConv: sbiConv.map((x, j) => j === i ? { ...x, factor: Number(e.target.value) } : x) })} />
                                <span className="text-[10px] font-bold text-slate-500 shrink-0">{sbiBase || 'PC'}</span>
                                <button type="button" className="text-xs font-bold text-rose-600 hover:text-rose-700 shrink-0 cursor-pointer" onClick={() => setSbi({ sbiConv: sbiConv.filter((_, j) => j !== i) })}>{th ? 'ลบ' : 'Delete'}</button>
                              </div>
                            ))}
                            <button type="button" className="self-start h-8 px-3 border border-dashed border-slate-300 text-xs font-bold text-blue-600 hover:bg-blue-50 cursor-pointer" style={{ borderRadius: '4px' }} onClick={() => setSbi({ sbiConv: [...sbiConv, { unit: '', factor: 1 }] })}>+ {th ? 'เพิ่มแถว' : 'Add row'}</button>
                          </div>
                          <span className="text-[10px] font-medium text-slate-400 leading-snug">{th ? 'หน่วยที่ไม่ได้ใส่ไว้ที่นี่ ระบบจะไม่เดาว่าเท่ากับ 1 · ถ้าสองเอกสารใช้หน่วยเดียวกันอยู่แล้ว ระบบเทียบตัวเลขได้เลย ไม่ต้องแปลง · ถ้าในเอกสารเขียนอัตราแปลงไว้เอง เช่น (1 CAR = 6 DZ) ระบบจะใช้ค่านั้นก่อนตารางนี้เสมอ' : 'Units not listed here are never guessed as 1 · If both sides already use the same unit, numbers are compared directly · If the document prints a conversion, e.g. (1 CAR = 6 DZ), that value is always used first'}</span>
                        </div>

                        <div className="flex flex-col gap-3">
                          <div className="flex flex-col gap-1.5">
                            <span className={sec}>{th ? '4. ยอมให้ยอดรวมต่างกันได้ไม่เกิน' : '4. Allow the totals to differ by up to'}</span>
                            <input type="number" min={0} className={inp} style={{ borderRadius: '4px' }} value={drawerVal.sbiTolerance ?? 0} onChange={(e) => setSbi({ sbiTolerance: Number(e.target.value) })} />
                          </div>

                          {/* sub-option of step 4: optional column pickers, folded away until needed */}
                          <details className="group ml-3 pl-4 border-l-2 border-slate-200">
                            <summary className="flex items-center gap-1.5 cursor-pointer select-none list-none text-xs font-black text-slate-700 [&::-webkit-details-marker]:hidden">
                              <ChevronRight size={14} className="text-slate-400 transition-transform group-open:rotate-90" />
                              {th ? 'ตั้งค่าเพิ่มเติม (ไม่ต้องตั้งก็ได้)' : 'More settings (optional)'}
                              {advanced.filter((f) => drawerVal[f.key]).length > 0 && (
                                <span className="ml-1 text-[10px] font-bold text-[#1f5df9] bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded">
                                  {th ? `ตั้งไว้ ${advanced.filter((f) => drawerVal[f.key]).length} ช่อง` : `${advanced.filter((f) => drawerVal[f.key]).length} set`}
                                </span>
                              )}
                            </summary>
                            <div className="flex flex-col gap-3 mt-3">
                              {advanced.map((f) => (
                                <div key={f.key} className="flex flex-col gap-1">
                                  <label className={lbl}>{th ? f.label : f.labelEn}</label>
                                  <select className={inp} style={{ borderRadius: '4px' }} value={drawerVal[f.key] || ''} onChange={(e) => setSbi({ [f.key]: e.target.value })}>
                                    {autoOpts}
                                    {sbiOpts(f.key.endsWith('Ref') || f.key === 'sbiConvCol' ? openDrawerInfo.docType : sbiMainDoc, drawerVal[f.key] || '').map((o) => <option key={o} value={o}>{o}</option>)}
                                  </select>
                                </div>
                              ))}
                            </div>
                          </details>
                        </div>
                      </div>
                    );
                  }

                  default:
                    return null;
                }
              })()}
            </div>

            {/* Footer */}
            <div className="border-t border-slate-100 p-5 bg-slate-50 flex items-center justify-end gap-2.5">
              <button
                type="button"
                className="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-100 text-[#010136]/70 hover:text-[#010136] font-bold text-xs cursor-pointer transition-colors shadow-sm"
                style={{ borderRadius: '4px' }}
                onClick={() => setOpenDrawerInfo(null)}
              >
                {language === 'TH' ? 'ยกเลิก' : 'Cancel'}
              </button>
              <button
                type="button"
                className="px-5 py-2 hover:opacity-90 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
                style={{ 
                  borderRadius: '4px',
                  backgroundColor: '#1f5df9'
                }}
                onClick={() => {
                  const drawerVal = editFormData?.values[openDrawerInfo.colIdx];
                  const colIdx = openDrawerInfo.colIdx;
                  const existingSnapshot = activeRule.combineSnapshots?.[colIdx];

                  if (drawerVal?.combineFromPrevFlow) {
                    // A merged document column is a table-wide decision, not per-field, so it
                    // always syncs to every row. Remember each row's prior cell (only once, the
                    // first time this column turns on) so turning it back off can restore it.
                    const combineDocTypes = drawerVal.combineDocTypes || [];
                    const snapshot: Record<string, any> = existingSnapshot ? { ...existingSnapshot } : {};
                    const newParts = activeRule.parts.map((part: any) => ({
                      ...part,
                      rows: part.rows.map((row: any) => {
                        if (row.id === openDrawerInfo.rowId) return row;
                        if (!existingSnapshot) {
                          snapshot[row.id] = row.values[colIdx];
                        }
                        const newValues = row.values.map((v: any, idx: number) => ({
                          ...v,
                          isMain: idx === colIdx,
                          type: idx === colIdx ? '' : v.type,
                          combineFromPrevFlow: idx === colIdx ? true : v.combineFromPrevFlow,
                          combineDocTypes: idx === colIdx ? combineDocTypes : v.combineDocTypes
                        }));
                        return { ...row, values: newValues };
                      })
                    }));
                    setActiveRule({
                      ...activeRule,
                      parts: newParts,
                      combineSnapshots: { ...(activeRule.combineSnapshots || {}), [colIdx]: snapshot }
                    });
                    setToastMessage(language === 'TH' ? 'ใช้การตั้งค่านี้กับทุกฟิลด์แล้ว' : 'Applied this setting to every field');
                  } else if (existingSnapshot) {
                    // Turned off combine for this column: put every other row's cell back the way it was.
                    const newParts = activeRule.parts.map((part: any) => ({
                      ...part,
                      rows: part.rows.map((row: any) => {
                        if (row.id === openDrawerInfo.rowId || !(row.id in existingSnapshot)) return row;
                        const newValues = [...row.values];
                        newValues[colIdx] = existingSnapshot[row.id];
                        return { ...row, values: newValues };
                      })
                    }));
                    const remainingSnapshots = { ...activeRule.combineSnapshots };
                    delete remainingSnapshots[colIdx];
                    setActiveRule({ ...activeRule, parts: newParts, combineSnapshots: remainingSnapshots });
                    setToastMessage(language === 'TH' ? 'ยกเลิกการรวมข้อมูล คืนค่าฟิลด์อื่นแล้ว' : 'Combine turned off — other fields restored');
                  } else {
                    setToastMessage(language === 'TH' ? 'บันทึกการตั้งค่าลงตารางแล้ว' : 'Comparison settings saved');
                  }
                  setOpenDrawerInfo(null);
                }}
              >
                <Check size={14} />
                <span>{language === 'TH' ? 'บันทึก' : 'Save'}</span>
              </button>
            </div>
          </div>
        </>,
        document.body
      )}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-[200] animate-in slide-in-from-bottom-5 fade-in duration-300">
          <div className="bg-slate-800 text-white px-4 py-3 rounded-xl shadow-lg font-bold text-sm tracking-tight flex items-center gap-2">
            <div className="w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Check size={14} />
            </div>
            {toastMessage}
          </div>
        </div>
      )}
    </div>
  );
};
