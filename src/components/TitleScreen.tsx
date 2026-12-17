import React, { useEffect } from 'react';
import { Car, Compass, Map as MapIcon, Play, Settings, ShoppingBag, Wrench } from 'lucide-react';
import { getCareerTitle } from '../data/missions';
import { VEHICLE_BY_ID } from '../data/vehicles';
import { SaveGameData } from '../types/game';

interface TitleScreenProps {
  saveData: SaveGameData;
  hasExistingSave: boolean;
  onStartCareer: () => void;
  onStartFreeRoam: () => void;
  onOpenGarage: () => void;
  onOpenShowroom: () => void;
  onOpenMap: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  saveData,
  hasExistingSave,
  onStartCareer,
  onStartFreeRoam,
  onOpenGarage,
  onOpenShowroom,
  onOpenMap,
  onOpenSettings,
}) => {
  const tier = getCareerTitle(saveData.level);
  const activeVehicle = VEHICLE_BY_ID[saveData.activeVehicleId] || VEHICLE_BY_ID.premier_padmini;
  const isHi = saveData.settings.language === 'hi';

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onStartCareer();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onStartCareer]);

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-between p-6 md:p-10">
      {/* Subtle left-side contrast scrim so typography is crisp without hiding the live 3D Mumbai street */}
      <div
        className="absolute inset-y-0 left-0 w-full md:w-[540px] pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(10,12,16,0.92) 0%, rgba(10,12,16,0.72) 65%, rgba(10,12,16,0) 100%)',
        }}
      />

      {/* Top Brand Lockup & Main Menu Panel */}
      <div className="relative z-10 max-w-md pointer-events-auto my-auto">
        {/* Bespoke Inline SVG Title Lockup */}
        <div className="mb-5">
          <svg
            viewBox="0 0 380 86"
            className="w-full max-w-[340px] h-auto"
            role="img"
            aria-label="Mumbai Taxi Simulator 3D"
          >
            {/* Kaali-Peeli roof checker motif */}
            <rect x="0" y="6" width="84" height="8" rx="1" fill="#f5b800" />
            <rect x="14" y="6" width="12" height="8" fill="#141518" />
            <rect x="38" y="6" width="12" height="8" fill="#141518" />
            <rect x="62" y="6" width="12" height="8" fill="#141518" />
            <text
              x="96"
              y="14"
              fill="#f5b800"
              fontSize="12"
              fontWeight="700"
              letterSpacing="3"
              fontFamily="Chakra Petch, sans-serif"
            >
              MH-01 · OPEN WORLD 3D
            </text>
            <text
              x="0"
              y="54"
              fill="#f8fafc"
              fontSize="40"
              fontWeight="700"
              letterSpacing="1.5"
              fontFamily="Chakra Petch, sans-serif"
            >
              MUMBAI TAXI
            </text>
            <text
              x="2"
              y="76"
              fill="#cbd5e1"
              fontSize="14"
              fontWeight="500"
              letterSpacing="2.5"
              fontFamily="Plus Jakarta Sans, sans-serif"
            >
              {isHi ? 'मुंबई टैक्सी सिम्युलेटर · काली-पीली करियर' : 'KAALI PEELI SIMULATOR · CAREER EDITION'}
            </text>
          </svg>
        </div>

        {/* Clean Unboxed Career Status Line */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs md:text-sm text-slate-300 mb-6 pb-4 border-b border-white/10">
          <span className="font-semibold text-[#f5b800] font-mono-num">
            {isHi ? `स्तर ${saveData.level}` : `LVL ${saveData.level}`}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span>{isHi ? tier.titleHi : tier.title}</span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="font-mono-num text-emerald-400 font-semibold">
            ₹{saveData.moneyInr.toLocaleString('en-IN')}
          </span>
          <span aria-hidden="true" className="text-slate-600">·</span>
          <span className="text-slate-400 truncate max-w-[180px]">{activeVehicle.name}</span>
        </div>

        {/* Primary Menu Stack */}
        <div className="flex flex-col gap-2.5">
          <button
            onClick={onStartCareer}
            className="group flex items-center justify-between px-5 py-3.5 rounded-lg bg-[#f5b800] hover:bg-[#ffca28] text-[#101216] font-bold text-base transition-transform active:scale-[0.99] cursor-pointer shadow-lg"
          >
            <span className="flex items-center gap-3">
              <Play className="w-5 h-5 fill-current" />
              <span>
                {hasExistingSave && saveData.stats.totalRidesCompleted > 0
                  ? isHi
                    ? 'करियर जारी रखें'
                    : 'Continue Career'
                  : isHi
                    ? 'करियर शुरू करें'
                    : 'Start Career'}
              </span>
            </span>
            <span className="text-xs font-mono-num opacity-75">ENTER</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              onClick={onStartFreeRoam}
              className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#161922]/95 hover:bg-[#1f2430] border border-white/10 text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4 text-sky-400 shrink-0" />
              <span className="whitespace-nowrap">{isHi ? 'फ्री रोम' : 'Free Roam'}</span>
            </button>

            <button
              onClick={onOpenMap}
              className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#161922]/95 hover:bg-[#1f2430] border border-white/10 text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
            >
              <MapIcon className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="whitespace-nowrap">{isHi ? 'मुंबई मैप' : 'Mumbai Map'}</span>
            </button>

            <button
              onClick={onOpenGarage}
              className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#161922]/95 hover:bg-[#1f2430] border border-white/10 text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
            >
              <Wrench className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="whitespace-nowrap">{isHi ? 'टैक्सी गैराज' : 'Taxi Garage'}</span>
            </button>

            <button
              onClick={onOpenShowroom}
              className="flex items-center gap-2.5 px-4 py-3 rounded-lg bg-[#161922]/95 hover:bg-[#1f2430] border border-white/10 text-slate-100 text-sm font-semibold transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-orange-400 shrink-0" />
              <span className="whitespace-nowrap">{isHi ? 'शोरूम' : 'Showroom'}</span>
            </button>
          </div>

          <button
            onClick={onOpenSettings}
            className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-[#12141b]/90 hover:bg-[#1b1f29] border border-white/10 text-slate-300 text-sm font-medium transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Settings className="w-4 h-4 text-slate-400" />
              <span>{isHi ? 'सेटिंग्स और ग्राफिक्स' : 'Settings & Controls'}</span>
            </span>
            <span className="text-xs text-slate-500">
              {saveData.settings.graphics} · {isHi ? 'हिन्दी' : 'EN'}
            </span>
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
          <Car className="w-3.5 h-3.5 text-[#f5b800]" />
          <span>
            {isHi
              ? `गैराज में ${Object.keys(saveData.ownedVehicles).length}/10 टैक्सी · ${saveData.stats.totalRidesCompleted} सवारी पूरी`
              : `${Object.keys(saveData.ownedVehicles).length}/10 Taxis Owned · ${saveData.stats.totalRidesCompleted} Rides Completed`}
          </span>
        </div>
      </div>

      {/* Single flat control-hint line */}
      <div className="relative z-10 text-xs text-slate-400 tracking-wide">
        WASD / Arrows Drive · Space Handbrake · C Camera · H Horn · L Lights · V Wipers · M Map · Esc Pause
      </div>
    </div>
  );
};
