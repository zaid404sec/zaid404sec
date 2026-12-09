import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

// Generate a short, pleasant three-note Prime Auto Care booking chime.
// PCM WAV is generated during CI so no external audio service or licence is needed.
const sampleRate = 44100;
const notes = [
  { hz: 523.25, start: 0.00, duration: 0.42, gain: 0.23 },
  { hz: 659.25, start: 0.30, duration: 0.48, gain: 0.21 },
  { hz: 783.99, start: 0.62, duration: 0.82, gain: 0.19 },
];
const duration = 1.65;
const samples = Math.floor(sampleRate * duration);
const pcm = Buffer.alloc(samples * 2);
for (let i = 0; i < samples; i++) {
  const t = i / sampleRate;
  let value = 0;
  for (const note of notes) {
    const local = t - note.start;
    if (local < 0 || local > note.duration) continue;
    const attack = Math.min(1, local / 0.018);
    const decay = Math.exp(-local * 3.4);
    const fundamental = Math.sin(2 * Math.PI * note.hz * local);
    const harmonic = 0.24 * Math.sin(2 * Math.PI * note.hz * 2.01 * local);
    value += note.gain * attack * decay * (fundamental + harmonic);
  }
  const sample = Math.max(-1, Math.min(1, value * 0.78));
  pcm.writeInt16LE(Math.round(sample * 32767), i * 2);
}
const header = Buffer.alloc(44);
header.write('RIFF', 0); header.writeUInt32LE(36 + pcm.length, 4); header.write('WAVE', 8);
header.write('fmt ', 12); header.writeUInt32LE(16, 16); header.writeUInt16LE(1, 20);
header.writeUInt16LE(1, 22); header.writeUInt32LE(sampleRate, 24);
header.writeUInt32LE(sampleRate * 2, 28); header.writeUInt16LE(2, 32);
header.writeUInt16LE(16, 34); header.write('data', 36); header.writeUInt32LE(pcm.length, 40);
const output = path.resolve('android/app/src/main/res/raw/prime_booking_alert.wav');
await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, Buffer.concat([header, pcm]));
console.log('Generated Prime Auto Care booking alert chime:', output);
