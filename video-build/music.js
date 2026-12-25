// Синтез музыки по эпохам для MP4 (те же треки, что в alonso-story.html, но записанные в WAV)
const fs = require('fs');

const SR = 44100;
const DURATIONS = [8, 7, 8, 8, 9, 9, 8]; // сцены видео, итого 57с
const TOTAL = DURATIONS.reduce((a, b) => a + b, 0);
const Nsamples = Math.round(TOTAL * SR);
const mix = new Float32Array(Nsamples); // моно-микс (потом продублируем в стерео)

const NOTES = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
function freq(name) {
  if (!name || name === '-') return 0;
  const m = name.match(/^([A-G](?:#|b)?)(\d)$/);
  if (!m) return 0;
  const semis = NOTES[m[1]] + (parseInt(m[2]) - 4) * 12 - 9;
  return 440 * Math.pow(2, semis / 12);
}
const split = s => s.trim().split(/\s+/);

const TRACKS = [
  { bpm: 120, leadWave: 'triangle', bassWave: 'sawtooth', leadVol: .20, bassVol: .22,
    lead: split("C4 E4 G4 E4 C4 E4 G4 E4 G4 E4 C4 E4 A4 G4 F4 E4"),
    bass: split("C2 C2 C2 C2 G2 G2 G2 G2 A2 A2 A2 A2 F2 F2 F2 F2") },
  { bpm: 92, leadWave: 'sine', bassWave: 'sine', leadVol: .22, bassVol: .20,
    lead: split("C4 E4 G4 - E4 - C4 - G3 - C4 E4 G4 - E4 - C4 -"),
    bass: split("C3 C3 G3 G3 A2 A2 F2 F2 C3 C3 G3 G3 A2 A2 G2 G2") },
  { bpm: 128, leadWave: 'square', bassWave: 'sawtooth', leadVol: .14, bassVol: .22,
    lead: split("A4 C#5 E5 C#5 A4 C#5 E5 C#5 E5 C#5 A4 C#5 B4 A4 B4 C#5"),
    bass: split("A2 A2 A2 A2 E2 E2 E2 E2 F#2 F#2 F#2 F#2 D2 D2 D2 D2") },
  { bpm: 130, leadWave: 'square', bassWave: 'sawtooth', leadVol: .14, bassVol: .22,
    lead: split("D5 F#5 A5 F#5 D5 F#5 A5 F#5 A5 F#5 D5 F#5 G5 F#5 D5 F#5"),
    bass: split("D2 D2 D2 D2 A2 A2 A2 A2 B2 B2 B2 B2 G2 G2 G2 G2") },
  { bpm: 132, leadWave: 'square', bassWave: 'sawtooth', leadVol: .13, bassVol: .20,
    lead: split("A4 - E5 - A5 - E5 - A4 - C5 - A4 - E5 - A5 - G4 - E4 -"),
    bass: split("A2 A2 A2 A2 A2 A2 A2 A2 G2 G2 G2 G2 E2 E2 E2 E2") },
  { bpm: 100, leadWave: 'sawtooth', bassWave: 'sawtooth', leadVol: .16, bassVol: .22,
    lead: split("D4 F4 A4 F4 D4 - A4 - C5 - A4 - F4 - D4 - A4 - F4 -"),
    bass: split("D2 - D2 - D2 - D2 - A2 - A2 - A2 - Bb2 - Bb2 - Bb2 - A2 - A2 - A2 - A2") },
  { bpm: 122, leadWave: 'triangle', bassWave: 'sawtooth', leadVol: .20, bassVol: .22,
    lead: split("C4 E4 G4 C5 G4 E4 C4 E4 G4 C5 A4 G4 F4 E4 D4 C4 -"),
    bass: split("C2 C2 C2 C2 G2 G2 G2 G2 A2 A2 A2 A2 F2 F2 F2 F2") }
];

const MASTER = 0.6 * 0.5; // как в HTML: bus 0.5 * master 0.6
let seed = 1234567;
function rand() { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff * 2 - 1; }

function wave(type, phase) {
  const p = phase - Math.floor(phase);
  switch (type) {
    case 'sine': return Math.sin(2 * Math.PI * p);
    case 'triangle': return (2 / Math.PI) * Math.asin(Math.sin(2 * Math.PI * p));
    case 'square': return Math.tanh(Math.sin(2 * Math.PI * p) * 4) * 0.8;
    case 'sawtooth': return 2 * p - 1;
  }
  return Math.sin(2 * Math.PI * p);
}

function tone(f, t0, dur, type, vol, cutoff) {
  if (f <= 0) return;
  const start = Math.round(t0 * SR), len = Math.round(dur * SR);
  const alpha = 1 - Math.exp(-2 * Math.PI * cutoff / SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = start + i;
    if (idx >= Nsamples) break;
    const tt = i / SR;
    let env;
    if (tt < 0.02) env = 0.0001 + (vol - 0.0001) * (tt / 0.02);
    else env = vol * Math.pow(0.001, (tt - 0.02) / Math.max(0.001, dur - 0.02));
    const x = wave(type, tt * f) * env * MASTER;
    lp += alpha * (x - lp);
    mix[idx] += lp;
  }
}
function kick(t0) {
  const start = Math.round(t0 * SR), len = Math.round(0.18 * SR);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const idx = start + i; if (idx >= Nsamples) break;
    const tt = i / SR;
    const f = 150 * Math.pow(45 / 150, tt / 0.12);
    phase += f / SR;
    const env = 0.9 * Math.pow(0.001 / 0.9, tt / 0.18);
    mix[idx] += Math.sin(2 * Math.PI * phase) * env * MASTER;
  }
}
function hat(t0) {
  const start = Math.round(t0 * SR), len = Math.round(0.05 * SR);
  const alpha = 1 - Math.exp(-2 * Math.PI * 7000 / SR);
  let lp = 0;
  for (let i = 0; i < len; i++) {
    const idx = start + i; if (idx >= Nsamples) break;
    const tt = i / SR;
    const n = rand();
    lp += alpha * (n - lp);
    const hp = n - lp;
    const env = 0.22 * Math.pow(0.001 / 0.22, tt / 0.05);
    mix[idx] += hp * env * MASTER;
  }
}

// --- рендер по сценам ---
let sceneStart = 0;
TRACKS.forEach((tr, si) => {
  const dur = DURATIONS[si];
  const eighth = (60 / tr.bpm) / 2;
  for (let step = 0, t = sceneStart; t < sceneStart + dur - 1e-6; step++, t += eighth) {
    if (step % 2 === 0) kick(t); else hat(t);
    const ln = tr.lead[step % tr.lead.length];
    if (ln && ln !== '-') tone(freq(ln), t, eighth * 0.95, tr.leadWave, tr.leadVol, 4200);
    const bn = tr.bass[step % tr.bass.length];
    if (bn && bn !== '-') tone(freq(bn), t, eighth * 0.98, tr.bassWave, tr.bassVol, 750);
  }
  console.log(`scene ${si}: bpm=${tr.bpm} from ${sceneStart}s`);
  sceneStart += dur;
});

// fade-in 0.5с, fade-out 1.2с
for (let i = 0; i < Nsamples; i++) {
  const t = i / SR;
  let g = 1;
  if (t < 0.5) g = t / 0.5;
  if (t > TOTAL - 1.2) g = Math.max(0, (TOTAL - t) / 1.2);
  mix[i] *= g;
}

// нормализация по пику до -1 dBFS
let peak = 0, sumSq = 0;
for (let i = 0; i < Nsamples; i++) { const a = Math.abs(mix[i]); if (a > peak) peak = a; sumSq += mix[i] * mix[i]; }
const rms = Math.sqrt(sumSq / Nsamples);
console.log(`peak=${peak.toFixed(3)} rms=${rms.toFixed(3)}`);
const gain = 0.89 / (peak || 1);
for (let i = 0; i < Nsamples; i++) mix[i] *= gain;

// запись WAV (16-bit stereo)
const outPath = '/home/user/awesome-astra-prompts/video-build/music.wav';
const dataSize = Nsamples * 2 * 2;
const buf = Buffer.alloc(44 + dataSize);
buf.write('RIFF', 0); buf.writeUInt32LE(36 + dataSize, 4); buf.write('WAVE', 8);
buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34);
buf.write('data', 36); buf.writeUInt32LE(dataSize, 40);
for (let i = 0; i < Nsamples; i++) {
  const v = Math.max(-1, Math.min(1, mix[i]));
  const s = Math.round(v * 32767);
  buf.writeInt16LE(s, 44 + i * 4);
  buf.writeInt16LE(s, 44 + i * 4 + 2);
}
fs.writeFileSync(outPath, buf);
console.log('WAV written', outPath, (buf.length / 1024 / 1024).toFixed(1), 'MB');
