import { Clock, Compass, Layers, MapPin, Navigation, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { BUILDINGS, BuildingInfo, FloorRoom, RouteResult } from '../data/officeMapData';

interface BuildingDrawerProps {
  building: BuildingInfo;
  isNight: boolean;
  routeOriginId: string;
  activeRoute: RouteResult | null;
  onChangeOrigin: (originId: string) => void;
  onNavigateToBuilding: (targetId: string) => void;
  onClearRoute: () => void;
  onClose: () => void;
}

export function BuildingDrawer({
  building,
  isNight,
  routeOriginId,
  activeRoute,
  onChangeOrigin,
  onNavigateToBuilding,
  onClearRoute,
  onClose,
}: BuildingDrawerProps) {
  const [selectedRoom, setSelectedRoom] = useState<FloorRoom | null>(
    building.rooms && building.rooms.length > 0 ? building.rooms[0] : null,
  );

  useEffect(() => {
    setSelectedRoom(building.rooms && building.rooms.length > 0 ? building.rooms[0] : null);
  }, [building.id, building.rooms]);

  const cardBg = isNight
    ? 'bg-slate-900/95 text-slate-100 border-slate-700/80'
    : 'bg-white/95 text-slate-900 border-slate-200/90';
  const mutedText = isNight ? 'text-slate-400' : 'text-slate-600';
  const subtleSurface = isNight
    ? 'bg-slate-800/80 border-slate-700'
    : 'bg-slate-50 border-slate-200';

  return (
    <section
      aria-label={`ข้อมูล ${building.name}`}
      className={`fixed bottom-4 right-4 z-30 w-[min(390px,calc(100vw-2rem))] max-h-[64vh] flex flex-col rounded-2xl border shadow-2xl transition-colors duration-200 ${cardBg}`}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 p-4 pb-3 border-b border-slate-200/70 dark:border-slate-700/70">
        <div className="min-w-0">
          <div className={`flex items-center gap-2 text-xs font-medium ${mutedText}`}>
            <span>{building.zoneLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{building.hours}</span>
          </div>
          <h3 className="font-display text-base font-bold leading-snug mt-1 text-balance">
            {building.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่างข้อมูลอาคาร"
          className={`shrink-0 p-2 rounded-lg transition-colors cursor-pointer ${
            isNight ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-100 text-slate-500'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="p-4 pt-3 overflow-y-auto map-scroll space-y-4">
        <p className={`text-sm leading-relaxed ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
          {building.summary}
        </p>

        {/* Interactive Floorplan / Building Room Selector */}
        {building.rooms && building.rooms.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold font-display">
              <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>แผนผังภายในอาคารแบบโต้ตอบได้</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {building.rooms.map((room) => {
                const active = selectedRoom?.id === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => setSelectedRoom(room)}
                    className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white shadow-sm'
                        : isNight
                          ? 'border-slate-700 bg-slate-800/70 text-slate-200 hover:border-slate-500'
                          : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-medium truncate ${
                        active ? 'text-blue-100' : mutedText
                      }`}
                    >
                      {room.floor}
                    </div>
                    <div className="font-display text-xs font-semibold mt-0.5 line-clamp-2">
                      {room.name}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedRoom && (
              <div className={`p-3 rounded-xl border text-xs space-y-1.5 ${subtleSurface}`}>
                <div className="font-display font-semibold text-sm">{selectedRoom.name}</div>
                <div className={`font-medium ${mutedText}`}>
                  {selectedRoom.department} · {selectedRoom.floor}
                </div>
                <p className={`leading-relaxed ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
                  {selectedRoom.description}
                </p>
                <div className={`pt-1 ${mutedText}`}>
                  บริการหลัก: {selectedRoom.services.join(' · ')}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Departments List when no sub-rooms or as summary */}
        {(!building.rooms || building.rooms.length === 0) && (
          <div className={`p-3 rounded-xl border space-y-1.5 ${subtleSurface}`}>
            <div className="font-display text-xs font-semibold flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>จุดสำคัญในบริเวณนี้</span>
            </div>
            <ul className="space-y-1 text-xs pl-1">
              {building.departments.map((dept) => (
                <li key={dept} className={isNight ? 'text-slate-300' : 'text-slate-700'}>
                  · {dept}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Interactive Wayfinding Section */}
        <div className={`p-3 rounded-xl border space-y-2.5 ${subtleSurface}`}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-xs font-semibold flex items-center gap-1.5">
              <Navigation className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>ระบบนำทางภายในสำนักงาน</span>
            </span>
            {activeRoute && (
              <button
                type="button"
                onClick={onClearRoute}
                className="text-[11px] font-medium text-rose-600 dark:text-rose-400 hover:underline cursor-pointer"
              >
                ล้างเส้นทาง
              </button>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="route-origin-select" className={`block text-xs ${mutedText}`}>
              จุดเริ่มต้น
            </label>
            <select
              id="route-origin-select"
              value={routeOriginId}
              onChange={(e) => onChangeOrigin(e.target.value)}
              className={`w-full rounded-lg border px-2.5 py-2 text-xs font-medium outline-none focus:ring-2 focus:ring-blue-500 ${
                isNight
                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              {BUILDINGS.filter((b) => b.id !== building.id).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.shortName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onNavigateToBuilding(building.id)}
            className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-display text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            <span>แสดงเส้นทางนำทาง 3 มิติมาที่นี่</span>
          </button>

          {activeRoute && (
            <div className="pt-1.5 space-y-2 border-t border-slate-200/70 dark:border-slate-700/70">
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span className="font-mono-tabular text-emerald-700 dark:text-emerald-400">
                  ระยะทาง ~{activeRoute.distanceMeters} เมตร
                </span>
                <span aria-hidden="true" className={mutedText}>
                  ·
                </span>
                <span className={`flex items-center gap-1 ${mutedText}`}>
                  <Clock className="w-3.5 h-3.5" />
                  เดินประมาณ {activeRoute.walkMinutes} นาที
                </span>
              </div>
              <ol className={`space-y-1 text-xs ${isNight ? 'text-slate-300' : 'text-slate-700'}`}>
                {activeRoute.steps.map((step, i) => (
                  <li key={i} className="leading-snug">
                    {i + 1}. {step}
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
