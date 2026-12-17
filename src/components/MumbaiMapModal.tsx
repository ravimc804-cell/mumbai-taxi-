import React, { useState } from 'react';
import { MapPin, Navigation, X } from 'lucide-react';
import { MUMBAI_EDGES, MUMBAI_NODES, NODE_BY_ID } from '../data/mumbaiMap';
import { MumbaiNode, MumbaiRegion } from '../types/game';

interface MumbaiMapModalProps {
  playerX: number;
  playerZ: number;
  playerLevel: number;
  activeRouteNodeIds?: string[];
  canFastTravel: boolean;
  onFastTravel: (nodeId: string) => void;
  onClose: () => void;
}

const REGION_COLOR: Record<MumbaiRegion, string> = {
  'South Mumbai': '#f5b800',
  'Central Mumbai': '#38bdf8',
  'Western Mumbai': '#22c55e',
  'Eastern Mumbai': '#f97316',
};

export const MumbaiMapModal: React.FC<MumbaiMapModalProps> = ({
  playerX,
  playerZ,
  playerLevel,
  activeRouteNodeIds,
  canFastTravel,
  onFastTravel,
  onClose,
}) => {
  const [selectedNode, setSelectedNode] = useState<MumbaiNode>(MUMBAI_NODES[1]);
  const [regionFilter, setRegionFilter] = useState<MumbaiRegion | 'All'>('All');

  // Map world coordinates (-300..360, -920..700) to SVG viewBox (0..660, 0..860)
  const toSvgX = (x: number) => ((x + 300) / 680) * 620 + 20;
  const toSvgY = (z: number) => ((z + 920) / 1640) * 820 + 20;

  return (
    <div className="fixed inset-0 z-30 bg-black/80 flex items-center justify-center p-3 md:p-6">
      <div className="w-full max-w-5xl h-[88vh] bg-[#12151d] border border-white/15 rounded-xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-white/10">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Mumbai Connected Road Network
            </h2>
            <p className="text-xs text-slate-400">
              South, Central, Western & Eastern Mumbai · Landmarks & GPS Corridors
            </p>
          </div>
          <div className="flex items-center gap-2">
            {(['All', 'South Mumbai', 'Central Mumbai', 'Western Mumbai', 'Eastern Mumbai'] as const).map(
              (r) => (
                <button
                  key={r}
                  onClick={() => setRegionFilter(r)}
                  className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer hidden md:inline-block ${
                    regionFilter === r
                      ? 'bg-[#f5b800] text-black font-bold'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {r.replace(' Mumbai', '')}
                </button>
              ),
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 grid md:grid-cols-12 overflow-hidden">
          {/* Interactive SVG Mumbai Road Network */}
          <div className="md:col-span-8 bg-[#0b1826] relative overflow-auto flex items-center justify-center p-3">
            <svg viewBox="0 0 660 860" className="w-full h-full max-h-[76vh]">
              {/* Arabian Sea Backdrop */}
              <rect x="0" y="0" width="660" height="860" fill="#091928" />

              {/* Mumbai Landmass Silhouette */}
              <path
                d="M 110 830 L 390 820 L 420 620 L 480 480 L 580 350 L 600 110 L 510 40 L 140 40 L 115 260 L 160 360 L 95 470 L 130 620 Z"
                fill="#171f2c"
                stroke="#253246"
                strokeWidth="2"
              />

              {/* Connected Roads */}
              {MUMBAI_EDGES.map((e, idx) => {
                const a = NODE_BY_ID[e.from];
                const b = NODE_BY_ID[e.to];
                if (!a || !b) return null;
                return (
                  <line
                    key={idx}
                    x1={toSvgX(a.x)}
                    y1={toSvgY(a.z)}
                    x2={toSvgX(b.x)}
                    y2={toSvgY(b.z)}
                    stroke={e.isBridge ? '#60a5fa' : '#475569'}
                    strokeWidth={e.lanes >= 6 ? 4 : 2.5}
                    strokeDasharray={e.isBridge ? '5 3' : undefined}
                  />
                );
              })}

              {/* Active GPS Route */}
              {activeRouteNodeIds && activeRouteNodeIds.length > 1 && (
                <polyline
                  fill="none"
                  stroke="#38bdf8"
                  strokeWidth="4.5"
                  points={activeRouteNodeIds
                    .map((id) => {
                      const n = NODE_BY_ID[id];
                      return n ? `${toSvgX(n.x)},${toSvgY(n.z)}` : '';
                    })
                    .join(' ')}
                />
              )}

              {/* District & Landmark Nodes */}
              {MUMBAI_NODES.map((n) => {
                const visible = regionFilter === 'All' || n.region === regionFilter;
                const unlocked = playerLevel >= n.unlockLevel;
                const isSelected = selectedNode.id === n.id;
                const cx = toSvgX(n.x);
                const cy = toSvgY(n.z);
                return (
                  <g
                    key={n.id}
                    onClick={() => setSelectedNode(n)}
                    style={{ cursor: 'pointer', opacity: visible ? 1 : 0.2 }}
                  >
                    <circle
                      cx={cx}
                      cy={cy}
                      r={n.isLandmark ? 7.5 : 5}
                      fill={unlocked ? REGION_COLOR[n.region] : '#475569'}
                      stroke={isSelected ? '#ffffff' : '#0f172a'}
                      strokeWidth={isSelected ? 2.5 : 1.5}
                    />
                    <text
                      x={cx + 9}
                      y={cy + 3}
                      fill={n.isLandmark ? '#fef08a' : '#cbd5e1'}
                      fontSize={n.isLandmark ? '11' : '9.5'}
                      fontWeight={n.isLandmark ? '700' : '500'}
                    >
                      {n.name}
                    </text>
                  </g>
                );
              })}

              {/* Player Current Position */}
              <g transform={`translate(${toSvgX(playerX)}, ${toSvgY(playerZ)})`}>
                <circle r="8" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
              </g>
            </svg>
          </div>

          {/* Right District Inspector */}
          <div className="md:col-span-4 border-l border-white/10 p-5 flex flex-col justify-between overflow-y-auto">
            <div className="space-y-4">
              <div>
                <div
                  className="text-xs font-semibold uppercase tracking-wider"
                  style={{ color: REGION_COLOR[selectedNode.region] }}
                >
                  {selectedNode.region}
                </div>
                <h3 className="font-display text-2xl font-bold text-white mt-0.5">
                  {selectedNode.name}
                </h3>
                <div className="text-sm text-slate-400">{selectedNode.nameHi}</div>
              </div>

              <p className="text-xs text-slate-300 leading-relaxed">{selectedNode.description}</p>

              <div className="bg-white/5 rounded-lg p-3 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Mission Unlock</span>
                  <span
                    className={`font-mono-num font-bold ${
                      playerLevel >= selectedNode.unlockLevel ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {playerLevel >= selectedNode.unlockLevel
                      ? 'Unlocked'
                      : `Level ${selectedNode.unlockLevel}`}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Landmark</span>
                  <span className="text-slate-200">{selectedNode.isLandmark ? 'Yes' : 'District Hub'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Petrol Pump</span>
                  <span className="text-slate-200">
                    {selectedNode.hasFuelStation ? 'Available' : 'Nearby'}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-white/10 space-y-2">
              {canFastTravel ? (
                <button
                  onClick={() => {
                    onFastTravel(selectedNode.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-lg bg-[#f5b800] hover:bg-[#ffca28] text-black font-bold text-xs cursor-pointer"
                >
                  <Navigation className="w-4 h-4" />
                  <span>Drive From {selectedNode.name}</span>
                </button>
              ) : (
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <MapPin className="w-4 h-4 text-sky-400 shrink-0" />
                  <span>Complete or cancel active ride to fast-travel between districts.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
