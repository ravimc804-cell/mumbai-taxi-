import React, { useState } from 'react';
import { Check, Fuel, PaintBucket, ShieldCheck, ShoppingBag, Wrench, X } from 'lucide-react';
import {
  INTERIOR_OPTIONS,
  PAINT_OPTIONS,
  RIM_OPTIONS,
  VEHICLE_BY_ID,
  VEHICLES,
} from '../data/vehicles';
import { SaveGameData, VehicleCategory } from '../types/game';

interface GarageShowroomModalProps {
  saveData: SaveGameData;
  initialTab: 'garage' | 'showroom';
  onClose: () => void;
  onSelectVehicle: (id: VehicleCategory) => void;
  onBuyVehicle: (id: VehicleCategory) => void;
  onSellVehicle: (id: VehicleCategory) => void;
  onUpgradeStat: (
    id: VehicleCategory,
    stat: 'engineLevel' | 'tyresLevel' | 'suspensionLevel' | 'fuelTankLevel',
    cost: number,
  ) => void;
  onCustomize: (
    id: VehicleCategory,
    field: 'paintId' | 'rimId' | 'interiorId',
    value: string,
    cost: number,
  ) => void;
  onRepairAndRefuel: (id: VehicleCategory, cost: number) => void;
}

export const GarageShowroomModal: React.FC<GarageShowroomModalProps> = ({
  saveData,
  initialTab,
  onClose,
  onSelectVehicle,
  onBuyVehicle,
  onSellVehicle,
  onUpgradeStat,
  onCustomize,
  onRepairAndRefuel,
}) => {
  const [tab, setTab] = useState<'garage' | 'showroom'>(initialTab);
  const [inspectId, setInspectId] = useState<VehicleCategory>(saveData.activeVehicleId);
  const isHi = saveData.settings.language === 'hi';

  const ownedList = VEHICLES.filter((v) => Boolean(saveData.ownedVehicles[v.id]));
  const showroomList = VEHICLES;

  const spec = VEHICLE_BY_ID[inspectId] || VEHICLES[0];
  const ownedState = saveData.ownedVehicles[inspectId];
  const isOwned = Boolean(ownedState);
  const isActive = saveData.activeVehicleId === inspectId;

  const repairCost = ownedState
    ? Math.round((100 - ownedState.health) * 28 + (100 - ownedState.fuel) * 18)
    : 0;

  return (
    <div className="fixed inset-0 z-30 bg-black/80 flex items-center justify-center p-3 md:p-6">
      <div className="w-full max-w-5xl h-[88vh] bg-[#12151d] border border-white/15 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-white/10">
          <div className="flex items-center gap-4">
            <h2 className="font-display text-xl font-bold text-white">
              {tab === 'garage'
                ? isHi
                  ? 'टैक्सी गैराज'
                  : 'Taxi Garage'
                : isHi
                  ? 'मुंबई टैक्सी शोरूम'
                  : 'Mumbai Taxi Showroom'}
            </h2>
            <div className="flex items-center gap-1 p-1 bg-white/5 rounded-lg">
              <button
                onClick={() => {
                  setTab('garage');
                  if (!saveData.ownedVehicles[inspectId]) setInspectId(saveData.activeVehicleId);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  tab === 'garage' ? 'bg-[#f5b800] text-black' : 'text-slate-300 hover:text-white'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                <span>Garage ({ownedList.length})</span>
              </button>
              <button
                onClick={() => setTab('showroom')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  tab === 'showroom' ? 'bg-[#f5b800] text-black' : 'text-slate-300 hover:text-white'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Showroom (10)</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-sm font-mono-num font-bold text-emerald-400">
              ₹{saveData.moneyInr.toLocaleString('en-IN')}
            </div>
            <div className="text-xs font-mono-num text-[#f5b800]">LVL {saveData.level}</div>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body Split */}
        <div className="flex-1 grid md:grid-cols-12 overflow-hidden">
          {/* Left Vehicle Roster */}
          <div className="md:col-span-5 border-r border-white/10 overflow-y-auto p-3 space-y-2">
            {(tab === 'garage' ? ownedList : showroomList).map((v) => {
              const owned = Boolean(saveData.ownedVehicles[v.id]);
              const selected = inspectId === v.id;
              const active = saveData.activeVehicleId === v.id;
              const locked = saveData.level < v.unlockLevel && !owned;
              return (
                <button
                  key={v.id}
                  onClick={() => setInspectId(v.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#f5b800]/15 border-[#f5b800]/60'
                      : 'bg-white/5 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white truncate">
                      {isHi ? v.nameHi : v.name}
                    </span>
                    {active ? (
                      <span className="text-[11px] font-bold text-[#f5b800] shrink-0">ACTIVE</span>
                    ) : owned ? (
                      <span className="text-[11px] font-semibold text-emerald-400 shrink-0">OWNED</span>
                    ) : locked ? (
                      <span className="text-[11px] text-red-400 font-mono-num shrink-0">
                        LVL {v.unlockLevel}
                      </span>
                    ) : (
                      <span className="text-xs font-mono-num text-amber-300 shrink-0">
                        ₹{v.price.toLocaleString('en-IN')}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5 flex items-center justify-between">
                    <span>{v.subtitle}</span>
                    <span className="font-mono-num text-[11px]">
                      {v.topSpeedKmh} km/h · {v.passengerCapacity}P
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Vehicle Details, Upgrades & Customization */}
          <div className="md:col-span-7 overflow-y-auto p-5 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <div className="text-xs text-[#f5b800] font-semibold uppercase tracking-wider">
                  {spec.isPremium ? 'Premium Showroom Class' : 'Mumbai Fleet Vehicle'}
                </div>
                <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                  {isHi ? spec.nameHi : spec.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1">{spec.subtitle}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {isOwned ? (
                  <>
                    {!isActive && (
                      <button
                        onClick={() => onSelectVehicle(spec.id)}
                        className="px-4 py-2 rounded-lg bg-[#f5b800] hover:bg-[#ffca28] text-black font-bold text-xs cursor-pointer"
                      >
                        Drive This Taxi
                      </button>
                    )}
                    {isActive && (
                      <span className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
                        <Check className="w-3.5 h-3.5" /> Selected
                      </span>
                    )}
                    {spec.id !== 'premier_padmini' && !isActive && (
                      <button
                        onClick={() => onSellVehicle(spec.id)}
                        className="px-3 py-2 rounded-lg bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-semibold cursor-pointer"
                      >
                        Sell (+₹{Math.round(spec.price * 0.65).toLocaleString('en-IN')})
                      </button>
                    )}
                  </>
                ) : (
                  <button
                    disabled={saveData.level < spec.unlockLevel || saveData.moneyInr < spec.price}
                    onClick={() => onBuyVehicle(spec.id)}
                    className={`px-5 py-2.5 rounded-lg font-bold text-xs cursor-pointer ${
                      saveData.level >= spec.unlockLevel && saveData.moneyInr >= spec.price
                        ? 'bg-[#f5b800] hover:bg-[#ffca28] text-black'
                        : 'bg-white/10 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {saveData.level < spec.unlockLevel
                      ? `Unlocks at Level ${spec.unlockLevel}`
                      : saveData.moneyInr < spec.price
                        ? `Need ₹${spec.price.toLocaleString('en-IN')}`
                        : `Buy Taxi · ₹${spec.price.toLocaleString('en-IN')}`}
                  </button>
                )}
              </div>
            </div>

            {/* Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="bg-white/5 rounded-lg p-3">
                <div className="text-slate-400">Top Speed</div>
                <div className="font-mono-num font-bold text-white text-base mt-0.5">
                  {spec.topSpeedKmh} km/h
                </div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="text-slate-400">Acceleration</div>
                <div className="font-mono-num font-bold text-white text-base mt-0.5">
                  {spec.acceleration.toFixed(1)} m/s²
                </div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="text-slate-400">Handling</div>
                <div className="font-mono-num font-bold text-white text-base mt-0.5">
                  {Math.round(spec.handling * 100)}%
                </div>
              </div>
              <div className="bg-white/5 rounded-lg p-3">
                <div className="text-slate-400">Seats</div>
                <div className="font-mono-num font-bold text-white text-base mt-0.5">
                  {spec.passengerCapacity} Pax
                </div>
              </div>
            </div>

            {/* Garage Maintenance, Performance Upgrades & Customizations (Owned Only) */}
            {ownedState && (
              <>
                <div className="bg-white/5 rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-5 text-xs">
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Body: <strong className="font-mono-num">{Math.round(ownedState.health)}%</strong>
                    </span>
                    <span className="flex items-center gap-1.5 text-slate-300">
                      <Fuel className="w-4 h-4 text-orange-400" />
                      Fuel: <strong className="font-mono-num">{Math.round(ownedState.fuel)}%</strong>
                    </span>
                  </div>
                  <button
                    disabled={repairCost <= 0 || saveData.moneyInr < repairCost}
                    onClick={() => onRepairAndRefuel(spec.id, repairCost)}
                    className={`px-3.5 py-1.5 rounded text-xs font-bold cursor-pointer ${
                      repairCost > 0 && saveData.moneyInr >= repairCost
                        ? 'bg-emerald-500 text-black hover:bg-emerald-400'
                        : 'bg-white/10 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {repairCost > 0 ? `Repair & Refuel (₹${repairCost})` : '100% Condition'}
                  </button>
                </div>

                {/* Mechanical Upgrades */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2.5">
                    Performance Upgrades
                  </h4>
                  <div className="grid sm:grid-cols-2 gap-2.5">
                    {(
                      [
                        ['engineLevel', 'Engine & Turbo', 4500],
                        ['tyresLevel', 'Monsoon Grip Tyres', 3200],
                        ['suspensionLevel', 'Mumbai Suspension', 3000],
                        ['fuelTankLevel', 'CNG / Fuel Capacity', 2600],
                      ] as const
                    ).map(([key, label, baseCost]) => {
                      const lvl = ownedState.upgrades[key];
                      const cost = baseCost * lvl;
                      const maxed = lvl >= 5;
                      return (
                        <div
                          key={key}
                          className="bg-white/5 border border-white/5 rounded-lg p-3 flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="text-xs font-semibold text-white">{label}</div>
                            <div className="text-[11px] font-mono-num text-[#f5b800] mt-0.5">
                              Level {lvl} / 5
                            </div>
                          </div>
                          <button
                            disabled={maxed || saveData.moneyInr < cost}
                            onClick={() => onUpgradeStat(spec.id, key, cost)}
                            className={`px-3 py-1.5 rounded text-xs font-bold cursor-pointer ${
                              maxed
                                ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                                : saveData.moneyInr >= cost
                                  ? 'bg-[#f5b800] text-black hover:bg-[#ffca28]'
                                  : 'bg-white/10 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {maxed ? 'MAX' : `₹${cost.toLocaleString('en-IN')}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Paint, Rims & Interior */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <PaintBucket className="w-3.5 h-3.5 text-[#f5b800]" />
                    <span>Paint, Wheels & Interior</span>
                  </h4>

                  <div>
                    <div className="text-xs text-slate-400 mb-1.5">Taxi Paint Livery</div>
                    <div className="flex flex-wrap gap-2">
                      {PAINT_OPTIONS.map((p) => {
                        const selected = ownedState.upgrades.paintId === p.id;
                        return (
                          <button
                            key={p.id}
                            disabled={!selected && saveData.moneyInr < p.price}
                            onClick={() => onCustomize(spec.id, 'paintId', p.id, selected ? 0 : p.price)}
                            className={`flex items-center gap-2 px-2.5 py-1.5 rounded border text-xs cursor-pointer ${
                              selected
                                ? 'border-[#f5b800] bg-[#f5b800]/15 text-white'
                                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                            }`}
                          >
                            <span
                              className="w-3.5 h-3.5 rounded-sm border border-white/20"
                              style={{
                                background: `linear-gradient(135deg, ${p.roof} 50%, ${p.primary} 50%)`,
                              }}
                            />
                            <span>{p.name}</span>
                            {!selected && p.price > 0 && (
                              <span className="font-mono-num text-[10px] text-amber-300">
                                ₹{p.price}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <div className="text-xs text-slate-400 mb-1.5">Wheel Rims</div>
                      <div className="flex flex-col gap-1.5">
                        {RIM_OPTIONS.map((r) => {
                          const selected = ownedState.upgrades.rimId === r.id;
                          return (
                            <button
                              key={r.id}
                              disabled={!selected && saveData.moneyInr < r.price}
                              onClick={() =>
                                onCustomize(spec.id, 'rimId', r.id, selected ? 0 : r.price)
                              }
                              className={`flex items-center justify-between px-2.5 py-1.5 rounded border text-xs cursor-pointer ${
                                selected
                                  ? 'border-[#f5b800] bg-[#f5b800]/15 text-white'
                                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                              }`}
                            >
                              <span>{r.name}</span>
                              <span className="font-mono-num text-[11px] text-amber-300">
                                {selected ? 'Active' : r.price === 0 ? 'Free' : `₹${r.price}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs text-slate-400 mb-1.5">Cabin Interior</div>
                      <div className="flex flex-col gap-1.5">
                        {INTERIOR_OPTIONS.map((intr) => {
                          const selected = ownedState.upgrades.interiorId === intr.id;
                          return (
                            <button
                              key={intr.id}
                              disabled={!selected && saveData.moneyInr < intr.price}
                              onClick={() =>
                                onCustomize(spec.id, 'interiorId', intr.id, selected ? 0 : intr.price)
                              }
                              className={`flex items-center justify-between px-2.5 py-1.5 rounded border text-xs cursor-pointer ${
                                selected
                                  ? 'border-[#f5b800] bg-[#f5b800]/15 text-white'
                                  : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                              }`}
                            >
                              <span>{intr.name}</span>
                              <span className="font-mono-num text-[11px] text-amber-300">
                                {selected ? 'Active' : intr.price === 0 ? 'Free' : `₹${intr.price}`}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
