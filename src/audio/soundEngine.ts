import { LanguageOption, RadioStationId, WeatherType } from '../types/game';

class MumbaiSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainGain: GainNode | null = null;
  private radioGain: GainNode | null = null;
  private radioStation: RadioStationId = 'off';
  private radioActive = false;
  private radioStep = 0;
  private radioTimer: number | null = null;
  private enabled = true;
  private volume = 0.7;
  private gpsVoiceEnabled = true;
  private language: LanguageOption = 'en';
  private lastSpokenText = '';
  private lastSpokenAt = 0;

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.enabled ? this.volume : 0;
    this.masterGain.connect(this.ctx.destination);

    // Continuous Engine Synthesizer
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0.0;
    const engineFilter = this.ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 320;
    this.engineGain.connect(engineFilter);
    engineFilter.connect(this.masterGain);

    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.value = 55;
    this.engineOsc.connect(this.engineGain);
    this.engineOsc.start();

    this.engineSubOsc = this.ctx.createOscillator();
    this.engineSubOsc.type = 'triangle';
    this.engineSubOsc.frequency.value = 27.5;
    this.engineSubOsc.connect(this.engineGain);
    this.engineSubOsc.start();

    // Continuous Rain Noise Bed
    const bufferSize = this.ctx.sampleRate * 2;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1100;
    rainFilter.Q.value = 0.7;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0;

    this.rainNode = this.ctx.createBufferSource();
    this.rainNode.buffer = buffer;
    this.rainNode.loop = true;
    this.rainNode.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    this.rainNode.start();

    // Mumbai FM Radio Bus
    this.radioGain = this.ctx.createGain();
    this.radioGain.gain.value = 0.14;
    const radioWarmth = this.ctx.createBiquadFilter();
    radioWarmth.type = 'lowpass';
    radioWarmth.frequency.value = 2400;
    this.radioGain.connect(radioWarmth);
    radioWarmth.connect(this.masterGain);
  }

  public configure(enabled: boolean, volume: number, gpsVoice: boolean, lang: LanguageOption) {
    this.enabled = enabled;
    this.volume = volume;
    this.gpsVoiceEnabled = gpsVoice;
    this.language = lang;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(enabled ? volume : 0, this.ctx.currentTime, 0.05);
    }
  }

  public updateEngine(rpmRatio: number, speedKmh: number, isElectric: boolean, active: boolean) {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (!active || !this.enabled) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    if (isElectric) {
      this.engineOsc.type = 'sine';
      const freq = 120 + rpmRatio * 340 + speedKmh * 1.4;
      this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
      this.engineSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.06);
      this.engineGain.gain.setTargetAtTime(0.03 + rpmRatio * 0.04, now, 0.08);
    } else {
      this.engineOsc.type = 'sawtooth';
      const baseFreq = 42 + rpmRatio * 95 + Math.min(speedKmh, 150) * 0.25;
      this.engineOsc.frequency.setTargetAtTime(baseFreq, now, 0.05);
      this.engineSubOsc.frequency.setTargetAtTime(baseFreq * 0.5, now, 0.05);
      this.engineGain.gain.setTargetAtTime(0.055 + rpmRatio * 0.065, now, 0.06);
    }
  }

  public updateWeather(weather: WeatherType, active: boolean) {
    if (!this.ctx || !this.rainGain) return;
    let target = 0;
    if (active && this.enabled) {
      if (weather === 'Light Rain') target = 0.05;
      else if (weather === 'Heavy Monsoon') target = 0.14;
      else if (weather === 'Thunderstorm') target = 0.19;
    }
    this.rainGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.3);
  }

  public playHorn() {
    this.init();
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    // Dual-tone Indian taxi horn (370Hz + 466Hz)
    for (const freq of [370, 466]) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.14, now + 0.02);
      gain.gain.setValueAtTime(0.14, now + 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.28);
    }
  }

  public playCollision(intensity: number) {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.18);
    const vol = Math.min(0.32, 0.1 + intensity * 0.2);
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playMeterDown() {
    this.init();
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const notes = [587.33, 880];
    notes.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.09);
      gain.gain.setValueAtTime(0.14, now + idx * 0.09);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.09 + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.09);
      osc.stop(now + idx * 0.09 + 0.2);
    });
  }

  public playMissionComplete() {
    this.init();
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const gain = this.ctx!.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);
      gain.gain.setValueAtTime(0.16, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.42);
      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.45);
    });
  }

  public playDoorLatch(opening: boolean) {
    this.init();
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;

    if (opening) {
      // Metallic latch double-click
      for (const [offset, freq] of [
        [0, 420],
        [0.055, 640],
      ] as const) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(freq, now + offset);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + offset + 0.045);
        gain.gain.setValueAtTime(0.08, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.05);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now + offset);
        osc.stop(now + offset + 0.06);
      }
    } else {
      // Solid taxi door shut thud + latch lock
      const thud = this.ctx.createOscillator();
      const thudGain = this.ctx.createGain();
      thud.type = 'triangle';
      thud.frequency.setValueAtTime(135, now);
      thud.frequency.exponentialRampToValueAtTime(38, now + 0.14);
      thudGain.gain.setValueAtTime(0.24, now);
      thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      thud.connect(thudGain);
      thudGain.connect(this.masterGain);
      thud.start(now);
      thud.stop(now + 0.18);

      const click = this.ctx.createOscillator();
      const clickGain = this.ctx.createGain();
      click.type = 'square';
      click.frequency.setValueAtTime(520, now + 0.02);
      clickGain.gain.setValueAtTime(0.06, now + 0.02);
      clickGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      click.connect(clickGain);
      clickGain.connect(this.masterGain);
      click.start(now + 0.02);
      click.stop(now + 0.07);
    }
  }

  public playThunder() {
    if (!this.ctx || !this.masterGain || !this.enabled) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(65, now);
    osc.frequency.exponentialRampToValueAtTime(24, now + 1.4);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 1.55);
  }

  public setRadioState(station: RadioStationId, active: boolean) {
    const changed = this.radioStation !== station || this.radioActive !== active;
    this.radioStation = station;
    this.radioActive = active;
    if (!changed) return;

    if (this.radioTimer !== null) {
      window.clearInterval(this.radioTimer);
      this.radioTimer = null;
    }

    if (station === 'off' || !active || !this.enabled) return;

    this.init();
    this.radioStep = 0;
    const stepMs = station === 'mirchi' ? 245 : station === 'marine' ? 340 : 420;
    this.radioTimer = window.setInterval(() => {
      this.playRadioStep();
    }, stepMs);
  }

  private playRadioStep() {
    if (!this.ctx || !this.radioGain || !this.enabled || !this.radioActive || this.radioStation === 'off') {
      return;
    }
    if (this.ctx.state === 'suspended') return;
    const now = this.ctx.currentTime;
    const step = this.radioStep % 16;
    this.radioStep += 1;

    const triggerTone = (
      freq: number,
      type: OscillatorType,
      dur: number,
      peak: number,
      delay = 0,
    ) => {
      if (!this.ctx || !this.radioGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(0.001, now + delay);
      gain.gain.linearRampToValueAtTime(peak, now + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(this.radioGain);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.03);
    };

    if (this.radioStation === 'mirchi') {
      // 93.5 Mirchi Beats: Mumbai dhol-bass + festive pentatonic synth
      const melody = [293.66, 369.99, 440, 493.88, 587.33, 493.88, 440, 369.99, 329.63, 440, 493.88, 587.33, 659.25, 587.33, 493.88, 440];
      const bass = [146.83, 146.83, 185, 185, 196, 196, 164.81, 164.81];
      if (step % 2 === 0) triggerTone(bass[Math.floor(step / 2) % bass.length], 'triangle', 0.22, 0.28);
      if (step % 4 === 0) triggerTone(72, 'sine', 0.14, 0.38);
      triggerTone(melody[step], 'sawtooth', 0.18, 0.14);
    } else if (this.radioStation === 'marine') {
      // 98.3 Marine Chill: warm sunset Rhodes arpeggios
      const chords = [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 349.23],
        [196.0, 246.94, 293.66, 392.0],
      ];
      const chord = chords[Math.floor(step / 4) % chords.length];
      if (step % 4 === 0) {
        triggerTone(chord[0] * 0.5, 'sine', 0.9, 0.24);
        triggerTone(chord[1], 'triangle', 0.8, 0.14);
        triggerTone(chord[2], 'sine', 0.8, 0.14);
      }
      triggerTone(chord[step % chord.length] * 2, 'sine', 0.32, 0.11);
    } else {
      // 104.8 Monsoon Lo-Fi: mellow rain-jazz keys
      const chords = [
        [293.66, 349.23, 440.0, 523.25],
        [196.0, 246.94, 329.63, 392.0],
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 277.18, 329.63, 392.0],
      ];
      const chord = chords[Math.floor(step / 4) % chords.length];
      if (step % 4 === 0) {
        chord.forEach((f, idx) => triggerTone(f, 'sine', 1.1, 0.1, idx * 0.03));
      } else if (step % 2 === 1) {
        triggerTone(chord[(step + 1) % chord.length], 'triangle', 0.35, 0.08);
      }
    }
  }

  public speakGps(enText: string, hiText: string) {
    if (!this.enabled || !this.gpsVoiceEnabled) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const text = this.language === 'hi' ? hiText : enText;
    const now = Date.now();
    if (text === this.lastSpokenText && now - this.lastSpokenAt < 9000) return;
    this.lastSpokenText = text;
    this.lastSpokenAt = now;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = this.language === 'hi' ? 'hi-IN' : 'en-IN';
      utter.volume = Math.min(1, this.volume);
      utter.rate = 1.04;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speech synthesis restrictions in headless environments
    }
  }
}

export const soundEngine = new MumbaiSoundEngine();
