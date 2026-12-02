import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Download,
  Eye,
  EyeOff,
  MapPin,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Sunrise,
  Sunset,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BuildingDrawer } from './components/BuildingDrawer';
import { BUILDINGS, computeShortestRoute, RouteResult } from './data/officeMapData';
import { ProjectedLabel, SceneManager } from './three/SceneManager';
import { downloadSingleHtmlFile } from './utils/exportSingleHtml';

function formatThaiTime(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  const hh = String(h).padStart(2, '0');
  const mm = String(m === 60 ? 0 : m).padStart(2, '0');
  return `${hh}:${mm} น.`;
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const sceneManagerRef = useRef<SceneManager | null>(null);
  const labelDomRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const compassArrowRef = useRef<HTMLDivElement | null>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<number>(13.5);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [leftMenuOpen, setLeftMenuOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [routeOriginId, setRouteOriginId] = useState<string>('buddha-shrine');
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);

  const isNight = timeOfDay < 7.0 || timeOfDay >= 18.2;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isNight);
  }, [isNight]);

  const handleFrameLabels = useCallback((labels: ProjectedLabel[], azimuthDeg: number) => {
    for (const lbl of labels) {
      const el = labelDomRefs.current[lbl.id];
      if (!el) continue;
      if (!lbl.visible) {
        el.style.opacity = '0';
        el.style.pointerEvents = 'none';
      } else {
        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${lbl.x}px, ${lbl.y}px, 0) translate(-50%, -100%)`;
      }
    }
    if (compassArrowRef.current) {
      compassArrowRef.current.style.transform = `rotate(${-azimuthDeg}deg)`;
    }
  }, []);

  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const manager = new SceneManager(container, {
      onSelectBuilding: (id) => {
        setSelectedId(id);
      },
      onHoverBuilding: (id) => {
        setHoveredId(id);
      },
      onFrameLabels: handleFrameLabels,
      onContextError: () => setContextLost(true),
    });

    sceneManagerRef.current = manager;
    return () => {
      manager.dispose();
      sceneManagerRef.current = null;
    };
  }, [handleFrameLabels]);

  useEffect(() => {
    sceneManagerRef.current?.setTimeOfDay(timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    sceneManagerRef.current?.setSelectedBuilding(selectedId);
  }, [selectedId]);

  const selectAndFocus = useCallback((buildingId: string) => {
    setSelectedId(buildingId);
    sceneManagerRef.current?.focusBuilding(buildingId);
  }, []);

  const handleResetView = useCallback(() => {
    setSelectedId(null);
    setActiveRoute(null);
    sceneManagerRef.current?.setRoute(null);
    sceneManagerRef.current?.resetView();
  }, []);

  const handleNavigateToBuilding = useCallback(
    (targetId: string) => {
      const origin = routeOriginId === targetId ? 'buddha-shrine' : routeOriginId;
      if (origin === targetId) return;
      const route = computeShortestRoute(origin, targetId);
      if (route) {
        setActiveRoute(route);
        sceneManagerRef.current?.setRoute(route.points);
      }
    },
    [routeOriginId],
  );

  const handleOriginChange = useCallback(
    (newOriginId: string) => {
      setRouteOriginId(newOriginId);
      if (activeRoute && selectedId && newOriginId !== selectedId) {
        const route = computeShortestRoute(newOriginId, selectedId);
        if (route) {
          setActiveRoute(route);
          sceneManagerRef.current?.setRoute(route.points);
        }
      }
    },
    [activeRoute, selectedId],
  );

  const handleClearRoute = useCallback(() => {
    setActiveRoute(null);
    sceneManagerRef.current?.setRoute(null);
  }, []);

  const selectedBuilding = useMemo(
    () => BUILDINGS.find((b) => b.id === selectedId) ?? null,
    [selectedId],
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return BUILDINGS.filter((b) => {
      if (b.name.toLowerCase().includes(q) || b.shortName.toLowerCase().includes(q)) return true;
      if (b.departments.some((d) => d.toLowerCase().includes(q))) return true;
      if (
        b.rooms?.some(
          (r) =>
            r.name.toLowerCase().includes(q) ||
            r.department.toLowerCase().includes(q) ||
            r.services.some((s) => s.toLowerCase().includes(q)),
        )
      ) {
        return true;
      }
      return false;
    });
  }, [searchQuery]);

  const panelSurface = isNight
    ? 'bg-slate-900/92 text-slate-100 border-slate-700/80'
    : 'bg-white/92 text-slate-900 border-slate-200/90';

  const buttonNeutral = isNight
    ? 'bg-slate-800/90 hover:bg-slate-700 text-slate-100 border-slate-700'
    : 'bg-white hover:bg-slate-100 text-slate-800 border-slate-200';

  const timePresets = [
    { label: 'เช้า', hrs: 7.25, icon: Sunrise },
    { label: 'กลางวัน', hrs: 13.5, icon: Sun },
    { label: 'เย็น', hrs: 17.75, icon: Sunset },
    { label: 'กลางคืน', hrs: 20.5, icon: Moon },
  ];

  return (
    <main className="relative w-screen h-screen overflow-hidden">
      {/* Isolated WebGL Mount Container */}
      <div
        ref={canvasMountRef}
        className="absolute inset-0 w-full h-full"
        aria-label="แผนที่ 3 มิติ สำนักงานเขตพื้นที่การศึกษาประถมศึกษานครสวรรค์ เขต 1"
      />

      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/90 text-white p-6">
          <div className="max-w-md text-center space-y-3">
            <h2 className="font-display text-lg font-bold">ไม่สามารถแสดงผล WebGL ได้ในขณะนี้</h2>
            <p className="text-sm text-slate-300">
              กรุณารีเฟรชหน้าเว็บหรือตรวจสอบการเปิดใช้งานการเร่งความเร็วกราฟิกในเบราว์เซอร์
            </p>
          </div>
        </div>
      )}

      {/* Floating 3D Thai Building Labels */}
      {showLabels && (
        <div className="fixed inset-0 pointer-events-none z-10 overflow-hidden">
          {BUILDINGS.map((b) => {
            const isSelected = selectedId === b.id;
            const isHovered = hoveredId === b.id;
            return (
              <button
                key={b.id}
                ref={(el) => {
                  labelDomRefs.current[b.id] = el;
                }}
                type="button"
                onClick={() => selectAndFocus(b.id)}
                style={{ left: 0, top: 0 }}
                className={`absolute flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-display font-semibold whitespace-nowrap shadow-md transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-blue-600 text-white border-blue-400 shadow-lg z-20'
                    : isHovered
                      ? 'bg-amber-400 text-slate-950 border-amber-300 z-10'
                      : isNight
                        ? 'bg-slate-900/90 text-slate-100 border-slate-600 hover:bg-blue-600 hover:text-white'
                        : 'bg-white/95 text-slate-900 border-slate-200 hover:bg-blue-600 hover:text-white'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: isSelected ? '#FFFFFF' : b.accentColor }}
                />
                <span>{b.shortName}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Top Header Bar: Brand, Search & Actions */}
      <header className="fixed top-3 left-3 right-3 z-30 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div
          className={`pointer-events-auto flex items-center gap-3 px-4 py-2.5 rounded-2xl border shadow-lg ${panelSurface}`}
        >
          <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
            <Building2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-bold leading-tight truncate">
              สำนักงานเขตพื้นที่การศึกษาประถมศึกษานครสวรรค์ เขต 1
            </h1>
            <p
              className={`text-xs truncate ${isNight ? 'text-slate-400' : 'text-slate-600'}`}
            >
              แผนที่สำนักงาน 3 มิติโต้ตอบได้ · ถนนสวรรค์วิถี
            </p>
          </div>
        </div>

        {/* Search & Quick Toolbar */}
        <div className="pointer-events-auto flex items-center gap-2 flex-wrap">
          <div className="relative">
            <div
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border shadow-md ${panelSurface}`}
            >
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหาอาคาร กลุ่มงาน ห้อง..."
                aria-label="ค้นหาอาคารหรือกลุ่มงาน"
                className="w-44 sm:w-56 bg-transparent text-xs sm:text-sm outline-none placeholder:text-slate-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="ล้างคำค้นหา"
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {searchQuery.trim() && (
              <div
                className={`absolute left-0 right-0 mt-1.5 rounded-xl border shadow-xl max-h-64 overflow-y-auto map-scroll z-40 ${panelSurface}`}
              >
                {searchResults.length === 0 ? (
                  <div className="p-3 text-xs text-slate-500">
                    ไม่พบอาคารหรือหน่วยงานที่ตรงกับ "{searchQuery}"
                  </div>
                ) : (
                  searchResults.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        selectAndFocus(b.id);
                        setSearchQuery('');
                      }}
                      className={`w-full text-left px-3 py-2.5 border-b last:border-b-0 transition-colors cursor-pointer ${
                        isNight
                          ? 'border-slate-800 hover:bg-slate-800'
                          : 'border-slate-100 hover:bg-blue-50'
                      }`}
                    >
                      <div className="font-display text-xs font-semibold">{b.name}</div>
                      <div
                        className={`text-[11px] truncate mt-0.5 ${
                          isNight ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {b.zoneLabel} · {b.departments[0]}
                      </div>
                    </button>
                  ))
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-display font-medium shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${buttonNeutral}`}
          >
            {showLabels ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
            <span>{showLabels ? 'ซ่อนป้าย' : 'แสดงป้าย'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-display font-medium shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${buttonNeutral}`}
          >
            <RotateCcw className="w-4 h-4" />
            <span>มุมมองรวม</span>
          </button>

          <button
            type="button"
            onClick={downloadSingleHtmlFile}
            title="ดาวน์โหลดแผนที่ 3 มิตินี้เป็นไฟล์ HTML เดี่ยว"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-display font-semibold shadow-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>ส่งออก HTML</span>
          </button>
        </div>
      </header>

      {/* Left Sidebar Menu: Select Buildings */}
      <aside className="fixed top-20 left-3 z-20 flex items-start gap-2 pointer-events-none">
        {leftMenuOpen ? (
          <nav
            aria-label="เมนูเลือกอาคาร"
            className={`pointer-events-auto w-64 max-h-[calc(100vh-6.2rem)] flex flex-col rounded-2xl border shadow-xl overflow-hidden ${panelSurface}`}
          >
            <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-slate-200/70 dark:border-slate-700/70">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span className="font-display text-xs font-bold">เลือกดูอาคารและจุดสำคัญ</span>
              </div>
              <button
                type="button"
                onClick={() => setLeftMenuOpen(false)}
                aria-label="ย่อเมนูด้านซ้าย"
                className={`p-1 rounded-lg cursor-pointer ${
                  isNight ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
                }`}
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>

            <div className="p-2.5 space-y-1.5 overflow-y-auto map-scroll">
              {BUILDINGS.map((b) => {
                const active = selectedId === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => selectAndFocus(b.id)}
                    className={`w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                        : isNight
                          ? 'bg-slate-800/60 border-slate-700/70 text-slate-200 hover:bg-slate-800'
                          : 'bg-slate-50/90 border-slate-200/80 text-slate-800 hover:bg-blue-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: active ? '#FFFFFF' : b.accentColor }}
                      />
                      <span className="font-display text-xs font-semibold truncate">
                        {b.shortName}
                      </span>
                    </div>
                    <div
                      className={`text-[11px] pl-4.5 mt-0.5 truncate ${
                        active ? 'text-blue-100' : isNight ? 'text-slate-400' : 'text-slate-500'
                      }`}
                    >
                      {b.zoneLabel}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`px-3.5 py-2.5 border-t text-[11px] leading-snug ${
                isNight
                  ? 'border-slate-800 text-slate-400'
                  : 'border-slate-100 text-slate-500'
              }`}
            >
              ลากเมาส์เพื่อหมุน 360° · เลื่อนลูกกลิ้งเพื่อซูม · คลิกป้ายหรืออาคารเพื่อดูแผนผัง
            </div>
          </nav>
        ) : (
          <button
            type="button"
            onClick={() => setLeftMenuOpen(true)}
            className={`pointer-events-auto flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-display font-semibold shadow-lg cursor-pointer ${panelSurface}`}
          >
            <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>รายการอาคาร</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </aside>

      {/* Right Control Panel: Day / Night Time Slider & North Compass */}
      <aside className="fixed top-20 right-3 z-20 flex flex-col items-end gap-2.5 pointer-events-none">
        <div
          className={`pointer-events-auto w-56 rounded-2xl border p-3.5 shadow-xl space-y-3 ${panelSurface}`}
        >
          <div className="flex items-center justify-between">
            <span className="font-display text-xs font-bold flex items-center gap-1.5">
              {isNight ? (
                <Moon className="w-4 h-4 text-amber-300" />
              ) : (
                <Sun className="w-4 h-4 text-amber-500" />
              )}
              <span>ช่วงเวลา</span>
            </span>
            <span className="font-mono-tabular text-xs font-semibold text-blue-600 dark:text-blue-400">
              {formatThaiTime(timeOfDay)}
            </span>
          </div>

          <input
            type="range"
            min={6}
            max={22}
            step={0.25}
            value={timeOfDay}
            onChange={(e) => setTimeOfDay(parseFloat(e.target.value))}
            aria-label="แถบปรับเวลา กลางวันและกลางคืน"
            className="w-full accent-blue-600 cursor-pointer"
          />

          <div className="grid grid-cols-2 gap-1.5">
            {timePresets.map((preset) => {
              const Icon = preset.icon;
              const isCurrent = Math.abs(timeOfDay - preset.hrs) < 0.8;
              return (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => setTimeOfDay(preset.hrs)}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg border text-xs font-display font-medium transition-colors cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-600 text-white border-blue-500'
                      : buttonNeutral
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Live Compass */}
        <div
          className={`pointer-events-auto flex items-center gap-2.5 px-3 py-2 rounded-xl border shadow-md ${panelSurface}`}
          title="เข็มทิศชี้ทิศเหนือ (ถนนสวรรค์วิถี)"
        >
          <div
            ref={compassArrowRef}
            className="w-6 h-6 flex items-center justify-center text-rose-500 transition-transform duration-75"
          >
            <Compass className="w-5 h-5" />
          </div>
          <div className="text-[11px] leading-tight">
            <div className="font-display font-bold">ทิศเหนือ (N)</div>
            <div className={isNight ? 'text-slate-400' : 'text-slate-500'}>ถนนสวรรค์วิถี</div>
          </div>
        </div>
      </aside>

      {/* Selected Building Info & Interactive Floorplan & Wayfinding Drawer */}
      {selectedBuilding && (
        <BuildingDrawer
          building={selectedBuilding}
          isNight={isNight}
          routeOriginId={routeOriginId}
          activeRoute={activeRoute}
          onChangeOrigin={handleOriginChange}
          onNavigateToBuilding={handleNavigateToBuilding}
          onClearRoute={handleClearRoute}
          onClose={() => setSelectedId(null)}
        />
      )}
    </main>
  );
}
