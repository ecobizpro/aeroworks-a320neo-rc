import React, { useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Search,
} from 'lucide-react';
import {
  CAD_COMPONENTS,
  CATEGORY_LABELS,
  COMPOSITE_BADGE_META,
} from '../data/components';
import { ComponentCategory, Language } from '../types/cad';

interface CadTreePanelProps {
  lang: Language;
  totalMassKg: number;
  selectedComponentId: string | null;
  hiddenComponentIds: Set<string>;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectComponent: (id: string) => void;
  onToggleVisibility: (id: string) => void;
  onShowAll: () => void;
}

const CATEGORY_ORDER: ComponentCategory[] = [
  'airframe',
  'wings',
  'empennage',
  'propulsion',
  'undercarriage',
];

export const CadTreePanel: React.FC<CadTreePanelProps> = ({
  lang,
  totalMassKg,
  selectedComponentId,
  hiddenComponentIds,
  collapsed,
  onToggleCollapse,
  onSelectComponent,
  onToggleVisibility,
  onShowAll,
}) => {
  const [query, setQuery] = useState('');
  const [openCategories, setOpenCategories] = useState<Record<ComponentCategory, boolean>>({
    airframe: true,
    wings: true,
    empennage: true,
    propulsion: true,
    undercarriage: true,
  });

  if (collapsed) {
    return (
      <aside className="hidden lg:flex w-10 shrink-0 bg-white border-r border-slate-200 flex-col items-center py-3">
        <button
          onClick={onToggleCollapse}
          title={lang === 'id' ? 'Buka Pohon CAD' : 'Expand CAD Tree'}
          className="p-1.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </aside>
    );
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = CAD_COMPONENTS.filter((c) => {
    if (!normalizedQuery) return true;
    return (
      c.nameEn.toLowerCase().includes(normalizedQuery) ||
      c.nameId.toLowerCase().includes(normalizedQuery) ||
      c.partCode.toLowerCase().includes(normalizedQuery) ||
      c.sectionCode.toLowerCase().includes(normalizedQuery) ||
      c.compositeType.toLowerCase().includes(normalizedQuery) ||
      c.materialEn.toLowerCase().includes(normalizedQuery)
    );
  });

  const toggleCat = (cat: ComponentCategory) => {
    setOpenCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <aside className="fixed lg:static inset-y-0 left-0 z-40 w-[86vw] max-w-[320px] lg:w-[290px] shrink-0 bg-white border-r border-slate-200 flex flex-col h-full overflow-hidden shadow-2xl lg:shadow-none">
      {/* SolidWorks Assembly Header */}
      <div className="px-3.5 py-3 border-b border-slate-200 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-bold text-slate-900 truncate">
            TwinJet40_RC_1_36_EDF.SLDASM
          </div>
          <div className="text-[11px] text-slate-500 font-mono-tabular mt-0.5">
            {CAD_COMPONENTS.length} sub-assemblies ·{' '}
            {Math.round(totalMassKg * 1000)} g
          </div>
        </div>
        <button
          onClick={onToggleCollapse}
          title={lang === 'id' ? 'Tutup Panel' : 'Collapse Panel'}
          className="p-1 rounded hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Input */}
      <div className="px-3 py-2.5 border-b border-slate-200 bg-slate-50/70">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              lang === 'id'
                ? 'Cari komponen atau material...'
                : 'Filter components or materials...'
            }
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-md text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
          />
        </div>
        {hiddenComponentIds.size > 0 && (
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
            <span>
              {hiddenComponentIds.size}{' '}
              {lang === 'id' ? 'komponen disembunyikan' : 'hidden'}
            </span>
            <button
              onClick={onShowAll}
              className="text-sky-600 hover:text-sky-700 font-medium cursor-pointer"
            >
              {lang === 'id' ? 'Tampilkan Semua' : 'Show All'}
            </button>
          </div>
        )}
      </div>

      {/* FeatureManager Tree */}
      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {CATEGORY_ORDER.map((cat) => {
          const items = filtered.filter((c) => c.category === cat);
          if (items.length === 0) return null;
          const isOpen = openCategories[cat];

          return (
            <div key={cat} className="mb-1">
              <button
                onClick={() => toggleCat(cat)}
                className="w-full flex items-center justify-between px-2 py-1.5 text-left rounded hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 truncate">
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  )}
                  <span className="truncate">
                    {lang === 'id'
                      ? CATEGORY_LABELS[cat].id
                      : CATEGORY_LABELS[cat].en}
                  </span>
                </span>
                <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0 ml-2">
                  {items.length}
                </span>
              </button>

              {isOpen && (
                <div className="mt-0.5 space-y-0.5 pl-2">
                  {items.map((comp) => {
                    const selected = selectedComponentId === comp.id;
                    const hidden = hiddenComponentIds.has(comp.id);
                    return (
                      <div
                        key={comp.id}
                        className={`group flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-md border transition-colors ${
                          selected
                            ? 'bg-amber-50 border-amber-400/80 text-slate-900'
                            : 'bg-transparent border-transparent hover:bg-slate-50 text-slate-700'
                        }`}
                      >
                        <button
                          onClick={() => onSelectComponent(comp.id)}
                          className="flex items-start gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <Box
                            className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${
                              selected ? 'text-amber-600' : 'text-slate-400'
                            }`}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-medium leading-snug truncate">
                              {lang === 'id' ? comp.nameId : comp.nameEn}
                            </div>
                            <div className="text-[10px] font-mono-tabular text-slate-400 truncate flex items-center gap-1.5">
                              <span
                                className="inline-block w-2 h-2 rounded-full shrink-0 border border-slate-300"
                                style={{
                                  backgroundColor:
                                    COMPOSITE_BADGE_META[comp.compositeType].hex,
                                }}
                                title={comp.compositeType}
                              />
                              <span>{comp.sectionCode}</span>
                              <span>·</span>
                              <span>{Math.round(comp.massKg * 1000)} g</span>
                            </div>
                          </div>
                        </button>
                        <button
                          onClick={() => onToggleVisibility(comp.id)}
                          title={
                            hidden
                              ? lang === 'id'
                                ? 'Tampilkan'
                                : 'Show'
                              : lang === 'id'
                              ? 'Sembunyikan'
                              : 'Hide'
                          }
                          className={`p-1 rounded hover:bg-slate-200/70 shrink-0 cursor-pointer ${
                            hidden
                              ? 'text-slate-300'
                              : 'text-slate-400 group-hover:text-slate-700'
                          }`}
                        >
                          {hidden ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </aside>
  );
};
