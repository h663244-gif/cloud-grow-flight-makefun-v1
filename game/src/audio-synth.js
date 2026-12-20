// audio-synth.js — every sound is synthesised with WebAudio: engine hum,
// the gulp of a swallowed cloud (pitch falls as the plane grows), storm
// crackle, growth fanfares, crashes and the landing chime. No audio files.

export function createAudioSynth() {
  let context = null;
  let master = null;
  let engineOscillator = null;
  let engineGain = null;
  let muted = false;

  function ensureContext() {
    if (context) {
      if (context.state === "suspended") context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(context.destination);
    // Engine: a low sawtooth through a soft filter, pitch follows throttle.
    engineOscillator = context.createOscillator();
    engineOscillator.type = "sawtooth";
    engineOscillator.frequency.value = 62;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 320;
    engineGain = context.createGain();
    engineGain.gain.value = 0;
    engineOscillator.connect(filter);
    filter.connect(engineGain);
    engineGain.connect(master);
    engineOscillator.start();
    return true;
  }

  function tone(frequency, endFrequency, seconds, type, volume, delay = 0) {
    if (!ensureContext()) return;
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain);
    gain.connect(master);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  function noiseBurst(seconds, volume, filterFrequency) {
    if (!ensureContext()) return;
    const frames = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = filterFrequency;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start();
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    setEngine(throttle, stage, flying) {
      if (!context || !engineOscillator) return;
      const base = 88 - Math.min(38, stage * 0.6); // bigger plane, deeper voice
      engineOscillator.frequency.setTargetAtTime(
        base + throttle * 74, context.currentTime, 0.12);
      engineGain.gain.setTargetAtTime(flying ? 0.05 + throttle * 0.05 : 0,
        context.currentTime, 0.2);
    },
    // The gulp: a happy pitch-drop blip, deeper for a bigger plane.
    gulp(stage, combo) {
      const base = 720 - stage * 7 + Math.min(180, combo * 16);
      tone(base, base * 0.42, 0.22, "sine", 0.32);
      tone(base * 1.5, base * 0.6, 0.16, "triangle", 0.14, 0.03);
      noiseBurst(0.12, 0.08, 900);
    },
    goldenChime() {
      [880, 1174, 1568].forEach((note, i) => tone(note, note, 0.32, "triangle", 0.2, i * 0.07));
    },
    stormZap() {
      noiseBurst(0.3, 0.3, 2600);
      tone(1400, 180, 0.28, "square", 0.1);
    },
    tooBigBoing() {
      tone(240, 90, 0.3, "sine", 0.3);
      tone(180, 70, 0.34, "triangle", 0.2, 0.05);
    },
    stageUp() {
      [523, 659, 784].forEach((note, i) => tone(note, note * 1.01, 0.26, "triangle", 0.22, i * 0.08));
    },
    formUp() {
      [392, 523, 659, 784, 1046].forEach((note, i) =>
        tone(note, note * 1.01, 0.42, "triangle", 0.26, i * 0.1));
      noiseBurst(0.5, 0.1, 1400);
    },
    crash() {
      noiseBurst(0.7, 0.5, 300);
      tone(160, 38, 0.7, "sawtooth", 0.3);
    },
    ringPass() {
      tone(1046, 1568, 0.3, "sine", 0.22);
    },
    completeFanfare() {
      [523, 659, 784, 1046, 784, 1046].forEach((note, i) =>
        tone(note, note * 1.01, 0.45, "triangle", 0.26, i * 0.13));
    },
    gameOver() {
      [392, 330, 262, 196].forEach((note, i) =>
        tone(note, note * 0.98, 0.5, "triangle", 0.24, i * 0.18));
    },
  };
}
