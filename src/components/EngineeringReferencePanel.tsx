import React, { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, List } from 'lucide-react';
import {
  ENGINEERING_REFERENCES,
  NomenclatureSymbol,
} from '../data/engineeringReferences';
import { Language } from '../types/cad';
import { MathJaxFormula } from './MathJaxFormula';

interface EngineeringReferencePanelProps {
  lang: Language;
  nomenclature: NomenclatureSymbol[];
  refKeys?: string[];
  defaultOpen?: boolean;
}

export const EngineeringReferencePanel: React.FC<
  EngineeringReferencePanelProps
> = ({ lang, nomenclature, refKeys, defaultOpen = false }) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [tab, setTab] = useState<'literature' | 'nomenclature'>('literature');

  const refs = refKeys
    ? ENGINEERING_REFERENCES.filter((r) => refKeys.includes(r.key))
    : ENGINEERING_REFERENCES;

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <button
        type="button"
        onClick={() => setIsOpen((o) => !o)}
        className="w-full px-3.5 sm:px-4 py-2.5 bg-slate-100 hover:bg-slate-200/70 transition-colors flex items-center justify-between gap-2 text-left cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <BookOpen className="w-4 h-4 text-slate-700 shrink-0" />
          <span className="text-xs font-bold text-slate-900 truncate">
            {lang === 'id'
              ? 'Referensi Literatur Rekayasa & Nomenklatur Simbol (SI)'
              : 'Engineering Literature References & Nomenclature (SI)'}
          </span>
          <span className="hidden sm:inline-block text-[10px] font-mono-tabular font-semibold px-1.5 py-0.5 rounded bg-white border border-slate-300 text-slate-600 shrink-0">
            {refs.length} {lang === 'id' ? 'sumber' : 'refs'} · {nomenclature.length}{' '}
            {lang === 'id' ? 'simbol' : 'symbols'}
          </span>
        </div>
        {isOpen ? (
          <ChevronUp className="w-4 h-4 text-slate-500 shrink-0" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" />
        )}
      </button>

      {isOpen && (
        <div className="p-3 sm:p-4 space-y-3 border-t border-slate-200">
          {/* Sub-tabs: Literature vs Nomenclature */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setTab('literature')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold border flex items-center gap-1 cursor-pointer ${
                tab === 'literature'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              {lang === 'id' ? 'Daftar Pustaka / Standar' : 'Bibliography & Standards'}
            </button>
            <button
              type="button"
              onClick={() => setTab('nomenclature')}
              className={`px-2.5 py-1 rounded text-[11px] font-semibold border flex items-center gap-1 cursor-pointer ${
                tab === 'nomenclature'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <List className="w-3 h-3" />
              {lang === 'id' ? 'Notasi & Satuan (SI)' : 'Nomenclature & Units'}
            </button>
          </div>

          {tab === 'literature' ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {refs.map((r, idx) => (
                <div
                  key={r.key}
                  className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] space-y-1"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono-tabular font-bold text-slate-900">
                      [{idx + 1}] {r.shortTag}
                    </span>
                    <span className="text-[10px] font-mono-tabular text-slate-500 shrink-0">
                      {r.year}
                    </span>
                  </div>
                  <div className="text-slate-800 leading-snug">
                    {r.authors} <em>{r.title}</em>. {r.publisher}.
                  </div>
                  <div className="text-[10px] text-slate-500 leading-snug">
                    {lang === 'id' ? r.scopeId : r.scopeEn}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-[11px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-700 text-left">
                    <th className="py-1.5 px-2.5 border-b border-slate-200 font-bold">
                      {lang === 'id' ? 'Simbol' : 'Symbol'}
                    </th>
                    <th className="py-1.5 px-2.5 border-b border-slate-200 font-bold">
                      {lang === 'id' ? 'Definisi Rekayasa' : 'Engineering Definition'}
                    </th>
                    <th className="py-1.5 px-2.5 border-b border-slate-200 font-bold">
                      {lang === 'id' ? 'Satuan' : 'Unit'}
                    </th>
                    <th className="py-1.5 px-2.5 border-b border-slate-200 font-bold">
                      {lang === 'id' ? 'Rujukan' : 'Reference'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {nomenclature.map((row) => (
                    <tr key={row.symbolTex}>
                      <td className="py-1.5 px-2.5 whitespace-nowrap">
                        <MathJaxFormula
                          tex={row.symbolTex}
                          display={false}
                          className="text-xs text-slate-900"
                        />
                      </td>
                      <td className="py-1.5 px-2.5 text-slate-800">
                        {lang === 'id' ? row.nameId : row.nameEn}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                        {row.unit}
                      </td>
                      <td className="py-1.5 px-2.5 font-mono-tabular text-sky-700 whitespace-nowrap">
                        [{row.refTag}]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
