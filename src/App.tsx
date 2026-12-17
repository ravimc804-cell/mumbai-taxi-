/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { GameHUD } from './components/GameHUD';
import { GarageShowroomModal } from './components/GarageShowroomModal';
import { MumbaiMapModal } from './components/MumbaiMapModal';
import { MissionResultModal, PauseModal } from './components/PauseAndResultModals';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { getLevelFromXp } from './data/missions';
import { VEHICLE_BY_ID } from './data/vehicles';
import { MumbaiSimEngine, TouchInputState } from './engine/MumbaiSimEngine';
import {
  createDefaultVehicleState,
  hasExistingCareerSave,
  loadSaveGame,
  resetSaveGame,
  writeSaveGame,
} from './state/saveManager';
import {
  GameMode,
  GameSettings,
  HudSnapshot,
  MissionDefinition,
  MissionSummary,
  SaveGameData,
  VehicleCategory,
} from './types/game';

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  rpmRatio: 0,
  gear: 'N',
  fuelPct: 100,
  healthPct: 100,
  districtName: 'Gateway of India',
  districtNameHi: 'गेटवे ऑफ इंडिया',
  weather: 'Sunny',
  timeOfDay: 'Evening',
  clockLabel: '17:45',
  headlightsOn: false,
  wipersOn: false,
  leftIndicator: false,
  rightIndicator: false,
  handbrakeOn: false,
  cameraMode: 'chase',
  playerX: 35,
  playerZ: 625,
  playerHeading: 0,
  activeMission: null,
  availableOffers: [],
  nearFuelStation: false,
  inPickupZone: false,
  inDropZone: false,
  wrongSide: false,
  nearbySignalState: null,
  trafficAlert: null,
  radioStation: 'off',
  surgeNodeIds: [],
  streetHailPrompt: null,
};

type ActiveOverlay = 'none' | 'pause' | 'garage' | 'showroom' | 'map' | 'settings' | 'result';

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<MumbaiSimEngine | null>(null);

  const [saveData, setSaveData] = useState<SaveGameData>(() => loadSaveGame());
  const [hasSave] = useState<boolean>(() => hasExistingCareerSave());
  const [gameMode, setGameMode] = useState<GameMode>('menu');
  const [overlay, setOverlay] = useState<ActiveOverlay>('none');
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [lastMissionResult, setLastMissionResult] = useState<MissionSummary | null>(null);

  const saveRef = useRef(saveData);
  saveRef.current = saveData;

  const gameModeRef = useRef(gameMode);
  gameModeRef.current = gameMode;

  const updateAndPersistSave = useCallback((updater: (prev: SaveGameData) => SaveGameData) => {
    setSaveData((prev) => {
      const next = updater(prev);
      writeSaveGame(next);
      return next;
    });
  }, []);

  // Mount isolated Three.js engine once
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initialSave = saveRef.current;
    soundEngine.configure(
      initialSave.settings.audioEnabled,
      initialSave.settings.masterVolume,
      initialSave.settings.gpsVoiceEnabled,
      initialSave.settings.language,
    );

    const engine = new MumbaiSimEngine(
      mount,
      initialSave.settings,
      initialSave.activeVehicleId,
      initialSave.ownedVehicles[initialSave.activeVehicleId],
      initialSave.level,
      initialSave.xp,
      initialSave.completedSignatureIds,
      {
        onHudUpdate: (snapshot) => {
          setHud(snapshot);
        },
        onMissionComplete: (summary, distKm, hadCollision) => {
          updateAndPersistSave((prev) => {
            const newXp = prev.xp + summary.xpEarned;
            const newLevel = getLevelFromXp(newXp);
            const completedSigIds = prev.completedSignatureIds.includes(summary.missionId)
              ? prev.completedSignatureIds
              : summary.missionId.startsWith('sig_')
                ? [...prev.completedSignatureIds, summary.missionId]
                : prev.completedSignatureIds;

            const updatedGoals = prev.dailyGoals.map((dg) => {
              if (dg.id === 'dg_rides') return { ...dg, progress: dg.progress + 1 };
              if (dg.id === 'dg_safe' && !hadCollision) return { ...dg, progress: dg.progress + 1 };
              if (dg.id === 'dg_dist')
                return { ...dg, progress: Number((dg.progress + distKm).toFixed(2)) };
              return dg;
            });

            const nextSave: SaveGameData = {
              ...prev,
              moneyInr: prev.moneyInr + summary.totalEarned,
              xp: newXp,
              level: newLevel,
              completedSignatureIds: completedSigIds,
              missionHistory: [summary, ...prev.missionHistory].slice(0, 25),
              dailyGoals: updatedGoals,
              stats: {
                ...prev.stats,
                totalRidesCompleted: prev.stats.totalRidesCompleted + 1,
                totalEarningsInr: prev.stats.totalEarningsInr + summary.totalEarned,
                totalDistanceKm: prev.stats.totalDistanceKm + distKm,
                safeRidesStreak: hadCollision ? 0 : prev.stats.safeRidesStreak + 1,
                vipRidesCompleted:
                  prev.stats.vipRidesCompleted + (summary.passengerCategory === 'VIP' ? 1 : 0),
                monsoonRidesCompleted:
                  prev.stats.monsoonRidesCompleted + (summary.weatherNightBonus > 0 ? 1 : 0),
                highestFareInr: Math.max(prev.stats.highestFareInr, summary.totalEarned),
              },
            };
            engine.updateCareerProgress(
              newLevel,
              newXp,
              completedSigIds,
              nextSave.ownedVehicles[nextSave.activeVehicleId],
            );
            return nextSave;
          });
          setLastMissionResult(summary);
          setOverlay('result');
          engine.setPaused(true);
        },
        onRefuel: (costInr, newFuelPct) => {
          updateAndPersistSave((prev) => {
            const curVeh = prev.ownedVehicles[prev.activeVehicleId];
            return {
              ...prev,
              moneyInr: Math.max(0, prev.moneyInr - costInr),
              ownedVehicles: curVeh
                ? {
                    ...prev.ownedVehicles,
                    [prev.activeVehicleId]: { ...curVeh, fuel: newFuelPct },
                  }
                : prev.ownedVehicles,
            };
          });
        },
        onTrafficFine: (amountInr) => {
          updateAndPersistSave((prev) => ({
            ...prev,
            moneyInr: Math.max(0, prev.moneyInr - amountInr),
          }));
        },
        onPauseRequest: () => {
          if (gameModeRef.current === 'menu') return;
          setOverlay((curr) => {
            const next = curr === 'none' ? 'pause' : 'none';
            engine.setPaused(next !== 'none');
            return next;
          });
        },
        onMapRequest: () => {
          if (gameModeRef.current === 'menu') return;
          setOverlay((curr) => {
            const next = curr === 'map' ? 'none' : 'map';
            engine.setPaused(next !== 'none');
            return next;
          });
        },
      },
    );

    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [updateAndPersistSave]);

  const startPlay = useCallback((mode: 'career' | 'freeroam') => {
    setGameMode(mode);
    setOverlay('none');
    engineRef.current?.setGameMode(mode);
    engineRef.current?.setPaused(false);
    engineRef.current?.refreshMissionOffers();
  }, []);

  const openOverlay = useCallback((next: ActiveOverlay) => {
    setOverlay(next);
    engineRef.current?.setPaused(next !== 'none');
  }, []);

  const closeOverlay = useCallback(() => {
    setOverlay('none');
    engineRef.current?.setPaused(false);
  }, []);

  // Garage / Showroom Handlers
  const handleSelectVehicle = (id: VehicleCategory) => {
    updateAndPersistSave((prev) => {
      const next = { ...prev, activeVehicleId: id };
      engineRef.current?.spawnTaxi(id, next.ownedVehicles[id]);
      return next;
    });
  };

  const handleBuyVehicle = (id: VehicleCategory) => {
    const spec = VEHICLE_BY_ID[id];
    if (!spec) return;
    updateAndPersistSave((prev) => {
      if (prev.ownedVehicles[id] || prev.moneyInr < spec.price || prev.level < spec.unlockLevel) {
        return prev;
      }
      const newOwned = createDefaultVehicleState(id);
      const next: SaveGameData = {
        ...prev,
        moneyInr: prev.moneyInr - spec.price,
        activeVehicleId: id,
        ownedVehicles: { ...prev.ownedVehicles, [id]: newOwned },
      };
      engineRef.current?.spawnTaxi(id, newOwned);
      return next;
    });
  };

  const handleSellVehicle = (id: VehicleCategory) => {
    const spec = VEHICLE_BY_ID[id];
    if (!spec || id === 'premier_padmini') return;
    updateAndPersistSave((prev) => {
      if (!prev.ownedVehicles[id] || prev.activeVehicleId === id) return prev;
      const copy = { ...prev.ownedVehicles };
      delete copy[id];
      return {
        ...prev,
        moneyInr: prev.moneyInr + Math.round(spec.price * 0.65),
        ownedVehicles: copy,
      };
    });
  };

  const handleUpgradeStat = (
    id: VehicleCategory,
    stat: 'engineLevel' | 'tyresLevel' | 'suspensionLevel' | 'fuelTankLevel',
    cost: number,
  ) => {
    updateAndPersistSave((prev) => {
      const ov = prev.ownedVehicles[id];
      if (!ov || prev.moneyInr < cost || ov.upgrades[stat] >= 5) return prev;
      const updated = {
        ...ov,
        upgrades: { ...ov.upgrades, [stat]: ov.upgrades[stat] + 1 },
      };
      const next = {
        ...prev,
        moneyInr: prev.moneyInr - cost,
        ownedVehicles: { ...prev.ownedVehicles, [id]: updated },
      };
      if (prev.activeVehicleId === id) {
        engineRef.current?.updateCareerProgress(prev.level, prev.xp, prev.completedSignatureIds, updated);
      }
      return next;
    });
  };

  const handleCustomize = (
    id: VehicleCategory,
    field: 'paintId' | 'rimId' | 'interiorId',
    value: string,
    cost: number,
  ) => {
    updateAndPersistSave((prev) => {
      const ov = prev.ownedVehicles[id];
      if (!ov || prev.moneyInr < cost) return prev;
      const updated = {
        ...ov,
        upgrades: { ...ov.upgrades, [field]: value },
      };
      const next = {
        ...prev,
        moneyInr: prev.moneyInr - cost,
        ownedVehicles: { ...prev.ownedVehicles, [id]: updated },
      };
      if (prev.activeVehicleId === id) {
        engineRef.current?.spawnTaxi(id, updated);
      }
      return next;
    });
  };

  const handleRepairAndRefuel = (id: VehicleCategory, cost: number) => {
    updateAndPersistSave((prev) => {
      const ov = prev.ownedVehicles[id];
      if (!ov || prev.moneyInr < cost) return prev;
      const updated = { ...ov, health: 100, fuel: 100 };
      const next = {
        ...prev,
        moneyInr: prev.moneyInr - cost,
        ownedVehicles: { ...prev.ownedVehicles, [id]: updated },
      };
      if (prev.activeVehicleId === id) {
        engineRef.current?.updateCareerProgress(prev.level, prev.xp, prev.completedSignatureIds, updated);
      }
      return next;
    });
  };

  const handleUpdateSettings = (nextSettings: GameSettings) => {
    updateAndPersistSave((prev) => ({ ...prev, settings: nextSettings }));
    engineRef.current?.updateSettings(nextSettings);
  };

  const handleResetSave = () => {
    const fresh = resetSaveGame();
    setSaveData(fresh);
    engineRef.current?.updateSettings(fresh.settings);
    engineRef.current?.spawnTaxi(fresh.activeVehicleId, fresh.ownedVehicles[fresh.activeVehicleId]);
    engineRef.current?.updateCareerProgress(
      fresh.level,
      fresh.xp,
      fresh.completedSignatureIds,
      fresh.ownedVehicles[fresh.activeVehicleId],
    );
  };

  const handleClaimGoal = (goalId: string) => {
    updateAndPersistSave((prev) => {
      const target = prev.dailyGoals.find((g) => g.id === goalId);
      if (!target || target.claimed || target.progress < target.target) return prev;
      const newXp = prev.xp + target.rewardXp;
      return {
        ...prev,
        moneyInr: prev.moneyInr + target.rewardInr,
        xp: newXp,
        level: getLevelFromXp(newXp),
        dailyGoals: prev.dailyGoals.map((g) => (g.id === goalId ? { ...g, claimed: true } : g)),
      };
    });
  };

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#0b0d11]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Title Screen */}
      {gameMode === 'menu' && overlay === 'none' && (
        <TitleScreen
          saveData={saveData}
          hasExistingSave={hasSave}
          onStartCareer={() => startPlay('career')}
          onStartFreeRoam={() => startPlay('freeroam')}
          onOpenGarage={() => openOverlay('garage')}
          onOpenShowroom={() => openOverlay('showroom')}
          onOpenMap={() => openOverlay('map')}
          onOpenSettings={() => openOverlay('settings')}
        />
      )}

      {/* Active Gameplay HUD */}
      {gameMode !== 'menu' && (
        <GameHUD
          hud={hud}
          saveData={saveData}
          gameMode={gameMode}
          settings={saveData.settings}
          onAcceptMission={(m: MissionDefinition) => engineRef.current?.acceptMission(m)}
          onCancelMission={() => engineRef.current?.cancelMission()}
          onRefreshOffers={() => engineRef.current?.refreshMissionOffers()}
          onCycleCamera={() => engineRef.current?.cycleCamera()}
          onCycleRadio={() => engineRef.current?.cycleRadioStation()}
          onToggleLights={() => engineRef.current?.toggleHeadlights()}
          onToggleWipers={() => engineRef.current?.toggleWipers()}
          onToggleLeftInd={() => engineRef.current?.toggleLeftIndicator()}
          onToggleRightInd={() => engineRef.current?.toggleRightIndicator()}
          onHonk={() => engineRef.current?.honk()}
          onOpenPause={() => openOverlay('pause')}
          onOpenMap={() => openOverlay('map')}
          onOpenGarage={() => openOverlay('garage')}
          onTouchInput={(inp: Partial<TouchInputState>) => engineRef.current?.setTouchInput(inp)}
        />
      )}

      {/* Modals */}
      {overlay === 'pause' && (
        <PauseModal
          saveData={saveData}
          onResume={closeOverlay}
          onOpenGarage={() => setOverlay('garage')}
          onOpenMap={() => setOverlay('map')}
          onOpenSettings={() => setOverlay('settings')}
          onClaimGoal={handleClaimGoal}
          onExitToMenu={() => {
            engineRef.current?.cancelMission();
            engineRef.current?.setGameMode('menu');
            setGameMode('menu');
            setOverlay('none');
          }}
        />
      )}

      {overlay === 'result' && lastMissionResult && (
        <MissionResultModal
          summary={lastMissionResult}
          onContinue={() => {
            setLastMissionResult(null);
            closeOverlay();
          }}
        />
      )}

      {(overlay === 'garage' || overlay === 'showroom') && (
        <GarageShowroomModal
          saveData={saveData}
          initialTab={overlay}
          onClose={closeOverlay}
          onSelectVehicle={handleSelectVehicle}
          onBuyVehicle={handleBuyVehicle}
          onSellVehicle={handleSellVehicle}
          onUpgradeStat={handleUpgradeStat}
          onCustomize={handleCustomize}
          onRepairAndRefuel={handleRepairAndRefuel}
        />
      )}

      {overlay === 'map' && (
        <MumbaiMapModal
          playerX={hud.playerX}
          playerZ={hud.playerZ}
          playerLevel={saveData.level}
          activeRouteNodeIds={hud.activeMission?.currentRouteNodeIds}
          canFastTravel={!hud.activeMission}
          onFastTravel={(nodeId) => {
            engineRef.current?.teleportToNode(nodeId);
            if (gameMode === 'menu') {
              startPlay('freeroam');
            }
          }}
          onClose={closeOverlay}
        />
      )}

      {overlay === 'settings' && (
        <SettingsModal
          settings={saveData.settings}
          onUpdate={handleUpdateSettings}
          onResetSave={handleResetSave}
          onClose={closeOverlay}
        />
      )}
    </div>
  );
}
