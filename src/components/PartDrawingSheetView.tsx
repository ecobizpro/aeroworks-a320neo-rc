import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Download,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  Ruler,
} from 'lucide-react';
import { CAD_COMPONENTS, CATEGORY_LABELS } from '../data/components';
import { Language } from '../types/cad';
import { Part2DDrawingSvg } from './Part2DDrawingSvg';
import {
  GearSubFocus,
  Part3DAngle,
  Part3DPreview,
  Part3DPreviewHandle,
  Part3DStyle,
} from './Part3DPreview';

interface PartDrawingSheetViewProps {
  lang: Language;
  selectedComponentId: string | null;
  onSelectComponent: (id: string) => void;
  onReturnTo3D: () => void;
}

export const PartDrawingSheetView: React.FC<PartDrawingSheetViewProps> = ({
  lang,
  selectedComponentId,
  onSelectComponent,
  onReturnTo3D,
}) => {
  const [showDimensions, setShowDimensions] = useState(true);
  const [showCenterlines, setShowCenterlines] = useState(true);
  const [expand3D, setExpand3D] = useState(false);
  const [part3DStyle, setPart3DStyle] = useState<Part3DStyle>('cad');
  const [part3DAngle, setPart3DAngle] = useState<Part3DAngle>('iso');
  const [angleTrigger, setAngleTrigger] = useState(0);
  const [autoSpin, setAutoSpin] = useState(false);
  const [showContext, setShowContext] = useState(false);
  const [gearFocus, setGearFocus] = useState<GearSubFocus>('all');
  const preview3DRef = useRef<Part3DPreviewHandle>(null);
  const frontSvgWrapRef = useRef<HTMLDivElement>(null);
  const topSvgWrapRef = useRef<HTMLDivElement>(null);
  const sideSvgWrapRef = useRef<HTMLDivElement>(null);

  const activeIdx = Math.max(
    0,
    CAD_COMPONENTS.findIndex((c) => c.id === selectedComponentId)
  );
  const comp = CAD_COMPONENTS[activeIdx] || CAD_COMPONENTS[0];
  const totalSheets = CAD_COMPONENTS.length;
  const sheetNo = String(activeIdx + 1).padStart(2, '0');

  useEffect(() => {
    setGearFocus('all');
  }, [comp.id]);

  const goPrev = () => {
    const prevIdx = (activeIdx - 1 + totalSheets) % totalSheets;
    onSelectComponent(CAD_COMPONENTS[prevIdx].id);
  };

  const goNext = () => {
    const nextIdx = (activeIdx + 1) % totalSheets;
    onSelectComponent(CAD_COMPONENTS[nextIdx].id);
  };

  const handleExportSheetHtml = () => {
    const img3d = preview3DRef.current?.captureDataUrl() || '';
    const frontSvg = frontSvgWrapRef.current?.innerHTML || '';
    const topSvg = topSvgWrapRef.current?.innerHTML || '';
    const sideSvg = sideSvgWrapRef.current?.innerHTML || '';

    const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Sheet ${sheetNo}/${totalSheets} - DWG-${comp.partCode} (${comp.nameEn})</title>
<style>
  @page { size: A3 landscape; margin: 10mm; }
  body { font-family: "Plus Jakarta Sans", Arial, sans-serif; margin: 16px; background: #f8fafc; color: #0f172a; }
  .sheet { max-width: 1180px; margin: 0 auto; background: #fff; border: 2px solid #0f172a; padding: 12px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .cell { border: 1px solid #cbd5e1; padding: 6px; background: #fff; }
  .label { font-size: 10px; font-weight: 700; letter-spacing: 0.05em; color: #475569; margin-bottom: 4px; text-transform: uppercase; }
  .img3d { width: 100%; height: 220px; object-fit: contain; background: #f8fafc; display: block; }
  table.titleblock { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11px; }
  table.titleblock td, table.titleblock th { border: 1px solid #0f172a; padding: 5px 8px; text-align: left; }
  table.titleblock th { background: #f1f5f9; font-size: 10px; text-transform: uppercase; color: #334155; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="grid">
      <div class="cell"><div class="label">Front View / Tampak Depan</div>${frontSvg}</div>
      <div class="cell"><div class="label">3D Isometric CAD View / Gambar 3D Part</div>${img3d ? `<img class="img3d" src="${img3d}" />` : ''}</div>
      <div class="cell"><div class="label">Top View / Tampak Atas</div>${topSvg}</div>
      <div class="cell"><div class="label">Side &amp; Section View / Tampak Samping</div>${sideSvg}</div>
    </div>
    <table class="titleblock">
      <tr>
        <th>Drawing No.</th><td><strong>DWG-${comp.partCode}</strong></td>
        <th>Part Name</th><td><strong>${comp.nameId} / ${comp.nameEn}</strong></td>
        <th>Sheet</th><td><strong>${sheetNo} OF ${totalSheets}</strong></td>
      </tr>
      <tr>
        <th>Material</th><td>${comp.materialEn}</td>
        <th>Mass / Density</th><td>${Math.round(comp.massKg * 1000)} g · ${comp.densityKgM3} kg/m³</td>
        <th>Units / Scale</th><td>MMGS · 1:36 RC</td>
      </tr>
      <tr>
        <th>Dimensions</th><td>${comp.dimensions}</td>
        <th>Engineering Notes</th><td colspan="3">${comp.descEn}</td>
      </tr>
    </table>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Sheet_${sheetNo}_${comp.partCode}_2D_3D.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const catLabel = lang === 'id' ? CATEGORY_LABELS[comp.category].id : CATEGORY_LABELS[comp.category].en;

  return (
    <div className="w-full h-full flex flex-col bg-slate-200/75 overflow-hidden">
      {/* Drawing Sheet Top Control Bar */}
      <div className="shrink-0 bg-white border-b border-slate-200 px-2.5 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
          <button
            onClick={goPrev}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
            title={lang === 'id' ? 'Sheet Sebelumnya' : 'Previous Sheet'}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="px-2 py-1 bg-slate-900 text-white rounded text-[11px] sm:text-xs font-mono-tabular font-semibold whitespace-nowrap shrink-0">
            <span className="sm:hidden">{sheetNo}/{totalSheets}</span>
            <span className="hidden sm:inline">SHEET {sheetNo} / {totalSheets}</span>
          </div>

          <button
            onClick={goNext}
            className="p-1.5 rounded border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer shrink-0"
            title={lang === 'id' ? 'Sheet Berikutnya' : 'Next Sheet'}
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <select
            value={comp.id}
            onChange={(e) => onSelectComponent(e.target.value)}
            className="ml-0.5 sm:ml-1 px-2 py-1 text-xs font-medium bg-white border border-slate-200 rounded text-slate-800 flex-1 min-w-0 max-w-full sm:max-w-[290px] cursor-pointer"
          >
            {CAD_COMPONENTS.map((c, idx) => (
              <option key={c.id} value={c.id}>
                {String(idx + 1).padStart(2, '0')}. {c.partCode} —{' '}
                {lang === 'id' ? c.nameId : c.nameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setExpand3D((e) => !e)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
              expand3D
                ? 'bg-sky-600 border-sky-700 text-white'
                : 'bg-sky-50 border-sky-300 text-sky-900 hover:bg-sky-100'
            }`}
          >
            {expand3D ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            {expand3D
              ? lang === 'id'
                ? 'Tampilkan 2D+3D'
                : 'Show 2D+3D'
              : lang === 'id'
                ? 'Fokus 3D Penuh'
                : 'Full 3D Focus'}
          </button>

          <button
            onClick={() => setShowDimensions((d) => !d)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              showDimensions
                ? 'bg-sky-50 border-sky-400 text-sky-800'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            {lang === 'id' ? 'Dimensi' : 'Dimensions'}
          </button>

          <button
            onClick={() => setShowCenterlines((c) => !c)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
              showCenterlines
                ? 'bg-rose-50 border-rose-300 text-rose-700'
                : 'bg-white border-slate-200 text-slate-600'
            }`}
          >
            <Crosshair className="w-3.5 h-3.5" />
            {lang === 'id' ? 'Garis Sumbu' : 'Centerlines'}
          </button>

          <button
            onClick={handleExportSheetHtml}
            className="flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-[11px] font-semibold text-emerald-900 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            {lang === 'id' ? `Simpan Sheet ${sheetNo}` : `Export Sheet ${sheetNo}`}
          </button>

          <button
            onClick={onReturnTo3D}
            className="px-2.5 py-1 rounded bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold cursor-pointer"
          >
            {lang === 'id' ? 'Perakitan 3D' : '3D Assembly'}
          </button>
        </div>
      </div>

      {/* Main A3 Landscape Engineering Sheet Canvas */}
      <div className="flex-1 overflow-auto p-2 sm:p-4">
        <div className="max-w-[1160px] mx-auto bg-white border-2 border-slate-900 shadow-md">
          {/* Top Coordinate Zone Ruler (1 - 6) */}
          <div className="hidden sm:grid grid-cols-6 border-b border-slate-900 bg-slate-50 text-[10px] font-mono-tabular font-semibold text-slate-600 text-center">
            {['1', '2', '3', '4', '5', '6'].map((col) => (
              <div key={col} className="py-0.5 border-r last:border-r-0 border-slate-300">
                {col}
              </div>
            ))}
          </div>

          <div className="flex">
            {/* Left Coordinate Zone Ruler (A - D) */}
            <div className="hidden sm:flex w-5 shrink-0 border-r border-slate-900 bg-slate-50 flex-col justify-around text-[10px] font-mono-tabular font-semibold text-slate-600 text-center">
              {['A', 'B', 'C', 'D'].map((row) => (
                <div key={row} className="py-4">
                  {row}
                </div>
              ))}
            </div>

            {/* Inner Drawing Area */}
            <div className="flex-1 p-2.5 flex flex-col gap-2.5">
              {/* 4 View Quadrants: 2D Front, 3D Isometric (or Expanded Full 3D), 2D Top, 2D Side/Section */}
              <div className={expand3D ? 'grid grid-cols-1 gap-2.5' : 'grid grid-cols-1 lg:grid-cols-2 gap-2.5'}>
                {/* Quadrant 1: FRONT VIEW (2D) */}
                {!expand3D && (
                  <div className="border border-slate-300 rounded-sm overflow-hidden flex flex-col bg-white">
                    <div className="px-2.5 py-1 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-wider text-slate-700 uppercase">
                        {lang === 'id' ? '1. Tampak Depan (2D Orthographic)' : '1. Front View (2D Orthographic)'}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-slate-500">
                        VIEW A-A
                      </span>
                    </div>
                    <div ref={frontSvgWrapRef} className="h-[225px] w-full">
                      <Part2DDrawingSvg
                        componentId={comp.id}
                        view="front"
                        showDimensions={showDimensions}
                        showCenterlines={showCenterlines}
                      />
                    </div>
                  </div>
                )}

                {/* Quadrant 2: 3D ISOMETRIC CAD VIEW (Live Interactive 3D Part) */}
                <div className="border border-slate-300 rounded-sm overflow-hidden flex flex-col bg-slate-50">
                  <div className="px-2 py-1 bg-slate-100 border-b border-slate-200 flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-[10px] font-bold tracking-wider text-slate-700 uppercase">
                      {lang === 'id' ? '2. Gambar 3D Part (Interaktif)' : '2. Interactive 3D Part View'}
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      <div className="flex items-center bg-white border border-slate-200 rounded p-0.5 gap-0.5">
                        {(
                          [
                            { id: 'iso', label: 'ISO' },
                            { id: 'front', label: lang === 'id' ? 'Dpn' : 'Fr' },
                            { id: 'side', label: lang === 'id' ? 'Smp' : 'Sd' },
                            { id: 'top', label: lang === 'id' ? 'Atas' : 'Top' },
                            { id: 'bottom', label: lang === 'id' ? 'Bwh' : 'Btm' },
                          ] as { id: Part3DAngle; label: string }[]
                        ).map((a) => (
                          <button
                            key={a.id}
                            onClick={() => {
                              setPart3DAngle(a.id);
                              setAngleTrigger((n) => n + 1);
                            }}
                            className={`px-1.5 py-0.5 text-[9.5px] font-semibold rounded cursor-pointer ${
                              part3DAngle === a.id
                                ? 'bg-slate-900 text-white'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center bg-white border border-slate-200 rounded p-0.5 gap-0.5">
                        {(
                          [
                            { id: 'cad', label: 'CAD' },
                            { id: 'composite', label: lang === 'id' ? 'Mat' : 'Comp' },
                            { id: 'xray', label: 'X-Ray' },
                          ] as { id: Part3DStyle; label: string }[]
                        ).map((st) => (
                          <button
                            key={st.id}
                            onClick={() => setPart3DStyle(st.id)}
                            className={`px-1.5 py-0.5 text-[9.5px] font-semibold rounded cursor-pointer ${
                              part3DStyle === st.id
                                ? 'bg-sky-600 text-white'
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                          >
                            {st.label}
                          </button>
                        ))}
                      </div>

                      <button
                        onClick={() => setShowContext((c) => !c)}
                        className={`px-1.5 py-0.5 text-[9.5px] font-semibold rounded border cursor-pointer ${
                          showContext
                            ? 'bg-amber-100 border-amber-400 text-amber-900'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                        title={lang === 'id' ? 'Tampilkan posisi pada rangka pesawat' : 'Show translucent aircraft context'}
                      >
                        {lang === 'id' ? 'Konteks' : 'Ghost'}
                      </button>

                      <button
                        onClick={() => setAutoSpin((s) => !s)}
                        className={`flex items-center gap-0.5 px-1.5 py-0.5 text-[9.5px] font-semibold rounded border cursor-pointer ${
                          autoSpin
                            ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                        title={lang === 'id' ? 'Putar otomatis' : 'Auto-rotate'}
                      >
                        <RotateCw className="w-2.5 h-2.5" />
                      </button>

                      <button
                        onClick={() => preview3DRef.current?.resetCamera()}
                        className="flex items-center gap-0.5 px-1.5 py-0.5 text-[9.5px] font-semibold rounded border border-slate-200 bg-white text-sky-700 hover:bg-sky-50 cursor-pointer"
                        title="Reset 3D"
                      >
                        <RotateCcw className="w-2.5 h-2.5" />
                      </button>

                      <button
                        onClick={() => setExpand3D((e) => !e)}
                        className="flex items-center gap-0.5 px-1.5 py-0.5 text-[9.5px] font-semibold rounded border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
                        title={expand3D ? (lang === 'id' ? 'Kecilkan' : 'Minimize') : (lang === 'id' ? 'Perbesar 3D' : 'Expand 3D')}
                      >
                        {expand3D ? <Minimize2 className="w-2.5 h-2.5" /> : <Maximize2 className="w-2.5 h-2.5" />}
                      </button>
                    </div>
                  </div>

                  {/* Landing Gear & Spoiler Sub-Focus Selectors */}
                  {comp.id === 'landing_gear' && (
                    <div className="px-2.5 py-1 bg-sky-50 border-b border-sky-200 flex items-center gap-1.5 text-[10px]">
                      <span className="font-semibold text-sky-900">
                        {lang === 'id' ? 'Fokus Detail Roda:' : 'Gear Focus:'}
                      </span>
                      {(
                        [
                          { id: 'all', label: lang === 'id' ? 'Semua (3 Roda)' : 'All Gear' },
                          { id: 'nose', label: lang === 'id' ? 'Roda Depan' : 'Nose Gear' },
                          { id: 'retract', label: lang === 'id' ? 'Motorizer Retract' : 'Retract Unit' },
                          { id: 'main', label: lang === 'id' ? 'Roda Utama' : 'Main Gear' },
                        ] as { id: GearSubFocus; label: string }[]
                      ).map((gf) => (
                        <button
                          key={gf.id}
                          onClick={() => setGearFocus(gf.id)}
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            gearFocus === gf.id
                              ? 'bg-sky-700 text-white'
                              : 'bg-white border border-sky-300 text-sky-800 hover:bg-sky-100'
                          }`}
                        >
                          {gf.label}
                        </button>
                      ))}
                    </div>
                  )}
                  {comp.id === 'spoilers' && (
                    <div className="px-2.5 py-1 bg-rose-50 border-b border-rose-200 flex items-center gap-1.5 text-[10px]">
                      <span className="font-semibold text-rose-900">
                        {lang === 'id' ? 'Fokus Detail Spoiler:' : 'Spoiler Focus:'}
                      </span>
                      {(
                        [
                          { id: 'all', label: lang === 'id' ? 'Kedua Sayap (10 Panel)' : 'Both Wings' },
                          { id: 'sp_wing', label: lang === 'id' ? 'Sayap Kiri (5 Panel)' : 'Left Wing (5 Panels)' },
                          { id: 'sp_mech', label: lang === 'id' ? 'Servo & Torque Rod' : 'Servo & Torque Rod' },
                        ] as { id: GearSubFocus; label: string }[]
                      ).map((sf) => (
                        <button
                          key={sf.id}
                          onClick={() => setGearFocus(sf.id)}
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            gearFocus === sf.id
                              ? 'bg-rose-700 text-white'
                              : 'bg-white border border-rose-300 text-rose-800 hover:bg-rose-100'
                          }`}
                        >
                          {sf.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {(comp.id === 'aileron_left' || comp.id === 'aileron_right') && (
                    <div className="px-2.5 py-1 bg-amber-50 border-b border-amber-200 flex items-center gap-1.5 text-[10px]">
                      <span className="font-semibold text-amber-900">
                        {lang === 'id' ? 'Fokus Detail Aileron:' : 'Aileron Focus:'}
                      </span>
                      {(
                        [
                          { id: 'all', label: lang === 'id' ? 'Seluruh Aileron' : 'Full Aileron' },
                          { id: 'ail_mech', label: lang === 'id' ? 'Servo & Linkage' : 'Servo & Linkage' },
                        ] as { id: GearSubFocus; label: string }[]
                      ).map((af) => (
                        <button
                          key={af.id}
                          onClick={() => setGearFocus(af.id)}
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            gearFocus === af.id
                              ? 'bg-amber-600 text-white'
                              : 'bg-white border border-amber-300 text-amber-900 hover:bg-amber-100'
                          }`}
                        >
                          {af.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {(comp.id === 'flap_left' || comp.id === 'flap_right') && (
                    <div className="px-2.5 py-1 bg-cyan-50 border-b border-cyan-200 flex items-center gap-1.5 text-[10px]">
                      <span className="font-semibold text-cyan-900">
                        {lang === 'id' ? 'Fokus Detail Flap:' : 'Flap Focus:'}
                      </span>
                      {(
                        [
                          { id: 'all', label: lang === 'id' ? 'Seluruh Flap' : 'Full Flap' },
                          { id: 'flap_mech', label: lang === 'id' ? 'Servo & Fowler Track' : 'Servo & Track' },
                        ] as { id: GearSubFocus; label: string }[]
                      ).map((ff) => (
                        <button
                          key={ff.id}
                          onClick={() => setGearFocus(ff.id)}
                          className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                            gearFocus === ff.id
                              ? 'bg-cyan-700 text-white'
                              : 'bg-white border border-cyan-300 text-cyan-900 hover:bg-cyan-100'
                          }`}
                        >
                          {ff.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className={`relative w-full transition-all ${expand3D ? 'h-[430px] sm:h-[520px]' : 'h-[225px]'}`}>
                    <Part3DPreview
                      ref={preview3DRef}
                      componentId={comp.id}
                      lang={lang}
                      viewStyle={part3DStyle}
                      angle={part3DAngle}
                      angleTrigger={angleTrigger}
                      autoSpin={autoSpin}
                      showContext={showContext}
                      gearFocus={
                        comp.id === 'landing_gear' ||
                        comp.id === 'spoilers' ||
                        comp.id === 'aileron_left' ||
                        comp.id === 'aileron_right' ||
                        comp.id === 'flap_left' ||
                        comp.id === 'flap_right'
                          ? gearFocus
                          : 'all'
                      }
                    />
                    <div className="absolute bottom-1.5 left-2 pointer-events-none px-1.5 py-0.5 rounded bg-white/90 border border-slate-200 text-[9px] font-mono-tabular text-slate-600">
                      {part3DAngle.toUpperCase()} 3D · {comp.partCode} · {lang === 'id' ? 'Geser putar · Scroll zoom' : 'Drag orbit · Scroll zoom'}
                    </div>
                  </div>
                </div>

                {/* Quadrant 3: TOP VIEW (2D) */}
                {!expand3D && (
                  <div className="border border-slate-300 rounded-sm overflow-hidden flex flex-col bg-white">
                    <div className="px-2.5 py-1 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-wider text-slate-700 uppercase">
                        {lang === 'id' ? '3. Tampak Atas (2D Planform)' : '3. Top View (2D Planform)'}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-slate-500">
                        PLAN B-B
                      </span>
                    </div>
                    <div ref={topSvgWrapRef} className="h-[225px] w-full">
                      <Part2DDrawingSvg
                        componentId={comp.id}
                        view="top"
                        showDimensions={showDimensions}
                        showCenterlines={showCenterlines}
                      />
                    </div>
                  </div>
                )}

                {/* Quadrant 4: SIDE / SECTION VIEW (2D) */}
                {!expand3D && (
                  <div className="border border-slate-300 rounded-sm overflow-hidden flex flex-col bg-white">
                    <div className="px-2.5 py-1 bg-slate-100 border-b border-slate-200 flex items-center justify-between">
                      <span className="text-[10px] font-bold tracking-wider text-slate-700 uppercase">
                        {lang === 'id' ? '4. Tampak Samping / Potongan (2D Section)' : '4. Side / Section View (2D)'}
                      </span>
                      <span className="text-[10px] font-mono-tabular text-slate-500">
                        SEC C-C
                      </span>
                    </div>
                    <div ref={sideSvgWrapRef} className="h-[225px] w-full">
                      <Part2DDrawingSvg
                        componentId={comp.id}
                        view="side"
                        showDimensions={showDimensions}
                        showCenterlines={showCenterlines}
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* SolidWorks / ISO 7200 Engineering Title Block */}
              <div className="border-2 border-slate-900 grid grid-cols-1 md:grid-cols-12 text-[11px]">
                {/* Notes & Description */}
                <div className="md:col-span-5 p-2.5 border-b md:border-b-0 md:border-r border-slate-900 flex flex-col justify-between gap-2">
                  <div>
                    <div className="text-[9px] font-bold uppercase tracking-wider text-slate-500">
                      {lang === 'id' ? 'CATATAN TEKNIS & SPESIFIKASI' : 'ENGINEERING NOTES & SPECIFICATION'}
                    </div>
                    <p className="text-[11px] text-slate-700 leading-snug mt-1">
                      {lang === 'id' ? comp.descId : comp.descEn}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono-tabular text-slate-500 pt-1 border-t border-slate-200">
                    <span>STD: ISO 2768-mK</span>
                    <span>SEC: {comp.sectionCode} ({comp.compositeType})</span>
                    <span>CAT: {catLabel}</span>
                  </div>
                </div>

                {/* Part Metadata Grid */}
                <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-900 grid grid-cols-2">
                  <div className="p-2 border-b border-r border-slate-300">
                    <div className="text-[9px] font-bold uppercase text-slate-500">MATERIAL</div>
                    <div className="font-semibold text-slate-900 mt-0.5 leading-tight">
                      {lang === 'id' ? comp.materialId : comp.materialEn}
                    </div>
                  </div>
                  <div className="p-2 border-b border-slate-300">
                    <div className="text-[9px] font-bold uppercase text-slate-500">
                      {lang === 'id' ? 'MASSA / DENSITAS' : 'MASS / DENSITY'}
                    </div>
                    <div className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                      {Math.round(comp.massKg * 1000)} g · {comp.densityKgM3} kg/m³
                    </div>
                  </div>
                  <div className="p-2 border-r border-slate-300">
                    <div className="text-[9px] font-bold uppercase text-slate-500">
                      {lang === 'id' ? 'DIMENSI UTAMA' : 'OVERALL SIZE'}
                    </div>
                    <div className="font-mono-tabular font-semibold text-slate-900 mt-0.5">
                      {comp.dimensions}
                    </div>
                  </div>
                  <div className="p-2 flex items-center justify-between">
                    <div>
                      <div className="text-[9px] font-bold uppercase text-slate-500">PROJECTION</div>
                      <div className="text-[10px] font-semibold text-slate-700">3rd Angle</div>
                    </div>
                    {/* Third-Angle Projection ISO Symbol */}
                    <svg width="46" height="22" viewBox="0 0 46 22" className="shrink-0">
                      <circle cx="11" cy="11" r="7" fill="none" stroke="#0f172a" strokeWidth="1.2" />
                      <circle cx="11" cy="11" r="3.5" fill="none" stroke="#0f172a" strokeWidth="1.2" />
                      <polygon points="24,6 40,3 40,19 24,16" fill="none" stroke="#0f172a" strokeWidth="1.2" />
                      <line x1="2" y1="11" x2="44" y2="11" stroke="#dc2626" strokeWidth="0.7" strokeDasharray="4 2" />
                    </svg>
                  </div>
                </div>

                {/* Drawing Number & Sheet Block */}
                <div className="md:col-span-3 flex flex-col justify-between bg-slate-50/60">
                  <div className="p-2 border-b border-slate-900">
                    <div className="text-[9px] font-bold uppercase text-slate-500">
                      AEROWORKS RC 1:36 TWINJET-40 EDF
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5 leading-tight">
                      {lang === 'id' ? comp.nameId : comp.nameEn}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 divide-x divide-slate-900">
                    <div className="p-2">
                      <div className="text-[9px] font-bold uppercase text-slate-500">DWG NO.</div>
                      <div className="font-mono-tabular font-bold text-slate-900 text-[11px]">
                        {comp.partCode}
                      </div>
                    </div>
                    <div className="p-2 bg-amber-50/70">
                      <div className="text-[9px] font-bold uppercase text-slate-500">SHEET</div>
                      <div className="font-mono-tabular font-bold text-slate-900 text-xs">
                        {sheetNo} OF {totalSheets}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Coordinate Zone Ruler (A - D) */}
            <div className="hidden sm:flex w-5 shrink-0 border-l border-slate-900 bg-slate-50 flex-col justify-around text-[10px] font-mono-tabular font-semibold text-slate-600 text-center">
              {['A', 'B', 'C', 'D'].map((row) => (
                <div key={row} className="py-4">
                  {row}
                </div>
              ))}
            </div>
          </div>

          {/* Bottom Coordinate Zone Ruler (1 - 6) */}
          <div className="hidden sm:grid grid-cols-6 border-t border-slate-900 bg-slate-50 text-[10px] font-mono-tabular font-semibold text-slate-600 text-center">
            {['1', '2', '3', '4', '5', '6'].map((col) => (
              <div key={col} className="py-0.5 border-r last:border-r-0 border-slate-300">
                {col}
              </div>
            ))}
          </div>
        </div>

        {/* Quick Sheet Strip (1 Sheet per Part — horizontally scrollable on phones) */}
        <div className="max-w-[1160px] mx-auto mt-3 flex flex-nowrap sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {CAD_COMPONENTS.map((c, idx) => {
            const active = c.id === comp.id;
            return (
              <button
                key={c.id}
                onClick={() => onSelectComponent(c.id)}
                className={`px-2 py-1 rounded text-[10px] font-mono-tabular border cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white border-slate-900 font-semibold'
                    : 'bg-white text-slate-600 border-slate-300 hover:bg-slate-100'
                }`}
                title={lang === 'id' ? c.nameId : c.nameEn}
              >
                S{String(idx + 1).padStart(2, '0')} · {c.partCode.replace('RC36-', '')}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
