import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export interface MusicStep {
  /** MIDI note numbers (empty for rest). First entry is lead melody. */
  notes: number[];
  /** Duration in quarter-note beats. */
  beats: number;
  /** Optional synced lyric / mood cue displayed during this phrase. */
  lyric?: string;
}

export interface JukeboxTrack {
  id: 'birthday-box' | 'midnight-lofi' | 'arcade-levelup';
  title: string;
  bpm: number;
  steps: MusicStep[];
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI: C4=60, D4=62, E4=64, F4=65, G4=67, A4=69, Bb4=70, B4=71, C5=72, D5=74, E5=76, F5=77
export const JUKEBOX_TRACKS: JukeboxTrack[] = [
  {
    id: 'birthday-box',
    title: 'Happy Birthday Box',
    bpm: 114,
    steps: [
      { notes: [60, 48], beats: 0.75, lyric: 'Happy birthday to you' },
      { notes: [60], beats: 0.25 },
      { notes: [62, 53], beats: 1.0 },
      { notes: [60, 57], beats: 1.0 },
      { notes: [65, 53], beats: 1.0 },
      { notes: [64, 52], beats: 2.0 },

      { notes: [60, 48], beats: 0.75, lyric: 'Happy birthday to you' },
      { notes: [60], beats: 0.25 },
      { notes: [62, 55], beats: 1.0 },
      { notes: [60, 52], beats: 1.0 },
      { notes: [67, 55], beats: 1.0 },
      { notes: [65, 53], beats: 2.0 },

      { notes: [60, 53], beats: 0.75, lyric: 'Happy birthday dear Pinky' },
      { notes: [60], beats: 0.25 },
      { notes: [72, 60], beats: 1.0 },
      { notes: [69, 60], beats: 1.0 },
      { notes: [65, 57], beats: 1.0 },
      { notes: [64, 58], beats: 1.0 },
      { notes: [62, 55], beats: 2.0 },

      { notes: [70, 58], beats: 0.75, lyric: 'Happy birthday to you!' },
      { notes: [70], beats: 0.25 },
      { notes: [69, 57], beats: 1.0 },
      { notes: [65, 53], beats: 1.0 },
      { notes: [67, 55], beats: 1.0 },
      { notes: [65, 53], beats: 2.25 },
      { notes: [], beats: 1.0 },
    ],
  },
  {
    id: 'midnight-lofi',
    title: 'Midnight Code Lo-Fi',
    bpm: 88,
    steps: [
      { notes: [64, 48], beats: 0.75, lyric: 'midnight dec 01 lo-fi drift' },
      { notes: [67], beats: 0.75 },
      { notes: [71, 55], beats: 1.0 },
      { notes: [74], beats: 1.25 },
      { notes: [], beats: 0.25 },
      { notes: [72, 45], beats: 0.75, lyric: 'warm coffee & clean deploys' },
      { notes: [69], beats: 0.75 },
      { notes: [67, 52], beats: 1.0 },
      { notes: [71], beats: 1.25 },
      { notes: [], beats: 0.25 },
      { notes: [69, 53], beats: 0.75, lyric: 'pastel pixels under moonlight' },
      { notes: [72], beats: 0.75 },
      { notes: [76, 57], beats: 1.0 },
      { notes: [74], beats: 1.25 },
      { notes: [], beats: 0.25 },
      { notes: [71, 55], beats: 0.75, lyric: 'zero bugs all year long' },
      { notes: [67], beats: 0.75 },
      { notes: [69, 59], beats: 1.0 },
      { notes: [67, 55], beats: 1.5 },
      { notes: [], beats: 0.5 },
    ],
  },
  {
    id: 'arcade-levelup',
    title: 'Level-Up Chime',
    bpm: 136,
    steps: [
      { notes: [60, 48], beats: 0.5, lyric: 'level up: dec 01 unlocked!' },
      { notes: [64], beats: 0.5 },
      { notes: [67, 55], beats: 0.5 },
      { notes: [72, 60], beats: 1.0 },
      { notes: [69], beats: 0.5 },
      { notes: [72, 60], beats: 0.5 },
      { notes: [76, 64], beats: 1.5 },
      { notes: [74, 55], beats: 0.5, lyric: 'buff +100 luck & iced coffee' },
      { notes: [71], beats: 0.5 },
      { notes: [67, 55], beats: 0.5 },
      { notes: [72, 60], beats: 1.0 },
      { notes: [74], beats: 0.5 },
      { notes: [76, 64], beats: 0.5 },
      { notes: [79, 67], beats: 1.75 },
      { notes: [], beats: 1.0 },
    ],
  },
];

const BLOWOUT_CHIME_STEPS: MusicStep[] = [
  { notes: [65], beats: 0.25 },
  { notes: [69], beats: 0.25 },
  { notes: [72], beats: 0.25 },
  { notes: [76], beats: 0.25 },
  { notes: [77, 65], beats: 1.3 },
];

/**
 * Synthesizes a clean 16-bit mono 22,050 Hz PCM WAV buffer with tight per-note release
 * gating so rapid melodies stay crisp and never mud or jumble together.
 */
export function synthesizeWav(steps: MusicStep[], bpm: number, loops = 1): Buffer {
  const sampleRate = 22050;
  const secPerBeat = 60 / bpm;

  const sequence: MusicStep[] = [];
  for (let l = 0; l < loops; l++) {
    sequence.push(...steps);
  }

  const totalSec = sequence.reduce((acc, s) => acc + s.beats * secPerBeat, 0) + 0.18;
  const totalSamples = Math.max(1, Math.floor(totalSec * sampleRate));
  const mix = new Float32Array(totalSamples);

  let cursorSample = 0;
  for (const step of sequence) {
    const durSec = step.beats * secPerBeat;
    const lenSamples = Math.floor(durSec * sampleRate);

    if (step.notes.length > 0) {
      // Strictly cap note window to 94% of slot + short tail so notes articulate cleanly
      const gateSamples = Math.max(1, Math.floor(durSec * 0.94 * sampleRate));
      const renderSamples = Math.min(totalSamples - cursorSample, gateSamples);
      const attackSamples = Math.max(1, Math.floor(0.01 * sampleRate));
      const releaseSamples = Math.max(1, Math.floor(0.025 * sampleRate));
      const leadGain = step.notes.length > 1 ? 0.5 : 0.62;

      for (let voiceIdx = 0; voiceIdx < step.notes.length; voiceIdx++) {
        const hz = midiToHz(step.notes[voiceIdx]);
        const isBass = voiceIdx > 0;
        const ampScale = isBass ? leadGain * 0.42 : leadGain;
        const decayRate = isBass ? 5.2 : 3.8;

        for (let i = 0; i < renderSamples; i++) {
          const t = i / sampleRate;
          const attack = i < attackSamples ? i / attackSamples : 1;
          const tailDist = renderSamples - 1 - i;
          const release = tailDist < releaseSamples ? tailDist / releaseSamples : 1;
          const env = attack * release * Math.exp(-decayRate * t);
          const wave =
            0.8 * Math.sin(2 * Math.PI * hz * t) +
            0.16 * Math.sin(4 * Math.PI * hz * t) +
            0.04 * Math.sin(6 * Math.PI * hz * t);
          mix[cursorSample + i] += wave * env * ampScale;
        }
      }
    }

    cursorSample += lenSamples;
  }

  const dataSize = totalSamples * 2;
  const wav = Buffer.alloc(44 + dataSize);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + dataSize, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(sampleRate, 24);
  wav.writeUInt32LE(sampleRate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(dataSize, 40);

  for (let i = 0; i < totalSamples; i++) {
    const clamped = Math.max(-0.9, Math.min(0.9, mix[i]));
    wav.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return wav;
}

function detectAudioCommand(): { bin: string; args: (file: string) => string[] } | null {
  const plat = process.platform;
  if (plat === 'darwin') {
    return { bin: 'afplay', args: (f) => [f] };
  }
  if (plat === 'win32') {
    return {
      bin: 'powershell',
      args: (f) => [
        '-NoProfile',
        '-NonInteractive',
        '-Command',
        `(New-Object Media.SoundPlayer '${f.replace(/'/g, "''")}').PlaySync()`,
      ],
    };
  }
  // Prefer aplay / paplay / pw-play; check available binary cleanly
  const candidates: Array<{ bin: string; args: (f: string) => string[] }> = [
    { bin: 'pw-play', args: (f) => [f] },
    { bin: 'paplay', args: (f) => [f] },
    { bin: 'aplay', args: (f) => ['-q', f] },
    { bin: 'ffplay', args: (f) => ['-nodisp', '-autoexit', '-loglevel', 'quiet', f] },
  ];
  for (const c of candidates) {
    try {
      const res = spawnSync('which', [c.bin], { stdio: 'ignore' });
      if (res.status === 0) return c;
    } catch {
      // continue checking
    }
  }
  return null;
}

export interface TrackCue {
  lyric: string;
  pitchNorm: number;
  beatPulse: number;
}

export function getTrackCueAt(track: JukeboxTrack, elapsedMs: number): TrackCue {
  const secPerBeat = 60 / track.bpm;
  const totalMs = Math.max(1000, track.steps.reduce((a, s) => a + s.beats * secPerBeat * 1000, 0));
  const posMs = ((elapsedMs % totalMs) + totalMs) % totalMs;

  let accMs = 0;
  let lastLyric = track.steps.find((s) => s.lyric)?.lyric || track.title;

  for (const step of track.steps) {
    if (step.lyric) lastLyric = step.lyric;
    const stepMs = step.beats * secPerBeat * 1000;
    if (posMs < accMs + stepMs) {
      const localFrac = (posMs - accMs) / Math.max(1, stepMs);
      const leadMidi = step.notes[0] ?? 0;
      const pitchNorm = leadMidi > 0 ? Math.max(0.15, Math.min(1, (leadMidi - 56) / 24)) : 0.08;
      const beatPulse = leadMidi > 0 ? Math.max(0.1, 1 - localFrac * 0.78) : 0.05;
      return { lyric: lastLyric, pitchNorm, beatPulse };
    }
    accMs += stepMs;
  }

  return { lyric: lastLyric, pitchNorm: 0.4, beatPulse: 0.5 };
}

export class AudioJukebox {
  private activeChildren = new Set<ChildProcess>();
  private loopTimer: NodeJS.Timeout | null = null;
  private tempFiles = new Set<string>();
  private playing = false;
  private generation = 0;
  private cmd = detectAudioCommand();

  hasSystemAudio(): boolean {
    return this.cmd !== null;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getActiveChildCount(): number {
    return this.activeChildren.size;
  }

  getGeneration(): number {
    return this.generation;
  }

  private killChildProcess(p: ChildProcess): void {
    const pid = p.pid;
    if (pid && process.platform !== 'win32') {
      try {
        // Kill entire detached process group so audio daemons cannot linger
        process.kill(-pid, 'SIGKILL');
      } catch {
        // Fallback below
      }
    }
    try {
      p.kill('SIGKILL');
    } catch {
      // already exited
    }
  }

  playBlowoutChime(): void {
    if (!this.cmd) return;
    try {
      const wav = synthesizeWav(BLOWOUT_CHIME_STEPS, 136, 1);
      const tmp = path.join(os.tmpdir(), `tw-chime-${process.pid}-${Date.now()}.wav`);
      fs.writeFileSync(tmp, wav);
      this.tempFiles.add(tmp);

      const p = spawn(this.cmd.bin, this.cmd.args(tmp), {
        stdio: 'ignore',
        detached: process.platform !== 'win32',
      });
      p.unref();
      this.activeChildren.add(p);

      const done = () => {
        this.activeChildren.delete(p);
        try { fs.unlinkSync(tmp); } catch {}
        this.tempFiles.delete(tmp);
      };
      p.on('error', done);
      p.on('exit', done);
    } catch {
      // Fail silently on headless hosts without audio sink
    }
  }

  startTrack(track: JukeboxTrack): boolean {
    this.stop();
    const myGen = this.generation;
    this.playing = true;
    if (!this.cmd) return false;

    try {
      const wav = synthesizeWav(track.steps, track.bpm, 2);
      const tmp = path.join(os.tmpdir(), `tw-track-${track.id}-${process.pid}-${myGen}.wav`);
      fs.writeFileSync(tmp, wav);
      this.tempFiles.add(tmp);

      const spawnLoop = () => {
        // Generation check guarantees stale track closures NEVER respawn
        if (myGen !== this.generation || !this.playing || !this.cmd) return;

        const p = spawn(this.cmd.bin, this.cmd.args(tmp), {
          stdio: 'ignore',
          detached: process.platform !== 'win32',
        });
        p.unref();
        this.activeChildren.add(p);

        p.on('error', () => {
          this.activeChildren.delete(p);
        });
        p.on('exit', () => {
          this.activeChildren.delete(p);
          if (myGen === this.generation && this.playing) {
            this.loopTimer = setTimeout(spawnLoop, 180);
            this.loopTimer.unref();
          } else {
            try { fs.unlinkSync(tmp); } catch {}
            this.tempFiles.delete(tmp);
          }
        });
      };

      spawnLoop();
      return true;
    } catch {
      return false;
    }
  }

  stop(): void {
    this.generation += 1;
    this.playing = false;
    if (this.loopTimer) {
      clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
    for (const p of this.activeChildren) {
      this.killChildProcess(p);
    }
    this.activeChildren.clear();
  }

  cleanup(): void {
    this.stop();
    for (const file of this.tempFiles) {
      try {
        fs.unlinkSync(file);
      } catch {}
    }
    this.tempFiles.clear();
  }
}
