import { createInitialDailyGoals, getLevelFromXp } from '../data/missions';
import { PAINT_OPTIONS } from '../data/vehicles';
import { GameSettings, OwnedVehicleState, SaveGameData, VehicleCategory } from '../types/game';

const SAVE_KEY = 'mumbai_taxi_sim_save_v1';

export const DEFAULT_SETTINGS: GameSettings = {
  graphics: 'High',
  language: 'en',
  audioEnabled: true,
  gpsVoiceEnabled: true,
  masterVolume: 0.7,
  controlScheme: 'auto',
  steeringSensitivity: 1.0,
  dynamicWeather: true,
  dynamicDayNight: true,
  forcedWeather: 'Sunny',
  forcedTime: 'Evening',
};

export function createDefaultVehicleState(vehicleId: VehicleCategory): OwnedVehicleState {
  return {
    vehicleId,
    upgrades: {
      engineLevel: 1,
      tyresLevel: 1,
      suspensionLevel: 1,
      fuelTankLevel: 1,
      paintId: vehicleId === 'premier_padmini' || vehicleId === 'modern_kaali_peeli' ? 'kaali_peeli' : PAINT_OPTIONS[0].id,
      rimId: 'steel_cap',
      interiorId: 'vinyl_black',
    },
    health: 100,
    fuel: 100,
    odometerKm: 0,
  };
}

export function createInitialSave(): SaveGameData {
  return {
    version: 1,
    moneyInr: 5000,
    xp: 0,
    level: 1,
    activeVehicleId: 'premier_padmini',
    ownedVehicles: {
      premier_padmini: createDefaultVehicleState('premier_padmini'),
    },
    completedSignatureIds: [],
    missionHistory: [],
    dailyGoals: createInitialDailyGoals(),
    stats: {
      totalRidesCompleted: 0,
      totalEarningsInr: 0,
      totalDistanceKm: 0,
      safeRidesStreak: 0,
      vipRidesCompleted: 0,
      monsoonRidesCompleted: 0,
      highestFareInr: 0,
    },
    settings: { ...DEFAULT_SETTINGS },
    lastSavedAt: Date.now(),
  };
}

export function loadSaveGame(): SaveGameData {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return createInitialSave();
    const parsed = JSON.parse(raw) as Partial<SaveGameData>;
    const base = createInitialSave();

    const moneyInr = typeof parsed.moneyInr === 'number' && parsed.moneyInr >= 0 ? Math.round(parsed.moneyInr) : base.moneyInr;
    const xp = typeof parsed.xp === 'number' && parsed.xp >= 0 ? Math.round(parsed.xp) : 0;
    const level = getLevelFromXp(xp);

    const ownedVehicles =
      parsed.ownedVehicles && parsed.ownedVehicles.premier_padmini
        ? parsed.ownedVehicles
        : base.ownedVehicles;

    const activeVehicleId =
      parsed.activeVehicleId && ownedVehicles[parsed.activeVehicleId]
        ? parsed.activeVehicleId
        : 'premier_padmini';

    return {
      ...base,
      ...parsed,
      moneyInr,
      xp,
      level,
      activeVehicleId,
      ownedVehicles,
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      dailyGoals: Array.isArray(parsed.dailyGoals) && parsed.dailyGoals.length > 0 ? parsed.dailyGoals : base.dailyGoals,
      missionHistory: Array.isArray(parsed.missionHistory) ? parsed.missionHistory.slice(0, 30) : [],
      completedSignatureIds: Array.isArray(parsed.completedSignatureIds) ? parsed.completedSignatureIds : [],
    };
  } catch {
    return createInitialSave();
  }
}

export function writeSaveGame(data: SaveGameData): void {
  try {
    const payload: SaveGameData = {
      ...data,
      moneyInr: Math.max(0, Math.round(data.moneyInr)),
      xp: Math.max(0, Math.round(data.xp)),
      level: getLevelFromXp(Math.max(0, Math.round(data.xp))),
      lastSavedAt: Date.now(),
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota errors
  }
}

export function hasExistingCareerSave(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_KEY));
  } catch {
    return false;
  }
}

export function resetSaveGame(): SaveGameData {
  const fresh = createInitialSave();
  writeSaveGame(fresh);
  return fresh;
}
