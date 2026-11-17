import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import TextInput from 'ink-text-input';
import { Chalk } from 'chalk';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { useTerminalSize } from '../ui/useTerminalSize.js';
import { decryptOpenSSL } from '../core/crypto.js';
import { getChalkInstance, getPalette, renderGradientLine } from './palettes.js';
import {
  FireworksEngine,
  getGiftBoxFrame,
  getPixelCakeFrame,
  osc8Link,
  renderEqualizerBar,
  renderSleekPixelBanner,
} from './graphics.js';
import { ICONS } from './icons.js';
import { AudioJukebox, getTrackCueAt, JUKEBOX_TRACKS } from './audio.js';
import {
  buildAsciiCertificate,
  FEATURE_FLAGS,
  QUIZ_QUESTIONS,
  RELEASE_CHANGELOG,
  renderHexDecodeLine,
  SECRET_DECODER_TEXT,
  TREAT_OPTIONS,
  WISH_JAR_CARDS,
  wrapNoteText,
} from './extras.js';

const chalk = getChalkInstance();

export interface WishPayload {
  isEncrypted: boolean;
  ciphertext: string;
  plaintext: string;
  hint: string;
  theme: string;
  animationType: string;
  typingSpeed: number;
  soundBell: boolean;
  interactiveBlowout: boolean;
  recipient: string;
  recipientHandle?: string;
  recipientUrl?: string;
  occasion: string;
  targetDate: string;
  sender: string;
  senderHandle?: string;
  senderUrl?: string;
  githubUrl?: string;
  version?: string;
  customAudioUrl?: string;
  bannerTitle?: string;
  banner: string;
  compactBanner: string;
  footer: string;
}

type Stage = 'passcode' | 'boot' | 'gift' | 'gift_open' | 'cake' | 'blowout' | 'card';
type Tab = 0 | 1 | 2 | 3 | 4 | 5;

const THEME_ORDER = ['celebration', 'aurora', 'cyberpunk', 'amber', 'matrix'] as const;
const CONFETTI_CHARS = ['✦', '✧', '★', '·', '˚', '*'];

function formatCountdown(targetDate?: string): string {
  const now = new Date();
  let target = targetDate ? new Date(`${targetDate}T00:00:00`) : new Date(now.getFullYear(), 11, 1);
  if (Number.isNaN(target.getTime())) {
    target = new Date(now.getFullYear(), 11, 1);
  }
  if (now.getMonth() === target.getMonth() && now.getDate() === target.getDate()) {
    return `${ICONS.star} Happy Dec 01!`;
  }
  const diff = target.getTime() - now.getTime();
  if (diff <= 0) {
    return targetDate || 'Dec 01';
  }
  const totalSec = Math.floor(diff / 1000);
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return `${d}d ${String(h).padStart(2, '0')}h ${String(m).padStart(2, '0')}m ${String(s).padStart(2, '0')}s to Dec 01`;
}

function makeSparkleStrip(
  width: number,
  tick: number,
  colors: string[],
  dense = false
): string {
  const out: string[] = [];
  for (let i = 0; i < width; i++) {
    const hash = (i * 7 + tick * 2) % (dense ? 5 : 15);
    if (hash === 0 || hash === 6 || (dense && hash === 2)) {
      const ch = CONFETTI_CHARS[(i + tick) % CONFETTI_CHARS.length];
      const col = colors[(i + tick) % colors.length];
      out.push(chalk.hex(col)(ch));
    } else {
      out.push(' ');
    }
  }
  return out.join('');
}

function renderTabPill(label: string, active: boolean, activeHex: string, mutedHex: string): string {
  if (active) {
    return chalk.bgHex(activeHex).hex('#1A1025').bold(` ${label} `);
  }
  return chalk.hex(mutedHex)(` ${label} `);
}

function fitText(text: string, maxLen: number): string {
  if (maxLen <= 1) return '';
  if (text.length <= maxLen) return text;
  return text.slice(0, maxLen - 1) + '…';
}

export const WishPlayer: React.FC<{ payload: WishPayload; onExit?: () => void }> = ({
  payload,
  onExit,
}) => {
  const { exit } = useApp();
  const size = useTerminalSize();

  const initialThemeIdx = Math.max(
    0,
    THEME_ORDER.indexOf((payload.theme || 'celebration').toLowerCase() as (typeof THEME_ORDER)[number])
  );
  const [themeIdx, setThemeIdx] = useState<number>(initialThemeIdx);
  const activeTheme = THEME_ORDER[themeIdx];
  const palette = useMemo(() => getPalette(activeTheme), [activeTheme]);

  const [stage, setStage] = useState<Stage>(payload.isEncrypted ? 'passcode' : 'boot');
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState('');
  const [messageText, setMessageText] = useState(payload.plaintext);

  const [bootProgress, setBootProgress] = useState(0);
  const [tick, setTick] = useState(0);
  const [candlesLit, setCandlesLit] = useState<[boolean, boolean, boolean]>([true, true, true]);
  const [countdownText, setCountdownText] = useState(() => formatCountdown(payload.targetDate));
  const [typedLen, setTypedLen] = useState(0);
  const [tab, setTab] = useState<Tab>(0);

  // Interactive tab & extra states
  const [jarIdx, setJarIdx] = useState(0);
  const [pinnedJarIdxs, setPinnedJarIdxs] = useState<number[]>([]);
  const [treatIdx, setTreatIdx] = useState(0);
  const [voucherClaimed, setVoucherClaimed] = useState(false);
  const [claimCode] = useState(() => `PINKY-DEC01-${Math.floor(1000 + Math.random() * 9000)}`);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState('');
  const [quizDone, setQuizDone] = useState(false);
  const [decodeActive, setDecodeActive] = useState(true);
  const [decodeProgress, setDecodeProgress] = useState(0);
  const [autoFireworks, setAutoFireworks] = useState(true);
  const [confettiTicks, setConfettiTicks] = useState(0);
  const [noteScroll, setNoteScroll] = useState(0);
  const manualScrollRef = useRef(false);

  // Jukebox Audio Engine (pure PCM WAV synth, zero \x07 beeps)
  const audioRef = useRef<AudioJukebox | null>(null);
  if (!audioRef.current) {
    audioRef.current = new AudioJukebox();
  }
  const [jukeboxOn, setJukeboxOn] = useState(false);
  const [trackIdx, setTrackIdx] = useState(0);
  const [jukeboxStartMs, setJukeboxStartMs] = useState(0);
  const jukeboxOnRef = useRef(false);
  const trackIdxRef = useRef(0);
  const userMutedRef = useRef(false);
  const autoStartedCardRef = useRef(false);

  const [toastMsg, setToastMsg] = useState('');
  const toastTimerRef = useRef<NodeJS.Timeout | null>(null);
  const quizTimerRef = useRef<NodeJS.Timeout | null>(null);

  const fwWidth = Math.max(32, Math.min(size.columns - 14, 58));
  const fwHeight = 8;
  const fireworksRef = useRef<FireworksEngine>(new FireworksEngine(fwWidth, fwHeight));
  const [fireworkLines, setFireworkLines] = useState<string[]>([]);

  useEffect(() => {
    fireworksRef.current = new FireworksEngine(fwWidth, fwHeight);
  }, [fwWidth]);

  // Global cleanup on unmount
  useEffect(() => {
    return () => {
      audioRef.current?.cleanup();
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (quizTimerRef.current) clearTimeout(quizTimerRef.current);
    };
  }, []);

  const handleExit = () => {
    audioRef.current?.cleanup();
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (quizTimerRef.current) clearTimeout(quizTimerRef.current);
    if (onExit) onExit();
    else exit();
  };

  // Live 1s countdown clock
  useEffect(() => {
    const id = setInterval(() => {
      setCountdownText(formatCountdown(payload.targetDate));
    }, 1000);
    return () => clearInterval(id);
  }, [payload.targetDate]);

  // Animation heartbeat (~90ms)
  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => (t + 1) % 10000);
      setConfettiTicks((c) => (c > 0 ? c - 1 : 0));
      if (stage === 'blowout' || (stage === 'card' && tab === 5)) {
        if ((stage === 'blowout' || autoFireworks) && Math.random() < 0.24) {
          fireworksRef.current.launchBurst(undefined, undefined, 34, palette.gradient);
        }
        setFireworkLines(fireworksRef.current.step());
      }
    }, 90);
    return () => clearInterval(id);
  }, [stage, tab, autoFireworks, palette.gradient]);

  useEffect(() => {
    if (stage !== 'boot') return;
    setBootProgress(0);
    const id = setInterval(() => {
      setBootProgress((p) => {
        if (p >= 100) {
          clearInterval(id);
          setStage('gift');
          return 100;
        }
        return Math.min(100, p + 10);
      });
    }, 90);
    return () => clearInterval(id);
  }, [stage]);

  useEffect(() => {
    if (stage !== 'gift_open') return;
    const timer = setTimeout(() => {
      setCandlesLit([true, true, true]);
      setStage(payload.animationType === 'cake' ? 'cake' : 'blowout');
    }, 600);
    return () => clearTimeout(timer);
  }, [stage, payload.animationType]);

  useEffect(() => {
    if (stage !== 'blowout') return;
    if (FEATURE_FLAGS.audioJukebox && payload.soundBell) {
      audioRef.current?.playBlowoutChime();
    }
    fireworksRef.current.launchBurst(undefined, undefined, 36, palette.gradient);
    fireworksRef.current.launchBurst(undefined, undefined, 36, palette.gradient);
    setFireworkLines(fireworksRef.current.step());
    const timer = setTimeout(() => {
      setTypedLen(0);
      setStage('card');
    }, 1500);
    return () => clearTimeout(timer);
  }, [stage, payload.soundBell, palette.gradient]);

  // Tab 1 typewriter cadence (tracks wrappedMessage length below)
  const wrappedRightW = size.columns >= 108 ? 74 : Math.max(40, Math.min(size.columns - 4, 76));
  const wrappedMessage = useMemo(
    () => wrapNoteText(messageText, wrappedRightW - 6),
    [messageText, wrappedRightW]
  );

  useEffect(() => {
    if (stage !== 'card' || tab !== 0) return;
    if (typedLen >= wrappedMessage.length) return;
    const ms = Math.max(8, Math.round((payload.typingSpeed || 0.025) * 650));
    const timer = setTimeout(() => {
      setTypedLen((n) => Math.min(wrappedMessage.length, n + 3));
    }, ms);
    return () => clearTimeout(timer);
  }, [stage, tab, typedLen, wrappedMessage.length, payload.typingSpeed]);

  // Tab 5 Hex-to-ASCII decoder progression
  useEffect(() => {
    if (stage !== 'card' || tab !== 4 || !decodeActive) return;
    if (decodeProgress >= 1) return;
    const timer = setTimeout(() => {
      setDecodeProgress((p) => Math.min(1, p + 0.06));
    }, 65);
    return () => clearTimeout(timer);
  }, [stage, tab, decodeActive, decodeProgress]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      setToastMsg('');
      toastTimerRef.current = null;
    }, 3200);
  };

  // Pre-warm custom guitar birthday MP3 in background while boot/cake animations play
  useEffect(() => {
    if (FEATURE_FLAGS.audioJukebox && payload.soundBell && payload.customAudioUrl) {
      void audioRef.current?.prefetchTrack(JUKEBOX_TRACKS[0], payload.customAudioUrl);
    }
  }, [payload.soundBell, payload.customAudioUrl]);

  const startTrackAt = (idx: number): boolean => {
    const safeIdx = ((idx % JUKEBOX_TRACKS.length) + JUKEBOX_TRACKS.length) % JUKEBOX_TRACKS.length;
    const track = JUKEBOX_TRACKS[safeIdx];
    userMutedRef.current = false;
    trackIdxRef.current = safeIdx;
    setTrackIdx(safeIdx);

    const onUnavailable = () => {
      if (userMutedRef.current || trackIdxRef.current !== safeIdx) return;
      if (safeIdx === 0 && JUKEBOX_TRACKS.length > 1) {
        startTrackAt(1);
        return;
      }
      jukeboxOnRef.current = false;
      setJukeboxOn(false);
    };

    const started = audioRef.current?.startTrack(track, payload.customAudioUrl, onUnavailable) ?? false;
    jukeboxOnRef.current = true;
    setJukeboxStartMs(Date.now());
    setJukeboxOn(true);
    return started;
  };

  // Auto-start music by default when entering the message card stage
  useEffect(() => {
    if (stage !== 'card' || autoStartedCardRef.current) return;
    autoStartedCardRef.current = true;
    if (!FEATURE_FLAGS.audioJukebox || !payload.soundBell || userMutedRef.current || jukeboxOnRef.current) {
      return;
    }
    const defaultIdx = audioRef.current?.canPlayTrack(JUKEBOX_TRACKS[0], payload.customAudioUrl) ? 0 : 1;
    startTrackAt(defaultIdx);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  const toggleJukebox = () => {
    if (!FEATURE_FLAGS.audioJukebox) return;
    if (jukeboxOnRef.current) {
      userMutedRef.current = true;
      audioRef.current?.stop();
      jukeboxOnRef.current = false;
      setJukeboxOn(false);
      showToast(`${ICONS.music} Music muted`);
    } else {
      const idx = trackIdxRef.current;
      const track = JUKEBOX_TRACKS[idx];
      const started = startTrackAt(idx);
      showToast(
        started
          ? `${ICONS.music} Playing: ${track.title}`
          : `${ICONS.music} Visual score: ${track.title}`
      );
    }
  };

  const nextTrack = () => {
    if (!FEATURE_FLAGS.audioJukebox) return;
    const nextIdx = (trackIdxRef.current + 1) % JUKEBOX_TRACKS.length;
    const track = JUKEBOX_TRACKS[nextIdx];
    const started = startTrackAt(nextIdx);
    showToast(
      started
        ? `${ICONS.music} Track ${nextIdx + 1}/${JUKEBOX_TRACKS.length}: ${track.title}`
        : `${ICONS.music} Score ${nextIdx + 1}/${JUKEBOX_TRACKS.length}: ${track.title}`
    );
  };

  const saveKeepsake = () => {
    if (!FEATURE_FLAGS.keepsakeExport) return;
    try {
      const target = path.join(os.homedir(), 'pinky-dec01-wish.txt');
      const pinnedWishes = pinnedJarIdxs.map((idx) => WISH_JAR_CARDS[idx]).filter(Boolean);
      const cert = buildAsciiCertificate({
        recipient: payload.recipient,
        recipientHandle: (payload.recipientHandle || 'dissanayakepinky').replace(/^@+/, ''),
        targetDate: payload.targetDate || '2026-12-01',
        sender: payload.sender || 'Unahapuluwa',
        senderHandle: (payload.senderHandle || 'dulithdivisekara').replace(/^@+/, ''),
        messageText,
        pinnedWishes,
        claimedTreat: voucherClaimed ? TREAT_OPTIONS[treatIdx].name : undefined,
        claimCode: voucherClaimed ? claimCode : undefined,
        footer: payload.footer || 'Signed: Dulith Divisekara  •  Dec 01 Edition',
      });
      fs.writeFileSync(target, cert, 'utf8');
      showToast(`${ICONS.save} Saved ~/pinky-dec01-wish.txt`);
    } catch {
      showToast(`${ICONS.secret} Could not write keepsake file.`);
    }
  };

  const answerQuiz = (choiceIdx: number) => {
    if (quizDone) return;
    const current = QUIZ_QUESTIONS[quizIdx];
    const correct = choiceIdx === current.answer;
    if (correct) setQuizScore((s) => s + 1);
    setQuizFeedback(correct ? current.okMsg : current.failMsg);

    if (quizIdx + 1 >= QUIZ_QUESTIONS.length) {
      setQuizDone(true);
    } else {
      if (quizTimerRef.current) clearTimeout(quizTimerRef.current);
      quizTimerRef.current = setTimeout(() => {
        setQuizIdx((i) => i + 1);
        setQuizFeedback('');
        quizTimerRef.current = null;
      }, 950);
    }
  };

  useInput((input, key) => {
    if (stage === 'passcode') return;

    if (input === 'q' || input === 'Q' || (key.ctrl && input === 'c')) {
      handleExit();
      return;
    }

    if (stage === 'gift' && (key.return || input === ' ')) {
      setStage('gift_open');
      return;
    }

    if (stage === 'cake') {
      if (key.return || input === ' ') {
        setStage('blowout');
        return;
      }
      if (input === '1' || input === '2' || input === '3') {
        const idx = Number(input) - 1;
        setCandlesLit((prev) => {
          const next: [boolean, boolean, boolean] = [...prev];
          next[idx] = !next[idx];
          if (!next[0] && !next[1] && !next[2]) {
            setTimeout(() => setStage('blowout'), 120);
          }
          return next;
        });
        return;
      }
    }

    if (stage === 'card') {
      const lower = input.toLowerCase();

      if (lower === 't') {
        const nextIdx = (themeIdx + 1) % THEME_ORDER.length;
        setThemeIdx(nextIdx);
        showToast(`${ICONS.palette} Theme switched to ${THEME_ORDER[nextIdx]}`);
        return;
      }
      if (lower === 'm' && FEATURE_FLAGS.audioJukebox) {
        toggleJukebox();
        return;
      }
      if (lower === 'j' && FEATURE_FLAGS.audioJukebox) {
        nextTrack();
        return;
      }
      if (lower === 'k') {
        setConfettiTicks(34);
        fireworksRef.current.launchBurst(undefined, undefined, 36, palette.gradient);
        setFireworkLines(fireworksRef.current.step());
        showToast(`${ICONS.sparkle} Confetti shower launched!`);
        return;
      }
      if (lower === 'e' && FEATURE_FLAGS.keepsakeExport) {
        saveKeepsake();
        return;
      }
      if (lower === 'u' && FEATURE_FLAGS.secretToast) {
        showToast(`${ICONS.star} Unahapuluwa bonus: 27th luck, ace those finals & eat on time!`);
        return;
      }
      if (lower === 'r') {
        setCandlesLit([true, true, true]);
        setNoteScroll(0);
        manualScrollRef.current = false;
        setStage('cake');
        return;
      }
      if (lower === 's') {
        setTypedLen(wrappedMessage.length);
        return;
      }

      if (input === '1') { setTab(0); return; }
      if (input === '2') { setTab(1); return; }
      if (input === '3') { setTab(2); return; }
      if (input === '4') { setTab(3); return; }
      if (input === '5') { setTab(4); return; }
      if (input === '6') {
        fireworksRef.current.launchBurst(undefined, undefined, 34, palette.gradient);
        setFireworkLines(fireworksRef.current.step());
        setTab(5);
        return;
      }
      if (key.leftArrow) {
        setTab((t) => ((t + 5) % 6) as Tab);
        return;
      }
      if (key.rightArrow || key.tab) {
        setTab((t) => ((t + 1) % 6) as Tab);
        return;
      }

      if (tab === 0) {
        if (input === ' ') {
          setTypedLen(wrappedMessage.length);
        } else if (key.upArrow) {
          manualScrollRef.current = true;
          setNoteScroll((s) => Math.max(0, s - 1));
        } else if (key.downArrow) {
          manualScrollRef.current = true;
          setNoteScroll((s) => Math.min(maxNoteScroll, s + 1));
        }
      } else if (tab === 1) {
        if (input === ' ' || lower === 'n') {
          setJarIdx((i) => (i + 1) % WISH_JAR_CARDS.length);
        } else if (lower === 'p' && FEATURE_FLAGS.wishJarPinning) {
          setPinnedJarIdxs((prev) => {
            const exists = prev.includes(jarIdx);
            const next = exists ? prev.filter((x) => x !== jarIdx) : [...prev, jarIdx];
            showToast(
              exists
                ? `${ICONS.pin} Unpinned (${next.length} saved)`
                : `${ICONS.pin} Pinned #${jarIdx + 1} (${next.length} saved)`
            );
            return next;
          });
        }
      } else if (tab === 2 && FEATURE_FLAGS.treatVoucher) {
        if (key.upArrow && !voucherClaimed) {
          setTreatIdx((i) => (i + TREAT_OPTIONS.length - 1) % TREAT_OPTIONS.length);
        } else if (key.downArrow && !voucherClaimed) {
          setTreatIdx((i) => (i + 1) % TREAT_OPTIONS.length);
        } else if (lower === 'c' || key.return) {
          setVoucherClaimed(true);
        } else if (lower === 'x' && voucherClaimed) {
          setVoucherClaimed(false);
          showToast(`${ICONS.secret} Voucher unlocked — pick another treat!`);
        }
      } else if (tab === 3 && FEATURE_FLAGS.miniQuiz) {
        if (quizDone && lower === 'n') {
          if (quizTimerRef.current) clearTimeout(quizTimerRef.current);
          setQuizIdx(0);
          setQuizScore(0);
          setQuizFeedback('');
          setQuizDone(false);
        } else if (lower === 'a') {
          answerQuiz(0);
        } else if (lower === 'b') {
          answerQuiz(1);
        } else if (lower === 'c') {
          answerQuiz(2);
        }
      } else if (tab === 4 && FEATURE_FLAGS.releaseNotes) {
        if (lower === 'd' || input === ' ') {
          setDecodeProgress(0);
          setDecodeActive(true);
        }
      } else if (tab === 5 && FEATURE_FLAGS.fireworksShow) {
        if (input === ' ' || lower === 'f') {
          fireworksRef.current.launchBurst(undefined, undefined, 36, palette.gradient);
          fireworksRef.current.launchBurst(undefined, undefined, 36, palette.gradient);
        } else if (lower === 'a') {
          setAutoFireworks((v) => !v);
        }
      }
    }
  });

  const handlePassSubmit = (val: string) => {
    const res = decryptOpenSSL(payload.ciphertext, val);
    if (res.ok && res.plaintext.startsWith('WISH_OK\n')) {
      setMessageText(res.plaintext.slice('WISH_OK\n'.length));
      setPassError('');
      setStage('boot');
    } else {
      setPassError('Incorrect passcode — try again!');
      setPassInput('');
    }
  };

  const isWide = size.columns >= 108;
  const leftW = 31;
  const rightW = isWide ? 74 : Math.max(40, Math.min(size.columns - 4, 76));
  const totalW = isWide ? leftW + 1 + rightW : rightW;
  const isShort = size.rows <= 26;
  const isCompact = size.columns < 62 || isShort;

  const sparkleColors = [palette.primaryHex, palette.secondaryHex, palette.accentHex];
  const bannerTitle = payload.bannerTitle || `HAPPY ${payload.occasion.toUpperCase()} ${payload.recipient.toUpperCase()}`;
  const bannerLines = renderSleekPixelBanner(
    bannerTitle,
    Math.floor(tick / 2),
    palette.gradient,
    Math.max(28, totalW - 8)
  );

  const giftLines = getGiftBoxFrame(Math.floor(tick / 2), stage === 'gift_open', activeTheme);
  const cakeLines = getPixelCakeFrame(Math.floor(tick / 2), stage === 'blowout', activeTheme, candlesLit);

  const navDivider = '─'.repeat(Math.max(20, rightW - 6));
  const leftDivider = '─'.repeat(leftW - 4);
  const senderName = payload.sender || 'Unahapuluwa';
  const senderHandle = (payload.senderHandle || 'dulithdivisekara').replace(/^@+/, '');
  const recipientHandle = (payload.recipientHandle || 'dissanayakepinky').replace(/^@+/, '');
  const versionStr = payload.version || 'v1.9.1';
  const githubTarget = payload.githubUrl || 'https://github.com/dulithdivisekara';

  const recipientInstaLink = osc8Link(`${ICONS.profile} ${recipientHandle}`, payload.recipientUrl);
  const senderInstaLink = osc8Link(senderHandle, payload.senderUrl);
  const githubAuthorLink = osc8Link('Signed: Dulith Divisekara', githubTarget);
  const githubVersionLink = osc8Link(`${ICONS.command} ${versionStr}`, githubTarget);

  const currentTrack = JUKEBOX_TRACKS[trackIdx];
  const trackCue = useMemo(
    () =>
      jukeboxOn
        ? getTrackCueAt(currentTrack, Date.now() - jukeboxStartMs)
        : { lyric: `${currentTrack.title} [press M]`, pitchNorm: 0.4, beatPulse: 0.2 },
    // Re-evaluate smoothly on animation tick when active
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [jukeboxOn, currentTrack, jukeboxStartMs, tick]
  );

  const notePct = wrappedMessage.length > 0 ? Math.min(100, Math.round((typedLen / wrappedMessage.length) * 100)) : 100;
  const maxNoteLines = Math.max(3, size.rows - (isCompact ? 16 : 18));
  const typedNoteLines = wrappedMessage.slice(0, typedLen).split('\n');
  const maxNoteScroll = Math.max(0, typedNoteLines.length - maxNoteLines);
  const clampedNoteScroll = manualScrollRef.current
    ? Math.min(noteScroll, maxNoteScroll)
    : maxNoteScroll;
  const visibleNoteText = typedNoteLines
    .slice(clampedNoteScroll, clampedNoteScroll + maxNoteLines)
    .join('\n');

  useEffect(() => {
    if (!manualScrollRef.current) {
      setNoteScroll(maxNoteScroll);
    } else if (noteScroll > maxNoteScroll) {
      setNoteScroll(maxNoteScroll);
    }
  }, [maxNoteScroll, noteScroll]);

  const quizRank =
    quizScore === QUIZ_QUESTIONS.length
      ? 'Senior Lecturer Supreme'
      : quizScore >= 2
        ? '27 Going on 16 VIP'
        : 'Certified Dec 01 Legend';

  return (
    <Box
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      width={size.columns}
      minHeight={Math.max(size.rows - 2, 22)}
    >
      {stage === 'passcode' && (
        <Box
          flexDirection="column"
          alignItems="center"
          width={Math.min(54, size.columns - 4)}
          borderStyle="round"
          borderColor={palette.borderInk}
          paddingX={2}
          paddingY={1}
        >
          <Text>{renderGradientLine(`LOCKED WISH FOR ${payload.recipient.toUpperCase()}`, palette.gradient)}</Text>
          {payload.hint ? (
            <Box marginTop={1}>
              <Text color={palette.secondaryHex}>Hint: {payload.hint}</Text>
            </Box>
          ) : null}
          <Box marginTop={1}>
            <Text color={palette.accentHex}>Passcode: </Text>
            <TextInput
              value={passInput}
              onChange={setPassInput}
              onSubmit={handlePassSubmit}
              mask="*"
            />
          </Box>
          {passError ? (
            <Box marginTop={1}>
              <Text color="red">{passError}</Text>
            </Box>
          ) : null}
        </Box>
      )}

      {stage === 'boot' && (
        <Box
          flexDirection="column"
          width={Math.min(60, size.columns - 4)}
          borderStyle="round"
          borderColor={palette.cardBorderInk}
          paddingX={2}
          paddingY={1}
        >
          <Text>{renderGradientLine(`from ${senderName.toLowerCase()} // special delivery`, palette.gradient)}</Text>
          <Box marginTop={1} flexDirection="column">
            <Text color={palette.secondaryHex}>
              {bootProgress >= 20 ? ICONS.save : ICONS.dot} connecting for {payload.recipient}...
            </Text>
            <Text color={palette.primaryHex}>
              {bootProgress >= 50 ? ICONS.save : ICONS.dot} warming music box synth & pixel engine
            </Text>
            <Text color={palette.accentHex}>
              {bootProgress >= 80 ? ICONS.save : ICONS.dot} wrapping parcel for {payload.targetDate || 'Dec 01'}
            </Text>
          </Box>
          <Box marginTop={1}>
            <Text>
              {renderGradientLine(
                '█'.repeat(Math.round(bootProgress / 5)) + '░'.repeat(20 - Math.round(bootProgress / 5)),
                palette.gradient
              )}{' '}
              <Text color={palette.accentHex}>{bootProgress}%</Text>
            </Text>
          </Box>
        </Box>
      )}

      {(stage === 'gift' || stage === 'gift_open') && (
        <Box
          flexDirection="column"
          alignItems="center"
          width={Math.min(60, size.columns - 4)}
          borderStyle="round"
          borderColor={stage === 'gift_open' ? palette.accentHex : palette.borderInk}
          paddingX={2}
          paddingY={1}
        >
          <Text color={palette.mutedHex}>
            Parcel ID: DEC01-PKY  {ICONS.dot}  From: {senderName} ({senderHandle})
          </Text>
          <Box marginTop={1}>
            <Text>{makeSparkleStrip(42, Math.floor(tick / 2), sparkleColors, stage === 'gift_open')}</Text>
          </Box>
          <Box marginY={1} flexDirection="column" alignItems="center">
            {giftLines.map((line, i) => (
              <Text key={i}>{line}</Text>
            ))}
          </Box>
          <Text bold color={palette.accentHex}>
            {stage === 'gift_open'
              ? `Unwrapping your surprise from ${senderName}...`
              : `A ${payload.targetDate || 'Dec 1'} parcel arrived for ${payload.recipient}!`}
          </Text>
          {stage === 'gift' ? (
            <Box marginTop={1}>
              <Text color={palette.secondaryHex}>Press [ENTER] or [SPACE] to unwrap</Text>
            </Box>
          ) : null}
        </Box>
      )}

      {(stage === 'cake' || stage === 'blowout') && (
        <Box
          flexDirection="column"
          alignItems="center"
          width={Math.min(68, size.columns - 4)}
          borderStyle="round"
          borderColor={palette.borderInk}
          paddingX={2}
          paddingY={1}
        >
          {stage === 'blowout' ? (
            <Box flexDirection="column" alignItems="center">
              {fireworkLines.map((line, i) => (
                <Text key={i}>{line}</Text>
              ))}
            </Box>
          ) : (
            <Text>{makeSparkleStrip(48, Math.floor(tick / 2), sparkleColors)}</Text>
          )}
          <Box marginY={1} flexDirection="column" alignItems="center">
            {cakeLines.map((line, i) => (
              <Text key={i}>{line}</Text>
            ))}
          </Box>
          {stage === 'cake' ? (
            <Box flexDirection="column" alignItems="center">
              <Text color={palette.accentHex} bold>
                Make a wish &amp; press [SPACE] or [ENTER] to blow out!
              </Text>
              <Text color={palette.mutedHex}>
                (or toggle individual candles with [1] [2] [3])
              </Text>
            </Box>
          ) : (
            <Text>{renderGradientLine(`${ICONS.sparkle} Wish made! Opening your card... ${ICONS.sparkle}`, palette.gradient)}</Text>
          )}
          <Box marginTop={1}>
            <Text>{makeSparkleStrip(48, Math.floor(tick / 2) + 3, sparkleColors, stage === 'blowout')}</Text>
          </Box>
        </Box>
      )}

      {stage === 'card' && (
        <Box flexDirection="column" alignItems="center" width={totalW}>
          {/* Unified Header Card */}
          <Box
            flexDirection="column"
            alignItems="center"
            width={totalW}
            borderStyle="round"
            borderColor={palette.borderInk}
            paddingX={2}
            paddingY={isShort ? 0 : 1}
          >
            {confettiTicks > 0 ? (
              <Box marginBottom={1}>
                <Text>{makeSparkleStrip(Math.max(24, totalW - 8), tick, sparkleColors, true)}</Text>
              </Box>
            ) : null}
            {isCompact ? (
              <Text bold color={palette.primaryHex}>
                {ICONS.sparkle} {bannerTitle} {ICONS.sparkle}
              </Text>
            ) : (
              <Box flexDirection="column" alignItems="center">
                {bannerLines.map((line, i) => (
                  <Text key={i}>{line}</Text>
                ))}
              </Box>
            )}
            <Box marginTop={1}>
              <Text color={palette.mutedHex}>
                {makeSparkleStrip(isWide ? 7 : 3, Math.floor(tick / 2), sparkleColors, confettiTicks > 0)}{' '}
                <Text color={palette.accentHex}>{countdownText}</Text>
                <Text color={palette.mutedHex}>  •  </Text>
                <Text color={palette.secondaryHex}>From {senderName}</Text>
                <Text color={palette.mutedHex}>  •  </Text>
                <Text color={palette.primaryHex}>{recipientInstaLink}</Text>{' '}
                {makeSparkleStrip(isWide ? 7 : 3, Math.floor(tick / 2) + 4, sparkleColors, confettiTicks > 0)}
              </Text>
            </Box>
            {confettiTicks > 0 ? (
              <Box>
                <Text>{makeSparkleStrip(Math.max(24, totalW - 8), tick + 5, sparkleColors, true)}</Text>
              </Box>
            ) : null}
          </Box>

          {/* Compact Telemetry Strip for narrow terminals (< 108 cols) */}
          {!isWide ? (
            <Box
              width={totalW}
              borderStyle="round"
              borderColor={palette.cardBorderInk}
              paddingX={2}
              justifyContent="space-between"
            >
              <Text color={palette.secondaryHex}>
                {ICONS.occasion} {payload.recipient} • {ICONS.palette} {activeTheme} • {ICONS.profile} {senderInstaLink}
              </Text>
              <Text color={jukeboxOn ? palette.accentHex : palette.mutedHex}>
                {ICONS.music} {jukeboxOn ? fitText(trackCue.lyric, 22) : 'OFF'}
              </Text>
            </Box>
          ) : null}

          {/* Bento Row */}
          <Box
            flexDirection={isWide ? 'row' : 'column'}
            alignItems={isWide ? 'stretch' : 'center'}
            width={totalW}
            gap={1}
          >
            {isWide ? (
              <Box
                flexDirection="column"
                alignItems="center"
                justifyContent="space-between"
                width={leftW}
                minHeight={isWide && !isShort ? Math.min(22, Math.max(12, size.rows - 13)) : undefined}
                borderStyle="round"
                borderColor={palette.cardBorderInk}
                paddingX={1}
                paddingY={isShort ? 0 : 1}
              >
                <Text>{renderGradientLine(`${ICONS.star} DEC 01 SPECIAL ${ICONS.star}`, palette.gradient)}</Text>
                <Box flexDirection="column" alignItems="center" marginY={1}>
                  {cakeLines.map((line, i) => (
                    <Text key={i}>{line}</Text>
                  ))}
                </Box>
                <Box flexDirection="column" width={leftW - 4}>
                  {FEATURE_FLAGS.audioJukebox && jukeboxOn ? (
                    <Box flexDirection="column" marginBottom={1}>
                      <Text color={palette.accentHex}>
                        {ICONS.note} {fitText(trackCue.lyric, leftW - 6)}
                      </Text>
                      <Text>
                        {ICONS.music}{' '}
                        {renderEqualizerBar(
                          tick,
                          leftW - 6,
                          true,
                          palette.gradient,
                          trackCue.pitchNorm,
                          trackCue.beatPulse
                        )}
                      </Text>
                    </Box>
                  ) : null}
                  <Text color={palette.mutedHex}>{leftDivider}</Text>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>{ICONS.occasion} To</Text>
                    <Text color="white" bold>{payload.recipient}</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>{ICONS.calendar} Date</Text>
                    <Text color={palette.accentHex}>Dec 01</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>{ICONS.palette} Theme</Text>
                    <Text color={palette.primaryHex}>{activeTheme}</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>{ICONS.music} Track</Text>
                    <Text color={jukeboxOn ? palette.accentHex : palette.mutedHex}>
                      {jukeboxOn ? fitText(currentTrack.title, 17) : 'Muted [M]'}
                    </Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>{ICONS.profile} From</Text>
                    <Text color={palette.primaryHex} bold>{senderInstaLink}</Text>
                  </Box>
                </Box>
              </Box>
            ) : null}

            <Box
              flexDirection="column"
              justifyContent="space-between"
              width={rightW}
              minHeight={isWide && !isShort ? Math.min(22, Math.max(12, size.rows - 13)) : undefined}
              borderStyle="round"
              borderColor={palette.borderInk}
              paddingX={2}
              paddingY={isShort ? 0 : 1}
            >
              {/* Styled 6-Tab Pill Navbar */}
              <Box flexDirection="column">
                <Box gap={1} flexWrap="wrap">
                  <Text>{renderTabPill('1 Note', tab === 0, palette.primaryHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('2 Wish Jar', tab === 1, palette.secondaryHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('3 Voucher', tab === 2, palette.accentHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('4 Quiz', tab === 3, '#CDB4DB', palette.mutedHex)}</Text>
                  <Text>{renderTabPill('5 Release', tab === 4, '#A8FF78', palette.mutedHex)}</Text>
                  <Text>{renderTabPill('6 Show', tab === 5, '#72EFDD', palette.mutedHex)}</Text>
                </Box>
                <Text color={palette.mutedHex}>{navDivider}</Text>
              </Box>

              {/* Tab Content */}
              <Box flexDirection="column" flexGrow={1} marginY={1}>
                {tab === 0 && (
                  <Box flexDirection="column" justifyContent="space-between" flexGrow={1}>
                    <Box flexDirection="column">
                      <Text color="white">{visibleNoteText}</Text>
                      {typedLen < wrappedMessage.length ? (
                        <Text color={palette.accentHex}>▌</Text>
                      ) : null}
                    </Box>
                    {typedLen < wrappedMessage.length || typedNoteLines.length > maxNoteLines ? (
                      <Box marginTop={1} justifyContent="space-between">
                        {typedLen < wrappedMessage.length ? (
                          <Text color={palette.mutedHex}>
                            {ICONS.secret} Typing {notePct}% — [SPACE]/[S] reveal
                          </Text>
                        ) : (
                          <Text color={palette.mutedHex}>
                            {ICONS.secret} [↑/↓] Scroll ({clampedNoteScroll + 1}-{Math.min(typedNoteLines.length, clampedNoteScroll + maxNoteLines)}/{typedNoteLines.length})
                          </Text>
                        )}
                      </Box>
                    ) : null}
                  </Box>
                )}

                {tab === 1 && (
                  <Box flexDirection="column" alignItems="center" justifyContent="center" gap={1} paddingY={1}>
                    <Text bold color={palette.secondaryHex}>
                      {ICONS.sparkle} Wish Jar ({jarIdx + 1}/{WISH_JAR_CARDS.length})
                      {pinnedJarIdxs.includes(jarIdx) ? `  •  ${ICONS.pin} PINNED` : ''} {ICONS.sparkle}
                    </Text>
                    <Box
                      borderStyle="round"
                      borderColor={pinnedJarIdxs.includes(jarIdx) ? palette.accentHex : palette.cardBorderInk}
                      paddingX={2}
                      paddingY={1}
                      width={Math.min(62, rightW - 6)}
                    >
                      <Text color="white">{WISH_JAR_CARDS[jarIdx]}</Text>
                    </Box>
                    <Text color={palette.accentHex}>
                      [SPACE]/[N] Next Card  •  [P] Pin ({pinnedJarIdxs.length} pinned for certificate)
                    </Text>
                  </Box>
                )}

                {tab === 2 && (
                  <Box flexDirection="column" gap={1}>
                    <Text bold color={palette.accentHex}>
                      {ICONS.star} Pick Your Birthday Treat From {senderName} {ICONS.star}
                    </Text>
                    {TREAT_OPTIONS.map((opt, idx) => {
                      const active = idx === treatIdx;
                      return (
                        <Box key={opt.name} flexDirection="column">
                          <Text bold={active} color={active ? palette.primaryHex : 'white'}>
                            {active ? `${ICONS.secret} ` : '  '}{opt.name}
                          </Text>
                          <Text color={palette.mutedHex}>    {opt.note}</Text>
                        </Box>
                      );
                    })}
                    <Box
                      marginTop={1}
                      borderStyle="double"
                      borderColor={voucherClaimed ? '#38EF7D' : palette.accentHex}
                      paddingX={2}
                      paddingY={0}
                      flexDirection="column"
                      alignItems="center"
                    >
                      {voucherClaimed ? (
                        <Box flexDirection="column" alignItems="center">
                          <Text bold color="#38EF7D">
                            {ICONS.save} CLAIMED: {TREAT_OPTIONS[treatIdx].name}
                          </Text>
                          <Text color={palette.accentHex}>
                            Code: {claimCode}  •  [X] swap treat
                          </Text>
                        </Box>
                      ) : (
                        <Text color={palette.secondaryHex}>
                          Use [↑/↓] to pick &amp; press [C] or [ENTER] to claim!
                        </Text>
                      )}
                    </Box>
                  </Box>
                )}

                {tab === 3 && (
                  <Box flexDirection="column" gap={1}>
                    <Text bold color="#CDB4DB">
                      {ICONS.star} 27th Birthday Best-Friend Quiz {ICONS.star}
                    </Text>
                    {!quizDone ? (
                      <Box flexDirection="column" gap={1}>
                        <Text color="white" bold>{QUIZ_QUESTIONS[quizIdx].q}</Text>
                        {QUIZ_QUESTIONS[quizIdx].opts.map((opt) => (
                          <Text key={opt} color={palette.secondaryHex}>  {opt}</Text>
                        ))}
                        {quizFeedback ? (
                          <Text bold color={palette.accentHex}>{quizFeedback}</Text>
                        ) : (
                          <Text color={palette.mutedHex}>Press [A], [B], or [C] to answer!</Text>
                        )}
                      </Box>
                    ) : (
                      <Box flexDirection="column" gap={1}>
                        <Text bold color="#38EF7D">
                          {ICONS.save} Final Score: {quizScore}/{QUIZ_QUESTIONS.length} — Rank: {quizRank}
                        </Text>
                        <Text color={palette.accentHex}>
                          Press [N] to play again or [6] for the fireworks finale!
                        </Text>
                      </Box>
                    )}
                  </Box>
                )}

                {tab === 4 && (
                  <Box flexDirection="column" gap={1}>
                    <Text bold color="#A8FF78">
                      {ICONS.command} RELEASE v27.0 — PINKY_BIRTHDAY CHANGELOG
                    </Text>
                    <Box flexDirection="column">
                      {RELEASE_CHANGELOG.map((item) => (
                        <Text key={item.tag} color="white">
                          <Text bold color={palette.accentHex}>[{item.tag}]</Text> {item.summary}
                        </Text>
                      ))}
                    </Box>
                    <Box
                      marginTop={1}
                      borderStyle="round"
                      borderColor={palette.cardBorderInk}
                      paddingX={2}
                      paddingY={0}
                      flexDirection="column"
                    >
                      <Text color={palette.secondaryHex}>
                        {ICONS.secret} Encrypted Birthday Note ([D] decode):
                      </Text>
                      <Text bold color={decodeProgress >= 1 ? palette.primaryHex : palette.accentHex}>
                        {renderHexDecodeLine(SECRET_DECODER_TEXT, decodeProgress, tick)}
                      </Text>
                    </Box>
                  </Box>
                )}

                {tab === 5 && (
                  <Box flexDirection="column" alignItems="center">
                    <Box flexDirection="column" alignItems="center">
                      {fireworkLines.map((line, i) => (
                        <Text key={i}>{line}</Text>
                      ))}
                    </Box>
                    <Box marginTop={1}>
                      <Text color={palette.accentHex}>
                        [SPACE]/[F] Launch Burst  •  [A] Auto-Show: {autoFireworks ? 'ON' : 'OFF'}
                      </Text>
                    </Box>
                  </Box>
                )}
              </Box>

              {/* Card Footer + Clickable GitHub Author & Version Links */}
              <Box flexDirection="column">
                <Text color={palette.mutedHex}>{navDivider}</Text>
                <Box justifyContent="space-between">
                  {toastMsg ? (
                    <Text color={palette.accentHex}>{fitText(toastMsg, rightW - 18)}</Text>
                  ) : (
                    <Text color={palette.accentHex}>
                      {githubAuthorLink}  <Text color={palette.mutedHex}>•  Dec 01 Edition</Text>
                    </Text>
                  )}
                  <Text color={palette.secondaryHex}>{githubVersionLink}</Text>
                </Box>
              </Box>
            </Box>
          </Box>

          <Box marginTop={1}>
            <Text color={palette.mutedHex}>
              [1-6/←→] Tabs • [T] Theme • [M] {jukeboxOn ? 'Mute' : 'Unmute'} • [J] Track • [K] Confetti • [E] Save • [R] Cake • [Q] Exit
            </Text>
          </Box>
        </Box>
      )}
    </Box>
  );
};
