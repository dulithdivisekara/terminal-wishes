import { spawn, spawnSync, type ChildProcess } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export interface MusicStep {
  /** MIDI note numbers (empty for rest). First entry is lead melody. */
  notes: number[];
  /** Duration in quarter-note beats. */
  beats: number;
  /** Optional synced lyric / mood cue displayed during this phrase. */
  lyric?: string;
}

export interface JukeboxTrack {
  id: 'guitar-birthday' | 'birthday-box';
  title: string;
  kind: 'mp3' | 'synth';
  localRelPath?: string;
  bpm: number;
  steps: MusicStep[];
}

export function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// MIDI: C4=60, D4=62, E4=64, F4=65, G4=67, A4=69, Bb4=70, B4=71, C5=72, D5=74, E5=76, F5=77
const BIRTHDAY_STEPS: MusicStep[] = [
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
];

export const JUKEBOX_TRACKS: JukeboxTrack[] = [
  {
    id: 'guitar-birthday',
    title: 'Birthday Song (Guitar)',
    kind: 'mp3',
    localRelPath: 'assets/audio/birthday-song-pinky.mp3',
    bpm: 100,
    steps: [
      { notes: [60, 48], beats: 1.0, lyric: 'Guitar birthday wish for Pinky' },
      { notes: [62, 53], beats: 1.0 },
      { notes: [64, 55], beats: 1.0 },
      { notes: [65, 53], beats: 1.0 },
      { notes: [67, 55], beats: 1.5, lyric: 'Happy birthday to you' },
      { notes: [69, 57], beats: 1.5 },
      { notes: [72, 60], beats: 2.0, lyric: 'Acoustic strings & warm wishes' },
      { notes: [69, 57], beats: 1.0 },
      { notes: [65, 53], beats: 1.0 },
      { notes: [64, 52], beats: 1.5, lyric: 'Happy birthday dear Pinky!' },
      { notes: [62, 55], beats: 1.5 },
      { notes: [60, 48], beats: 2.0 },
    ],
  },
  {
    id: 'birthday-box',
    title: 'Happy Birthday Box',
    kind: 'synth',
    bpm: 114,
    steps: BIRTHDAY_STEPS,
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

interface AudioCmd {
  bin: string;
  args: (file: string) => string[];
}

function buildWinMp3Script(file: string): string {
  const escaped = file.replace(/'/g, "''");
  return (
    `$dll = Join-Path $env:TEMP 'tw-winmm.dll'; ` +
    `if (Test-Path $dll) { Add-Type -Path $dll } else { ` +
    `Add-Type -MemberDefinition '[DllImport("winmm.dll", CharSet = CharSet.Unicode)] ` +
    `public static extern int mciSendString(string c, System.Text.StringBuilder r, int l, IntPtr h);' ` +
    `-Name WinMM -Namespace TW -OutputAssembly $dll; ` +
    `Add-Type -Path $dll }; ` +
    `$rc = [TW.WinMM]::mciSendString('open "${escaped}" type mpegvideo alias twmp3', $null, 0, [IntPtr]::Zero); ` +
    `if ($rc -eq 0) { ` +
    `$rc = [TW.WinMM]::mciSendString('play twmp3 wait', $null, 0, [IntPtr]::Zero); ` +
    `[void][TW.WinMM]::mciSendString('close twmp3', $null, 0, [IntPtr]::Zero) ` +
    `}; ` +
    `if ($rc -ne 0) { ` +
    `$w = $null; ` +
    `try { ` +
    `$w = New-Object -ComObject WMPlayer.OCX; ` +
    `$w.settings.autoStart = $true; ` +
    `$w.URL = '${escaped}'; ` +
    `$w.controls.play(); ` +
    `$t = 0; ` +
    `while ($t -lt 160 -and ($w.playState -eq 0 -or $w.playState -eq 9 -or $w.playState -eq 10)) { Start-Sleep -Milliseconds 25; $t++ }; ` +
    `if ($w.playState -ne 3) { exit 1 }; ` +
    `while ($w.playState -eq 3 -or $w.playState -eq 6) { Start-Sleep -Milliseconds 150 } ` +
    `} catch { exit 1 } finally { ` +
    `if ($w) { try { $w.close() } catch {}; try { [void][System.Runtime.InteropServices.Marshal]::ReleaseComObject($w) } catch {} } ` +
    `} ` +
    `}`
  );
}

function detectAudioCommand(format: 'wav' | 'mp3'): AudioCmd | null {
  const plat = process.platform;
  if (plat === 'darwin') {
    return { bin: 'afplay', args: (f) => [f] };
  }
  if (plat === 'win32') {
    if (format === 'wav') {
      return {
        bin: 'powershell',
        args: (f) => [
          '-NoLogo',
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          `(New-Object System.Media.SoundPlayer '${f.replace(/'/g, "''")}').PlaySync()`,
        ],
      };
    }
    return {
      bin: 'powershell',
      args: (f) => ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', buildWinMp3Script(f)],
    };
  }

  const candidates: AudioCmd[] =
    format === 'wav'
      ? [
          { bin: 'pw-play', args: (f) => [f] },
          { bin: 'paplay', args: (f) => [f] },
          { bin: 'aplay', args: (f) => ['-q', f] },
          { bin: 'ffplay', args: (f) => ['-nodisp', '-autoexit', '-loglevel', 'quiet', f] },
          { bin: 'mpv', args: (f) => ['--no-video', '--really-quiet', f] },
          { bin: 'cvlc', args: (f) => ['--play-and-exit', '--quiet', '--intf', 'dummy', f] },
          { bin: 'gst-play-1.0', args: (f) => ['--quiet', f] },
        ]
      : [
          { bin: 'ffplay', args: (f) => ['-nodisp', '-autoexit', '-loglevel', 'quiet', f] },
          { bin: 'mpv', args: (f) => ['--no-video', '--really-quiet', f] },
          { bin: 'mpg123', args: (f) => ['-q', f] },
          { bin: 'cvlc', args: (f) => ['--play-and-exit', '--quiet', '--intf', 'dummy', f] },
          { bin: 'gst-play-1.0', args: (f) => ['--quiet', f] },
          { bin: 'pw-play', args: (f) => [f] },
          { bin: 'paplay', args: (f) => [f] },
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

export function getPersistentAudioCachePath(trackId: string, customAudioUrl?: string): string {
  const urlHash = crypto
    .createHash('sha256')
    .update(customAudioUrl || trackId)
    .digest('hex')
    .slice(0, 10);
  const fileName = `${trackId}-${urlHash}.mp3`;
  try {
    const home = os.homedir();
    if (process.platform === 'win32') {
      const base = process.env.LOCALAPPDATA || (home ? path.join(home, 'AppData', 'Local') : '');
      if (base) return path.join(base, 'terminal-wishes', 'cache', fileName);
    } else {
      const base = process.env.XDG_CACHE_HOME || (home ? path.join(home, '.cache') : '');
      if (base) return path.join(base, 'terminal-wishes', fileName);
    }
  } catch {
    // fallback below
  }
  return path.join(os.tmpdir(), `tw-audio-${fileName}`);
}

const activeJukeboxes = new Set<AudioJukebox>();
let exitHookRegistered = false;

export function cleanupAllAudio(): void {
  for (const jb of activeJukeboxes) {
    jb.cleanup();
  }
}

function ensureProcessExitHook(): void {
  if (exitHookRegistered) return;
  exitHookRegistered = true;
  process.on('exit', cleanupAllAudio);
}

export class AudioJukebox {
  private activeChildren = new Set<ChildProcess>();
  private chimeChildren = new Set<ChildProcess>();
  private loopTimer: NodeJS.Timeout | null = null;
  private tempFiles = new Set<string>();
  private inFlightDownloads = new Map<string, Promise<string | null>>();
  private playing = false;
  private generation = 0;
  private wavCmd = detectAudioCommand('wav');
  private mp3Cmd = detectAudioCommand('mp3');

  constructor() {
    activeJukeboxes.add(this);
    ensureProcessExitHook();
  }

  hasSystemAudio(): boolean {
    return this.wavCmd !== null || this.mp3Cmd !== null;
  }

  canPlayTrack(track: JukeboxTrack, customAudioUrl?: string): boolean {
    if (track.kind === 'synth') {
      return this.wavCmd !== null;
    }
    return this.mp3Cmd !== null && Boolean(customAudioUrl);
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

  private findLocalMp3(track: JukeboxTrack): string | null {
    if (!track.localRelPath) return null;
    const candidates = [path.resolve(process.cwd(), track.localRelPath)];
    try {
      const here = path.dirname(fileURLToPath(import.meta.url));
      candidates.push(path.resolve(here, '..', '..', track.localRelPath));
    } catch {
      // ignore if import.meta.url cannot be resolved
    }
    for (const c of candidates) {
      try {
        if (fs.statSync(c).size > 0) return c;
      } catch {
        // continue
      }
    }
    return null;
  }

  private winHelperWarmed = false;

  private prewarmWinMp3Helper(): void {
    if (process.platform !== 'win32' || this.winHelperWarmed) return;
    this.winHelperWarmed = true;
    try {
      const dllPath = path.join(os.tmpdir(), 'tw-winmm.dll');
      if (fs.existsSync(dllPath)) return;
      const script =
        `$d = Join-Path $env:TEMP 'tw-winmm.dll'; ` +
        `if (!(Test-Path $d)) { ` +
        `Add-Type -MemberDefinition '[DllImport("winmm.dll", CharSet = CharSet.Unicode)] ` +
        `public static extern int mciSendString(string c, System.Text.StringBuilder r, int l, IntPtr h);' ` +
        `-Name WinMM -Namespace TW -OutputAssembly $d }`;
      const p = spawn('powershell', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', script], {
        stdio: 'ignore',
        detached: false,
      });
      p.unref();
    } catch {
      // ignore prewarm errors
    }
  }

  async prefetchTrack(track: JukeboxTrack, customAudioUrl?: string): Promise<string | null> {
    this.prewarmWinMp3Helper();
    if (track.kind !== 'mp3' || !customAudioUrl) return null;

    const local = this.findLocalMp3(track);
    if (local) return local;

    const urlHash = crypto
      .createHash('sha256')
      .update(customAudioUrl || track.id)
      .digest('hex')
      .slice(0, 10);
    const cachePath = getPersistentAudioCachePath(track.id, customAudioUrl);
    const tmpFallbackPath = path.join(os.tmpdir(), `tw-audio-${track.id}-${urlHash}.mp3`);

    for (const candidate of [cachePath, tmpFallbackPath]) {
      try {
        if (fs.statSync(candidate).size > 0) {
          return candidate;
        }
      } catch {
        // not cached yet
      }
    }

    const cacheKey = `${track.id}:${customAudioUrl}`;
    const existing = this.inFlightDownloads.get(cacheKey);
    if (existing) return existing;

    const writeAtomic = (dest: string, buf: Buffer): boolean => {
      const tmp = `${dest}.tmp.${process.pid}`;
      try {
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(tmp, buf);
        fs.renameSync(tmp, dest);
        return true;
      } catch {
        return false;
      } finally {
        try {
          if (fs.existsSync(tmp)) fs.unlinkSync(tmp);
        } catch {}
      }
    };

    const promise = (async (): Promise<string | null> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      timer.unref?.();
      try {
        const res = await fetch(customAudioUrl, { signal: controller.signal });
        if (!res.ok) return null;
        const buf = Buffer.from(await res.arrayBuffer());
        if (buf.length === 0) return null;
        if (writeAtomic(cachePath, buf)) return cachePath;
        if (writeAtomic(tmpFallbackPath, buf)) return tmpFallbackPath;
        return null;
      } catch {
        return null;
      } finally {
        clearTimeout(timer);
        this.inFlightDownloads.delete(cacheKey);
      }
    })();

    this.inFlightDownloads.set(cacheKey, promise);
    return promise;
  }

  private killChildProcess(p: ChildProcess): void {
    if (p.pid && process.platform === 'win32') {
      try {
        spawnSync('taskkill', ['/T', '/F', '/PID', String(p.pid)], { stdio: 'ignore' });
      } catch {
        // fallback below
      }
    }
    try {
      p.kill('SIGKILL');
    } catch {
      // already exited
    }
  }

  private spawnAudioLoop(cmd: AudioCmd, filePath: string, myGen: number, deleteOnStop: boolean): void {
    const spawnLoop = () => {
      // Generation check guarantees stale track closures NEVER respawn
      if (myGen !== this.generation || !this.playing) return;

      const startedAt = Date.now();
      const p = spawn(cmd.bin, cmd.args(filePath), {
        stdio: 'ignore',
        detached: false,
      });
      this.activeChildren.add(p);

      p.on('error', () => {
        this.activeChildren.delete(p);
      });
      p.on('exit', (code) => {
        this.activeChildren.delete(p);
        // Abort respawning on fast non-zero failure (e.g., missing codec/decoder)
        if (code !== 0 && code !== null && Date.now() - startedAt < 500) {
          if (myGen === this.generation) {
            this.playing = false;
          }
          if (deleteOnStop) {
            try { fs.unlinkSync(filePath); } catch {}
            this.tempFiles.delete(filePath);
          }
          return;
        }
        if (myGen === this.generation && this.playing) {
          this.loopTimer = setTimeout(spawnLoop, 180);
          this.loopTimer.unref();
        } else if (deleteOnStop) {
          try { fs.unlinkSync(filePath); } catch {}
          this.tempFiles.delete(filePath);
        }
      });
    };

    spawnLoop();
  }

  playBlowoutChime(): Promise<void> {
    const wavCmd = this.wavCmd;
    if (!wavCmd) return Promise.resolve();
    return new Promise((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        clearTimeout(safetyTimer);
        resolve();
      };
      const safetyTimer = setTimeout(finish, 4500);
      safetyTimer.unref?.();

      try {
        const wav = synthesizeWav(BLOWOUT_CHIME_STEPS, 136, 1);
        const tmp = path.join(os.tmpdir(), `tw-chime-${process.pid}-${Date.now()}.wav`);
        fs.writeFileSync(tmp, wav);
        this.tempFiles.add(tmp);

        const p = spawn(wavCmd.bin, wavCmd.args(tmp), {
          stdio: 'ignore',
          detached: false,
        });
        this.chimeChildren.add(p);

        const done = () => {
          this.chimeChildren.delete(p);
          try { fs.unlinkSync(tmp); } catch {}
          this.tempFiles.delete(tmp);
          finish();
        };
        p.on('error', done);
        p.on('exit', done);
      } catch {
        // Fail silently on headless hosts without audio sink
        finish();
      }
    });
  }

  startTrack(track: JukeboxTrack, customAudioUrl?: string, onUnavailable?: () => void): boolean {
    this.stop();
    const myGen = this.generation;
    this.playing = true;

    if (track.kind === 'mp3') {
      if (!this.canPlayTrack(track, customAudioUrl) || !this.mp3Cmd) {
        this.playing = false;
        return false;
      }
      const cmd = this.mp3Cmd;
      void this.prefetchTrack(track, customAudioUrl).then((mp3Path) => {
        if (myGen !== this.generation || !this.playing) return;
        if (!mp3Path) {
          this.playing = false;
          onUnavailable?.();
          return;
        }
        this.spawnAudioLoop(cmd, mp3Path, myGen, false);
      });
      return true;
    }

    if (!this.wavCmd) return false;
    try {
      const wav = synthesizeWav(track.steps, track.bpm, 2);
      const tmp = path.join(os.tmpdir(), `tw-track-${track.id}-${process.pid}-${myGen}.wav`);
      fs.writeFileSync(tmp, wav);
      this.tempFiles.add(tmp);
      this.spawnAudioLoop(this.wavCmd, tmp, myGen, true);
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
    for (const p of this.chimeChildren) {
      this.killChildProcess(p);
    }
    this.chimeChildren.clear();
    for (const file of this.tempFiles) {
      try {
        fs.unlinkSync(file);
      } catch {}
    }
    this.tempFiles.clear();
    activeJukeboxes.delete(this);
  }
}
