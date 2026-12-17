import React from 'react';
import { Trash2, X } from 'lucide-react';
import { GameSettings, GraphicsQuality, TimeOfDay, WeatherType } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdate: (next: GameSettings) => void;
  onResetSave: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onResetSave,
  onClose,
}) => {
  const set = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    onUpdate({ ...settings, [key]: val });
  };

  return (
    <div className="fixed inset-0 z-30 bg-black/80 flex items-center justify-center p-4">
      <div className="w-full max-w-xl bg-[#12151d] border border-white/15 rounded-xl overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="font-display text-xl font-bold text-white">Settings & Controls</h2>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto text-sm">
          {/* Graphics Quality */}
          <div>
            <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
              Graphics Preset
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(['Low', 'Medium', 'High', 'Ultra'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  onClick={() => set('graphics', q)}
                  className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    settings.graphics === q
                      ? 'bg-[#f5b800] text-black'
                      : 'bg-white/5 text-slate-300 hover:bg-white/10'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Language & GPS Voice */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Language / भाषा
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => set('language', 'en')}
                  className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    settings.language === 'en'
                      ? 'bg-[#f5b800] text-black'
                      : 'bg-white/5 text-slate-300'
                  }`}
                >
                  English
                </button>
                <button
                  onClick={() => set('language', 'hi')}
                  className={`py-2 rounded-lg text-xs font-semibold cursor-pointer ${
                    settings.language === 'hi'
                      ? 'bg-[#f5b800] text-black'
                      : 'bg-white/5 text-slate-300'
                  }`}
                >
                  हिन्दी (Hindi)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase tracking-wider mb-2">
                Control Layout
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(['auto', 'keyboard', 'touch'] as const).map((c) => (
                  <button
                    key={c}
                    onClick={() => set('controlScheme', c)}
                    className={`py-2 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                      settings.controlScheme === c
                        ? 'bg-[#f5b800] text-black'
                        : 'bg-white/5 text-slate-300'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Audio & Sensitivity */}
          <div className="space-y-3 bg-white/5 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">Engine & City Audio</span>
              <button
                onClick={() => set('audioEnabled', !settings.audioEnabled)}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  settings.audioEnabled ? 'bg-emerald-500 text-black' : 'bg-white/10 text-slate-400'
                }`}
              >
                {settings.audioEnabled ? 'ON' : 'MUTED'}
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">GPS Voice Navigation</span>
              <button
                onClick={() => set('gpsVoiceEnabled', !settings.gpsVoiceEnabled)}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  settings.gpsVoiceEnabled
                    ? 'bg-emerald-500 text-black'
                    : 'bg-white/10 text-slate-400'
                }`}
              >
                {settings.gpsVoiceEnabled ? 'ON' : 'OFF'}
              </button>
            </div>
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>Steering Sensitivity</span>
                <span className="font-mono-num">{settings.steeringSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="1.8"
                step="0.1"
                value={settings.steeringSensitivity}
                onChange={(e) => set('steeringSensitivity', parseFloat(e.target.value))}
                className="w-full accent-[#f5b800]"
              />
            </div>
          </div>

          {/* Weather & Time Controls */}
          <div className="space-y-3 bg-white/5 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-200">Dynamic Weather Cycle</span>
              <button
                onClick={() => set('dynamicWeather', !settings.dynamicWeather)}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  settings.dynamicWeather ? 'bg-sky-500 text-black' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.dynamicWeather ? 'AUTO' : 'MANUAL'}
              </button>
            </div>
            {!settings.dynamicWeather && (
              <div className="flex flex-wrap gap-1.5">
                {(
                  ['Sunny', 'Cloudy', 'Light Rain', 'Heavy Monsoon', 'Thunderstorm'] as WeatherType[]
                ).map((w) => (
                  <button
                    key={w}
                    onClick={() => set('forcedWeather', w)}
                    className={`px-2.5 py-1 rounded text-xs cursor-pointer ${
                      settings.forcedWeather === w
                        ? 'bg-[#f5b800] text-black font-bold'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {w}
                  </button>
                ))}
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-semibold text-slate-200">Dynamic Day / Night</span>
              <button
                onClick={() => set('dynamicDayNight', !settings.dynamicDayNight)}
                className={`px-3 py-1 rounded text-xs font-bold cursor-pointer ${
                  settings.dynamicDayNight ? 'bg-sky-500 text-black' : 'bg-white/10 text-slate-300'
                }`}
              >
                {settings.dynamicDayNight ? 'AUTO' : 'MANUAL'}
              </button>
            </div>
            {!settings.dynamicDayNight && (
              <div className="grid grid-cols-4 gap-1.5">
                {(['Morning', 'Afternoon', 'Evening', 'Night'] as TimeOfDay[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => set('forcedTime', t)}
                    className={`py-1.5 rounded text-xs cursor-pointer ${
                      settings.forcedTime === t
                        ? 'bg-[#f5b800] text-black font-bold'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between">
            <button
              onClick={onResetSave}
              className="flex items-center gap-1.5 text-xs text-red-400 hover:text-red-300 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Reset Career Progress</span>
            </button>
            <button
              onClick={onClose}
              className="px-5 py-2 rounded-lg bg-[#f5b800] text-black font-bold text-xs cursor-pointer"
            >
              Save & Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
