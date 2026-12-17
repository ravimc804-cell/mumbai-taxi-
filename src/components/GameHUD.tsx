import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CloudRain,
  Fuel,
  Lightbulb,
  Map as MapIcon,
  Pause,
  Radio,
  Sun,
  UserCheck,
  Volume2,
  Wrench,
  X,
} from 'lucide-react';
import { getCareerTitle } from '../data/missions';
import { MUMBAI_EDGES, MUMBAI_NODES, NODE_BY_ID } from '../data/mumbaiMap';
import { TouchInputState } from '../engine/MumbaiSimEngine';
import {
  GameMode,
  GameSettings,
  HudSnapshot,
  MissionDefinition,
  RadioStationId,
  SaveGameData,
} from '../types/game';

interface GameHUDProps {
  hud: HudSnapshot;
  saveData: SaveGameData;
  gameMode: GameMode;
  settings: GameSettings;
  onAcceptMission: (m: MissionDefinition) => void;
  onCancelMission: () => void;
  onRefreshOffers: () => void;
  onCycleCamera: () => void;
  onCycleRadio: () => void;
  onToggleLights: () => void;
  onToggleWipers: () => void;
  onToggleLeftInd: () => void;
  onToggleRightInd: () => void;
  onHonk: () => void;
  onOpenPause: () => void;
  onOpenMap: () => void;
  onOpenGarage: () => void;
  onTouchInput: (input: Partial<TouchInputState>) => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  saveData,
  gameMode,
  settings,
  onAcceptMission,
  onCancelMission,
  onRefreshOffers,
  onCycleCamera,
  onCycleRadio,
  onToggleLights,
  onToggleWipers,
  onToggleLeftInd,
  onToggleRightInd,
  onHonk,
  onOpenPause,
  onOpenMap,
  onOpenGarage,
  onTouchInput,
}) => {
  const minimapRef = useRef<HTMLCanvasElement | null>(null);
  const [dispatchCollapsed, setDispatchCollapsed] = useState(false);
  const isHi = settings.language === 'hi';
  const tier = getCareerTitle(saveData.level);

  const radioLabel: Record<RadioStationId, string> = {
    off: 'FM OFF',
    mirchi: '93.5 FM',
    marine: '98.3 FM',
    monsoon: '104.8 FM',
  };

  const isTouchMode =
    settings.controlScheme === 'touch' ||
    (settings.controlScheme === 'auto' &&
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || window.innerWidth < 820));

  // Render crisp rotating GPS Minimap
  useEffect(() => {
    const canvas = minimapRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const size = 168;
    ctx.clearRect(0, 0, size, size);

    // Dark sea backdrop
    ctx.fillStyle = '#0c1a2a';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(size / 2, size / 2);
    // Rotate map so player heading points UP
    ctx.rotate(hud.playerHeading - Math.PI);

    const scale = 0.24; // meters to px
    const px = hud.playerX;
    const pz = hud.playerZ;

    // Draw Mumbai road edges
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const e of MUMBAI_EDGES) {
      const a = NODE_BY_ID[e.from];
      const b = NODE_BY_ID[e.to];
      if (!a || !b) continue;
      ctx.beginPath();
      ctx.moveTo((a.x - px) * scale, (a.z - pz) * scale);
      ctx.lineTo((b.x - px) * scale, (b.z - pz) * scale);
      ctx.stroke();
    }

    // Draw GPS active route
    if (hud.activeMission && hud.activeMission.currentRouteNodeIds.length > 0) {
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (const nid of hud.activeMission.currentRouteNodeIds) {
        const n = NODE_BY_ID[nid];
        if (!n) continue;
        ctx.lineTo((n.x - px) * scale, (n.z - pz) * scale);
      }
      ctx.stroke();
    }

    // Draw fuel station dots
    for (const n of MUMBAI_NODES) {
      if (n.hasFuelStation) {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc((n.x - px) * scale, (n.z - pz) * scale, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw 1.5x Surge Hotspot rings
    for (const sid of hud.surgeNodeIds) {
      const sn = NODE_BY_ID[sid];
      if (!sn) continue;
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc((sn.x - px) * scale, (sn.z - pz) * scale, 7.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw target pin
    if (hud.activeMission) {
      const targetId =
        hud.activeMission.phase === 'to_pickup'
          ? hud.activeMission.mission.pickupNodeId
          : hud.activeMission.mission.dropNodeId;
      const target = NODE_BY_ID[targetId];
      if (target) {
        ctx.fillStyle = hud.activeMission.phase === 'to_pickup' ? '#22c55e' : '#f5b800';
        ctx.beginPath();
        ctx.arc((target.x - px) * scale, (target.z - pz) * scale, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    // Draw waving Street-Hail Passenger marker
    if (hud.streetHailPrompt) {
      const hx = (hud.streetHailPrompt.x - px) * scale;
      const hz = (hud.streetHailPrompt.z - pz) * scale;
      ctx.fillStyle = '#06b6d4';
      ctx.beginPath();
      ctx.arc(hx, hz, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore();

    // Player taxi arrow at center
    ctx.fillStyle = '#f5b800';
    ctx.beginPath();
    ctx.moveTo(size / 2, size / 2 - 7);
    ctx.lineTo(size / 2 + 5, size / 2 + 6);
    ctx.lineTo(size / 2, size / 2 + 3);
    ctx.lineTo(size / 2 - 5, size / 2 + 6);
    ctx.closePath();
    ctx.fill();
  }, [hud]);

  const am = hud.activeMission;
  const distDisplay = am
    ? am.distanceRemainingM >= 1000
      ? `${(am.distanceRemainingM / 1000).toFixed(2)} km`
      : `${am.distanceRemainingM} m`
    : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 md:p-5">
      {/* TOP BAR ROW: Left Status Cluster + Right GPS Minimap */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Driver & Location Cluster */}
        <div className="pointer-events-auto flex flex-col gap-2 max-w-[340px]">
          <div className="bg-[#0e1016]/90 border border-white/10 rounded-lg px-3.5 py-2.5 shadow-lg">
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-sm">
                <span className="font-mono-num font-bold text-emerald-400 text-base">
                  ₹{saveData.moneyInr.toLocaleString('en-IN')}
                </span>
                <span className="text-slate-600">·</span>
                <span className="font-mono-num text-[#f5b800] font-semibold text-xs">
                  LVL {saveData.level}
                </span>
                <span className="text-slate-300 text-xs hidden sm:inline">
                  {isHi ? tier.titleHi : tier.title}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={onOpenGarage}
                  title="Taxi Garage"
                  className="p-1.5 rounded bg-white/5 hover:bg-white/15 text-amber-400 cursor-pointer"
                >
                  <Wrench className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onOpenMap}
                  title="Mumbai Map (M)"
                  className="p-1.5 rounded bg-white/5 hover:bg-white/15 text-sky-400 cursor-pointer"
                >
                  <MapIcon className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={onOpenPause}
                  title="Pause (Esc)"
                  className="p-1.5 rounded bg-white/5 hover:bg-white/15 text-slate-200 cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-300">
              <span className="font-semibold text-white truncate">
                {isHi ? hud.districtNameHi : hud.districtName}
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-mono-num text-slate-400">{hud.clockLabel}</span>
              <span className="text-slate-600">·</span>
              <span className="flex items-center gap-1 text-slate-300">
                {hud.weather === 'Sunny' ? (
                  <Sun className="w-3 h-3 text-amber-400" />
                ) : (
                  <CloudRain className="w-3 h-3 text-sky-400" />
                )}
                {hud.weather}
              </span>
            </div>
          </div>

          {/* Contextual Alert Banner */}
          {hud.wrongSide && (
            <div className="bg-red-950/95 border border-red-500 rounded-lg px-3 py-2 text-xs font-bold text-red-100 shadow-lg">
              {isHi
                ? 'गलत साइड! कृपया बाईं (सही) लेन में आएं'
                : 'WRONG SIDE! Please move back to the Left Lane'}
            </div>
          )}

          {hud.nearbySignalState && (
            <div className="bg-[#0e1016]/95 border border-white/15 rounded-lg px-3 py-2 flex items-center gap-3 w-fit shadow-lg">
              <div className="flex items-center gap-1.5 bg-black px-2 py-1 rounded border border-white/10">
                <span
                  className={`w-3 h-3 rounded-full ${
                    hud.nearbySignalState === 'red' ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : 'bg-red-950'
                  }`}
                />
                <span
                  className={`w-3 h-3 rounded-full ${
                    hud.nearbySignalState === 'amber'
                      ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                      : 'bg-amber-950'
                  }`}
                />
                <span
                  className={`w-3 h-3 rounded-full ${
                    hud.nearbySignalState === 'green'
                      ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                      : 'bg-emerald-950'
                  }`}
                />
              </div>
              <span className="text-xs font-semibold text-slate-200">
                {hud.nearbySignalState === 'green'
                  ? isHi
                    ? 'सिग्नल हरा है · चलें'
                    : 'SIGNAL GREEN · GO'
                  : hud.nearbySignalState === 'amber'
                    ? isHi
                      ? 'सिग्नल पीला · धीमे'
                      : 'SIGNAL AMBER · SLOW'
                    : isHi
                      ? 'सिग्नल लाल है · रुकें'
                      : 'SIGNAL RED · STOP'}
              </span>
            </div>
          )}

          {(hud.trafficAlert || hud.inPickupZone || hud.inDropZone || hud.nearFuelStation) && (
            <div className="bg-[#11151e]/95 border border-amber-400/40 rounded-lg px-3 py-2 text-xs font-medium text-amber-200">
              {hud.inPickupZone
                ? isHi
                  ? 'रुकें: यात्री टैक्सी में बैठ रहा है...'
                  : 'Stop in green zone to pick up passenger'
                : hud.inDropZone
                  ? isHi
                    ? 'रुकें: किराया लेने के लिए गंतव्य पर रुकें'
                    : 'Stop in yellow zone to complete drop-off'
                  : hud.nearFuelStation
                    ? isHi
                      ? 'पेट्रोल पंप: फुल टैंक के लिए धीमे रुकें'
                      : 'Petrol Pump: Slow to a stop to refuel'
                    : hud.trafficAlert}
            </div>
          )}

          {!hud.activeMission && hud.streetHailPrompt && hud.streetHailPrompt.distanceM < 75 && (
            <div className="bg-[#091c24]/95 border border-cyan-400/60 rounded-lg px-3 py-2 text-xs text-cyan-100 shadow-lg">
              <div className="flex items-center justify-between gap-2 font-bold">
                <span>
                  {isHi
                    ? `रास्ते में यात्री (${hud.streetHailPrompt.distanceM}m)`
                    : `Street Hail Nearby (${hud.streetHailPrompt.distanceM}m)`}
                </span>
                <span className="text-emerald-400 font-mono-num">
                  ₹{hud.streetHailPrompt.mission.baseFare}+
                  {hud.streetHailPrompt.isSurge ? ' · 1.5x' : ''}
                </span>
              </div>
              <div className="text-[11px] text-cyan-200/90 mt-0.5">
                {isHi
                  ? 'पिकअप के लिए हॉर्न (H) दबाएं या पास रुकें'
                  : 'Honk (H) or stop beside passenger to pick up'}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Live GPS Minimap */}
        <div className="pointer-events-auto bg-[#0e1016]/90 border border-white/10 rounded-lg p-2 shadow-lg flex flex-col items-center">
          <div className="relative w-[132px] h-[132px] md:w-[168px] md:h-[168px] rounded overflow-hidden border border-white/10">
            <canvas
              ref={minimapRef}
              width={168}
              height={168}
              onClick={onOpenMap}
              className="w-full h-full cursor-pointer"
            />
          </div>
          {am ? (
            <div className="mt-1.5 w-full max-w-[168px] text-[11px] leading-tight">
              <div className="flex items-center justify-between text-sky-400 font-semibold font-mono-num">
                <span>{distDisplay}</span>
                <span>ETA {am.etaSec}s</span>
              </div>
              <div className="text-slate-200 truncate mt-0.5">
                {isHi ? am.nextTurnInstructionHi : am.nextTurnInstruction}
              </div>
            </div>
          ) : (
            <div className="mt-1 text-[11px] text-slate-400 flex items-center justify-between w-full px-0.5">
              <span>{gameMode === 'freeroam' ? 'Free Roam' : 'GPS Ready'}</span>
              <span className="text-slate-500">M Map</span>
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM ROW: Left Dispatch/Mission + Right Telemetry Speedometer */}
      <div className="flex items-end justify-between gap-3">
        {/* Bottom-Left Mission / Dispatch Card */}
        <div className="pointer-events-auto w-full max-w-[330px]">
          {am ? (
            <div className="bg-[#0e1016]/92 border border-white/10 rounded-lg p-3.5 shadow-lg">
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#f5b800]">
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>
                    {am.phase === 'to_pickup'
                      ? isHi
                        ? 'पिकअप की ओर'
                        : 'En Route to Pickup'
                      : isHi
                        ? 'यात्री सवार · मीटर चालू'
                        : 'Passenger Onboard · Meter Down'}
                  </span>
                </div>
                <button
                  onClick={onCancelMission}
                  title="Cancel Ride"
                  className="text-slate-400 hover:text-red-400 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="text-sm font-bold text-white truncate">
                {isHi ? am.mission.titleHi : am.mission.title}
              </div>
              <div className="text-xs text-slate-400 mt-0.5">
                {am.mission.passengerName} · {am.mission.passengerCategory}
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 text-xs pt-2 border-t border-white/10">
                <div>
                  <div className="text-slate-500 text-[10px]">METER</div>
                  <div className="font-mono-num font-bold text-emerald-400">
                    ₹{am.meterFareInr}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">COMFORT</div>
                  <div className="font-mono-num font-bold text-slate-100">
                    {Math.round(am.patience)}%
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-[10px]">
                    {am.mission.timeLimitSec ? 'TIME LEFT' : 'ELAPSED'}
                  </div>
                  <div
                    className={`font-mono-num font-bold ${
                      am.mission.timeLimitSec && am.mission.timeLimitSec - am.elapsedSec < 25
                        ? 'text-red-400'
                        : 'text-slate-100'
                    }`}
                  >
                    {am.mission.timeLimitSec
                      ? `${Math.max(0, Math.round(am.mission.timeLimitSec - am.elapsedSec))}s`
                      : `${Math.round(am.elapsedSec)}s`}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-[#0e1016]/90 border border-white/10 rounded-lg overflow-hidden shadow-lg">
              <div className="flex items-center justify-between px-3.5 py-2 border-b border-white/10">
                <span className="text-xs font-semibold text-slate-200">
                  {isHi ? 'यात्री कॉल (डिस्पैच)' : 'Passenger Dispatch'}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={onRefreshOffers}
                    className="text-[11px] text-sky-400 hover:text-sky-300 cursor-pointer"
                  >
                    {isHi ? 'नया खोजें' : 'Refresh'}
                  </button>
                  <button
                    onClick={() => setDispatchCollapsed((c) => !c)}
                    className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                  >
                    {dispatchCollapsed ? 'Show' : 'Hide'}
                  </button>
                </div>
              </div>
              {!dispatchCollapsed && (
                <div className="p-2 flex flex-col gap-1.5 max-h-[185px] overflow-y-auto">
                  {hud.availableOffers.map((offer) => {
                    const isSurge =
                      hud.surgeNodeIds.includes(offer.pickupNodeId) ||
                      hud.surgeNodeIds.includes(offer.dropNodeId);
                    const displayFare = isSurge
                      ? Math.round(offer.baseFare * 1.5)
                      : offer.baseFare;
                    return (
                      <button
                        key={offer.id}
                        onClick={() => onAcceptMission(offer)}
                        className="text-left px-2.5 py-2 rounded bg-white/5 hover:bg-[#f5b800]/15 border border-white/5 hover:border-[#f5b800]/40 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-white truncate">
                            {isHi ? offer.titleHi : offer.title}
                          </span>
                          <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0">
                            ₹{displayFare}+
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5 flex items-center justify-between">
                          <span>
                            {offer.passengerCategory} · {offer.missionType}
                          </span>
                          {isSurge ? (
                            <span className="text-orange-400 font-semibold">1.5x Surge</span>
                          ) : offer.isSignature ? (
                            <span className="text-[#f5b800] font-semibold">Signature</span>
                          ) : null}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom-Right Speedometer, Fuel & Quick Vehicle Controls */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {/* Quick Toggle Row */}
          <div className="flex items-center gap-1.5 bg-[#0e1016]/90 border border-white/10 rounded-lg px-2 py-1.5">
            <button
              onClick={onToggleLeftInd}
              className={`px-2 py-1 rounded text-xs font-bold cursor-pointer ${
                hud.leftIndicator ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
              }`}
              title="Left Indicator (Q)"
            >
              ◀
            </button>
            <button
              onClick={onToggleRightInd}
              className={`px-2 py-1 rounded text-xs font-bold cursor-pointer ${
                hud.rightIndicator ? 'bg-amber-500 text-black' : 'text-slate-400 hover:text-white'
              }`}
              title="Right Indicator (E)"
            >
              ▶
            </button>
            <button
              onClick={onToggleLights}
              className={`p-1.5 rounded cursor-pointer ${
                hud.headlightsOn ? 'bg-amber-400/20 text-amber-300' : 'text-slate-400 hover:text-white'
              }`}
              title="Headlights (L)"
            >
              <Lightbulb className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onToggleWipers}
              className={`p-1.5 rounded cursor-pointer ${
                hud.wipersOn ? 'bg-sky-400/20 text-sky-300' : 'text-slate-400 hover:text-white'
              }`}
              title="Wipers (V)"
            >
              <CloudRain className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onHonk}
              className="p-1.5 rounded text-slate-300 hover:bg-white/10 cursor-pointer"
              title="Horn (H)"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={onCycleRadio}
              className={`flex items-center gap-1 px-2 py-1 rounded text-xs cursor-pointer ${
                hud.radioStation !== 'off'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-white/5 text-slate-300 hover:bg-white/15'
              }`}
              title="Mumbai FM Radio (R)"
            >
              <Radio className="w-3.5 h-3.5" />
              <span className="text-[10px] font-mono-num">{radioLabel[hud.radioStation]}</span>
            </button>
            <button
              onClick={onCycleCamera}
              className="flex items-center gap-1 px-2 py-1 rounded text-xs text-slate-200 bg-white/5 hover:bg-white/15 cursor-pointer"
              title="Camera (C)"
            >
              <Camera className="w-3.5 h-3.5" />
              <span className="uppercase text-[10px]">{hud.cameraMode}</span>
            </button>
          </div>

          {/* Speedometer & Fuel Cluster */}
          <div className="bg-[#0e1016]/92 border border-white/10 rounded-lg px-4 py-2.5 shadow-lg flex items-center gap-4">
            <div className="text-right">
              <div className="flex items-baseline gap-1.5">
                <span className="font-display font-bold text-3xl md:text-4xl text-white font-mono-num leading-none">
                  {hud.speedKmh}
                </span>
                <span className="text-[11px] text-slate-400 font-semibold">KM/H</span>
              </div>
              <div className="mt-1 flex items-center justify-end gap-2 text-xs">
                <span className="text-slate-400">GEAR</span>
                <span className="font-mono-num font-bold text-[#f5b800]">{hud.gear}</span>
              </div>
            </div>

            <div className="h-10 w-px bg-white/10" />

            <div className="flex flex-col gap-1.5 min-w-[74px] text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1 text-slate-400">
                  <Fuel className="w-3 h-3 text-orange-400" />
                  <span>Fuel</span>
                </span>
                <span
                  className={`font-mono-num font-bold ${
                    hud.fuelPct < 20 ? 'text-red-400' : 'text-slate-200'
                  }`}
                >
                  {hud.fuelPct}%
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400">Body</span>
                <span
                  className={`font-mono-num font-bold ${
                    hud.healthPct < 45 ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {hud.healthPct}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile / Android Touch Controls Overlay */}
      {isTouchMode && (
        <div className="pointer-events-none fixed inset-x-0 bottom-28 px-4 flex items-center justify-between">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onPointerDown={() => onTouchInput({ steer: -1 })}
              onPointerUp={() => onTouchInput({ steer: 0 })}
              onPointerLeave={() => onTouchInput({ steer: 0 })}
              className="w-14 h-14 rounded-lg bg-[#0e1016]/85 border border-white/20 text-white font-bold text-xl active:bg-[#f5b800] active:text-black"
            >
              ◀
            </button>
            <button
              onPointerDown={() => onTouchInput({ steer: 1 })}
              onPointerUp={() => onTouchInput({ steer: 0 })}
              onPointerLeave={() => onTouchInput({ steer: 0 })}
              className="w-14 h-14 rounded-lg bg-[#0e1016]/85 border border-white/20 text-white font-bold text-xl active:bg-[#f5b800] active:text-black"
            >
              ▶
            </button>
          </div>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              onPointerDown={() => onTouchInput({ handbrake: true })}
              onPointerUp={() => onTouchInput({ handbrake: false })}
              onPointerLeave={() => onTouchInput({ handbrake: false })}
              className="w-12 h-12 rounded-lg bg-amber-600/80 border border-white/20 text-white text-xs font-bold"
            >
              PARK
            </button>
            <button
              onPointerDown={() => onTouchInput({ brake: 1 })}
              onPointerUp={() => onTouchInput({ brake: 0 })}
              onPointerLeave={() => onTouchInput({ brake: 0 })}
              className="w-14 h-14 rounded-lg bg-red-600/85 border border-white/20 text-white text-xs font-bold"
            >
              BRAKE
            </button>
            <button
              onPointerDown={() => onTouchInput({ throttle: 1 })}
              onPointerUp={() => onTouchInput({ throttle: 0 })}
              onPointerLeave={() => onTouchInput({ throttle: 0 })}
              className="w-14 h-16 rounded-lg bg-emerald-600/85 border border-white/20 text-white text-xs font-bold"
            >
              GAS
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
