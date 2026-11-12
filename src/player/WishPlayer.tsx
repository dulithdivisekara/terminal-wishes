import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import TextInput from 'ink-text-input';
import chalk from 'chalk';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { useTerminalSize } from '../ui/useTerminalSize.js';
import { decryptOpenSSL } from '../core/crypto.js';
import { getPalette, renderGradientLine } from './palettes.js';
import {
  FireworksEngine,
  getGiftBoxFrame,
  getPixelCakeFrame,
  osc8Link,
  renderEqualizerBar,
  renderSleekPixelBanner,
} from './graphics.js';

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
  bannerTitle?: string;
  banner: string;
  compactBanner: string;
  footer: string;
}

type Stage = 'passcode' | 'boot' | 'gift' | 'gift_open' | 'cake' | 'blowout' | 'card';
type Tab = 0 | 1 | 2 | 3 | 4;

const THEME_ORDER = ['celebration', 'aurora', 'cyberpunk', 'amber', 'matrix'] as const;
const CONFETTI_CHARS = ['✦', '✧', '★', '·', '˚', '*'];

const WISH_JAR_CARDS = [
  'May your code compile on the first try and your coffee stay cold-brewed all year!',
  'Zero merge conflicts, zero Monday blues, and 100% good vibes for Dec 1 and beyond.',
  'Official reminder from Unahapuluwa: you are way cooler than you give yourself credit for.',
  'May every side-quest this year turn into an awesome story worth laughing about.',
  'Warning: excessive cake consumption is mandatory today. Do not skip dessert.',
  'Hope this new year brings big wins, peaceful nights, and zero surprise bugs.',
];

const TREAT_OPTIONS = [
  { name: 'Iced Coffee / Boba Run', note: 'Any flavor, any size, zero questions asked' },
  { name: 'Birthday Cake Slice', note: 'Extra frosting mandatory' },
  { name: 'Surprise Snack & Dessert Box', note: 'Hand-picked by Unahapuluwa' },
];

const QUIZ_QUESTIONS = [
  {
    q: '1/3: Who actually ships a birthday card as a curl command?',
    opts: ['A) A normal person', 'B) Unahapuluwa', 'C) A rogue cron job'],
    answer: 1,
    okMsg: 'Correct! Only Unahapuluwa does this.',
    failMsg: 'Nope — definitely Unahapuluwa!',
  },
  {
    q: '2/3: What is the #1 mandatory rule for Dec 1?',
    opts: ['A) Eat real cake & celebrate', 'B) Fix production bugs', 'C) Read documentation'],
    answer: 0,
    okMsg: '100% right! Cake first, everything else later.',
    failMsg: 'Wrong! Cake always comes first on Dec 1.',
  },
  {
    q: '3/3: What is Pinky’s vibe rating for the year ahead?',
    opts: ['A) Pretty good', 'B) Solid 8/10', 'C) Unstoppable 11/10'],
    answer: 2,
    okMsg: 'Certified unstoppable 11/10!',
    failMsg: 'Too low! Definitely Unstoppable 11/10.',
  },
];

function formatCountdown(targetDate?: string): string {
  const now = new Date();
  let target = targetDate ? new Date(`${targetDate}T00:00:00`) : new Date(now.getFullYear(), 11, 1);
  if (Number.isNaN(target.getTime())) {
    target = new Date(now.getFullYear(), 11, 1);
  }
  if (now.getMonth() === target.getMonth() && now.getDate() === target.getDate()) {
    return '🎂 Happy Dec 01!';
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

function makeSparkleStrip(width: number, tick: number, colors: string[]): string {
  const out: string[] = [];
  for (let i = 0; i < width; i++) {
    const hash = (i * 7 + tick * 2) % 15;
    if (hash === 0 || hash === 6) {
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

export const WishPlayer: React.FC<{ payload: WishPayload; onExit?: () => void }> = ({
  payload,
  onExit,
}) => {
  const { exit } = useApp();
  const handleExit = () => {
    if (onExit) onExit();
    else exit();
  };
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
  const [countdownText, setCountdownText] = useState(() => formatCountdown(payload.targetDate));
  const [typedLen, setTypedLen] = useState(0);
  const [tab, setTab] = useState<Tab>(0);

  // Interactive tab & extra states
  const [jarIdx, setJarIdx] = useState(0);
  const [treatIdx, setTreatIdx] = useState(0);
  const [voucherClaimed, setVoucherClaimed] = useState(false);
  const [claimCode] = useState(() => `PINKY-DEC01-${Math.floor(1000 + Math.random() * 9000)}`);
  const [quizIdx, setQuizIdx] = useState(0);
  const [quizScore, setQuizScore] = useState(0);
  const [quizFeedback, setQuizFeedback] = useState('');
  const [quizDone, setQuizDone] = useState(false);
  const [autoFireworks, setAutoFireworks] = useState(true);
  const [melodyOn, setMelodyOn] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const fwWidth = Math.max(32, Math.min(size.columns - 12, 58));
  const fwHeight = 8;
  const fireworksRef = useRef<FireworksEngine>(new FireworksEngine(fwWidth, fwHeight));
  const [fireworkLines, setFireworkLines] = useState<string[]>([]);

  useEffect(() => {
    fireworksRef.current = new FireworksEngine(fwWidth, fwHeight);
  }, [fwWidth]);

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
      setTick((t) => {
        const next = (t + 1) % 10000;
        if (melodyOn && next % 6 === 0 && payload.soundBell) {
          process.stdout.write('\x07');
        }
        return next;
      });
      if (stage === 'blowout' || (stage === 'card' && tab === 4)) {
        if ((stage === 'blowout' || autoFireworks) && Math.random() < 0.24) {
          fireworksRef.current.launchBurst(undefined, undefined, 34, palette.gradient);
        }
        setFireworkLines(fireworksRef.current.step());
      }
    }, 90);
    return () => clearInterval(id);
  }, [stage, tab, autoFireworks, melodyOn, payload.soundBell, palette.gradient]);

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
      setStage(payload.animationType === 'cake' ? 'cake' : 'blowout');
    }, 600);
    return () => clearTimeout(timer);
  }, [stage, payload.animationType]);

  useEffect(() => {
    if (stage !== 'blowout') return;
    if (payload.soundBell) {
      process.stdout.write('\x07');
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

  useEffect(() => {
    if (stage !== 'card' || tab !== 0) return;
    if (typedLen >= messageText.length) return;
    const ms = Math.max(8, Math.round((payload.typingSpeed || 0.025) * 650));
    const timer = setTimeout(() => {
      setTypedLen((n) => Math.min(messageText.length, n + 3));
    }, ms);
    return () => clearTimeout(timer);
  }, [stage, tab, typedLen, messageText.length, payload.typingSpeed]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg((cur) => (cur === msg ? '' : cur)), 3200);
  };

  const saveKeepsake = () => {
    try {
      const target = path.join(os.homedir(), 'pinky-dec01-wish.txt');
      const voucherLine = voucherClaimed
        ? `\nClaimed Treat: ${TREAT_OPTIONS[treatIdx].name} (${claimCode})\n`
        : '';
      const content = [
        `HAPPY BIRTHDAY ${payload.recipient.toUpperCase()}!`,
        `Date: ${payload.targetDate || '2026-12-01'}`,
        `From: ${payload.sender || 'Unahapuluwa'} (${payload.senderHandle || '@dulithdivisekara'})`,
        '='.repeat(54),
        '',
        messageText,
        voucherLine,
        '='.repeat(54),
        payload.footer || 'Signed: Unahapuluwa',
      ].join('\n');
      fs.writeFileSync(target, content, 'utf8');
      showToast('💾 Saved keepsake to ~/pinky-dec01-wish.txt');
    } catch {
      showToast('Could not write keepsake file in home directory.');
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
      setTimeout(() => {
        setQuizIdx((i) => i + 1);
        setQuizFeedback('');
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

    if (stage === 'cake' && (key.return || input === ' ')) {
      setStage('blowout');
      return;
    }

    if (stage === 'card') {
      const lower = input.toLowerCase();

      if (lower === 't') {
        const nextIdx = (themeIdx + 1) % THEME_ORDER.length;
        setThemeIdx(nextIdx);
        showToast(`🎨 Theme switched to ${THEME_ORDER[nextIdx]}`);
        return;
      }
      if (lower === 'm') {
        setMelodyOn((v) => {
          const next = !v;
          showToast(next ? '🎵 Melody beat visualizer: ON' : '🎵 Melody beat visualizer: OFF');
          return next;
        });
        return;
      }
      if (lower === 'e') {
        saveKeepsake();
        return;
      }
      if (lower === 'u') {
        showToast('🐾 Unahapuluwa secret unlocked: extra Dec 01 luck & iced coffee!');
        return;
      }
      if (lower === 'r') {
        setStage('cake');
        return;
      }
      if (lower === 's') {
        setTypedLen(messageText.length);
        return;
      }

      if (input === '1') { setTab(0); return; }
      if (input === '2') { setTab(1); return; }
      if (input === '3') { setTab(2); return; }
      if (input === '4') { setTab(3); return; }
      if (input === '5') {
        fireworksRef.current.launchBurst(undefined, undefined, 34, palette.gradient);
        setTab(4);
        return;
      }
      if (key.leftArrow) {
        setTab((t) => ((t + 4) % 5) as Tab);
        return;
      }
      if (key.rightArrow || key.tab) {
        setTab((t) => ((t + 1) % 5) as Tab);
        return;
      }

      if (tab === 0 && input === ' ') {
        setTypedLen(messageText.length);
      } else if (tab === 1 && (input === ' ' || lower === 'n')) {
        setJarIdx((i) => (i + 1) % WISH_JAR_CARDS.length);
      } else if (tab === 2) {
        if (key.upArrow && !voucherClaimed) {
          setTreatIdx((i) => (i + TREAT_OPTIONS.length - 1) % TREAT_OPTIONS.length);
        } else if (key.downArrow && !voucherClaimed) {
          setTreatIdx((i) => (i + 1) % TREAT_OPTIONS.length);
        } else if (lower === 'c' || key.return) {
          setVoucherClaimed(true);
        }
      } else if (tab === 3) {
        if (quizDone && lower === 'n') {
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
      } else if (tab === 4) {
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
  const rightW = isWide ? 74 : Math.max(36, Math.min(size.columns - 4, 76));
  const totalW = isWide ? leftW + 1 + rightW : rightW;
  const isCompact = size.columns < 62;

  const sparkleColors = [palette.primaryHex, palette.secondaryHex, palette.accentHex];
  const bannerTitle = payload.bannerTitle || `HAPPY ${payload.occasion.toUpperCase()} ${payload.recipient.toUpperCase()}`;
  const bannerLines = renderSleekPixelBanner(
    bannerTitle,
    Math.floor(tick / 2),
    palette.gradient,
    Math.max(28, totalW - 8)
  );

  const giftLines = getGiftBoxFrame(Math.floor(tick / 2), stage === 'gift_open', activeTheme);
  const cakeLines = getPixelCakeFrame(Math.floor(tick / 2), stage === 'blowout', activeTheme);

  const navDivider = '─'.repeat(Math.max(20, rightW - 6));
  const leftDivider = '─'.repeat(leftW - 4);
  const senderName = payload.sender || 'Unahapuluwa';
  const senderHandle = payload.senderHandle || '@dulithdivisekara';
  const recipientHandle = payload.recipientHandle || '@dissanayakepinky';
  const versionStr = payload.version || 'v1.4.0';

  const recipientInstaLink = osc8Link(`📸 ${recipientHandle}`, payload.recipientUrl);
  const senderInstaLink = osc8Link(senderHandle, payload.senderUrl);
  const githubVersionLink = osc8Link(`⌘ ${versionStr}`, payload.githubUrl || 'https://github.com/dulithdivisekara');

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
              {bootProgress >= 20 ? '✓' : '·'} connecting for {payload.recipient}...
            </Text>
            <Text color={palette.primaryHex}>
              {bootProgress >= 50 ? '✓' : '·'} lighting pixel candles & confetti engine
            </Text>
            <Text color={palette.accentHex}>
              {bootProgress >= 80 ? '✓' : '·'} wrapping surprise for {payload.targetDate || 'Dec 01'}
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
          width={Math.min(58, size.columns - 4)}
          borderStyle="round"
          borderColor={palette.borderInk}
          paddingX={2}
          paddingY={1}
        >
          <Text>{makeSparkleStrip(40, Math.floor(tick / 2), sparkleColors)}</Text>
          <Box marginY={1} flexDirection="column" alignItems="center">
            {giftLines.map((line, i) => (
              <Text key={i}>{line}</Text>
            ))}
          </Box>
          <Text bold color={palette.accentHex}>
            {stage === 'gift_open'
              ? `Unwrapping your surprise from ${senderName}...`
              : `A ${payload.targetDate || 'Dec 1'} parcel arrived from ${senderName}!`}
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
          width={Math.min(64, size.columns - 4)}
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
            <Text>{makeSparkleStrip(44, Math.floor(tick / 2), sparkleColors)}</Text>
          )}
          <Box marginY={1} flexDirection="column" alignItems="center">
            {cakeLines.map((line, i) => (
              <Text key={i}>{line}</Text>
            ))}
          </Box>
          {stage === 'cake' ? (
            <Text color={palette.accentHex} bold>
              Make a wish & press [SPACE] or [ENTER] to blow out the candles!
            </Text>
          ) : (
            <Text>{renderGradientLine('✦ Wish made! Opening your card... ✦', palette.gradient)}</Text>
          )}
          <Text>{makeSparkleStrip(44, Math.floor(tick / 2) + 3, sparkleColors)}</Text>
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
            paddingY={1}
          >
            {isCompact ? (
              <Text bold color={palette.primaryHex}>
                ✦ {bannerTitle} ✦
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
                {makeSparkleStrip(isWide ? 8 : 3, Math.floor(tick / 2), sparkleColors)}{' '}
                <Text color={palette.accentHex}>{countdownText}</Text>
                <Text color={palette.mutedHex}>  •  </Text>
                <Text color={palette.secondaryHex}>From {senderName}</Text>
                <Text color={palette.mutedHex}>  •  </Text>
                <Text color={palette.primaryHex}>{recipientInstaLink}</Text>{' '}
                {makeSparkleStrip(isWide ? 8 : 3, Math.floor(tick / 2) + 4, sparkleColors)}
              </Text>
            </Box>
          </Box>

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
                borderStyle="round"
                borderColor={palette.cardBorderInk}
                paddingX={1}
                paddingY={1}
              >
                <Text>{renderGradientLine('★ DEC 01 SPECIAL ★', palette.gradient)}</Text>
                <Box flexDirection="column" alignItems="center" marginY={1}>
                  {cakeLines.map((line, i) => (
                    <Text key={i}>{line}</Text>
                  ))}
                </Box>
                <Box flexDirection="column" width={leftW - 4}>
                  {melodyOn ? (
                    <Box marginBottom={1} justifyContent="center">
                      <Text>🎵 {renderEqualizerBar(tick, leftW - 7, true, palette.gradient)}</Text>
                    </Box>
                  ) : null}
                  <Text color={palette.mutedHex}>{leftDivider}</Text>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>🎂 To</Text>
                    <Text color="white" bold>{payload.recipient}</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>📅 Date</Text>
                    <Text color={palette.accentHex}>Dec 01</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>🎨 Theme</Text>
                    <Text color={palette.primaryHex}>{activeTheme}</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>📸 From</Text>
                    <Text color={palette.primaryHex} bold>{senderInstaLink}</Text>
                  </Box>
                </Box>
              </Box>
            ) : null}

            <Box
              flexDirection="column"
              justifyContent="space-between"
              width={rightW}
              borderStyle="round"
              borderColor={palette.borderInk}
              paddingX={2}
              paddingY={1}
            >
              {/* Styled Pill Navbar */}
              <Box flexDirection="column">
                <Box gap={1}>
                  <Text>{renderTabPill('1 Note', tab === 0, palette.primaryHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('2 Wish Jar', tab === 1, palette.secondaryHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('3 Voucher', tab === 2, palette.accentHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('4 Quiz', tab === 3, '#CDB4DB', palette.mutedHex)}</Text>
                  <Text>{renderTabPill('5 Fireworks', tab === 4, '#72EFDD', palette.mutedHex)}</Text>
                </Box>
                <Text color={palette.mutedHex}>{navDivider}</Text>
              </Box>

              {/* Tab Content */}
              <Box flexDirection="column" flexGrow={1} marginY={1}>
                {tab === 0 && (
                  <Box flexDirection="column">
                    <Text color="white">{messageText.slice(0, typedLen)}</Text>
                    {typedLen < messageText.length ? (
                      <Text color={palette.accentHex}>▌</Text>
                    ) : null}
                  </Box>
                )}

                {tab === 1 && (
                  <Box flexDirection="column" alignItems="center" justifyContent="center" gap={1} paddingY={1}>
                    <Text bold color={palette.secondaryHex}>
                      ✦ {senderName}&apos;s Birthday Wish Jar ({jarIdx + 1}/{WISH_JAR_CARDS.length}) ✦
                    </Text>
                    <Box
                      borderStyle="round"
                      borderColor={palette.cardBorderInk}
                      paddingX={2}
                      paddingY={1}
                      width={Math.min(62, rightW - 6)}
                    >
                      <Text color="white">{WISH_JAR_CARDS[jarIdx]}</Text>
                    </Box>
                    <Text color={palette.accentHex}>
                      Press [SPACE] or [N] to draw another card
                    </Text>
                  </Box>
                )}

                {tab === 2 && (
                  <Box flexDirection="column" gap={1}>
                    <Text bold color={palette.accentHex}>
                      ★ Pick Your Birthday Treat From {senderName} ★
                    </Text>
                    {TREAT_OPTIONS.map((opt, idx) => {
                      const active = idx === treatIdx;
                      return (
                        <Box key={opt.name} flexDirection="column">
                          <Text bold={active} color={active ? palette.primaryHex : 'white'}>
                            {active ? '❯ ' : '  '}{opt.name}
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
                        <Text bold color="#38EF7D">
                          ✓ CLAIMED: {TREAT_OPTIONS[treatIdx].name} ({claimCode}) — Send to {senderHandle}!
                        </Text>
                      ) : (
                        <Text color={palette.secondaryHex}>
                          Use [↑/↓] to choose & press [C] or [ENTER] to claim!
                        </Text>
                      )}
                    </Box>
                  </Box>
                )}

                {tab === 3 && (
                  <Box flexDirection="column" gap={1}>
                    <Text bold color="#CDB4DB">
                      ★ Dec 01 Mini-Quiz ★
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
                          Final Score: {quizScore}/{QUIZ_QUESTIONS.length} — Happy Birthday, {payload.recipient}!
                        </Text>
                        <Text color={palette.accentHex}>
                          Press [N] to play again or [5] for the fireworks show!
                        </Text>
                      </Box>
                    )}
                  </Box>
                )}

                {tab === 4 && (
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

              {/* Card Footer + Clickable GitHub Version Link */}
              <Box flexDirection="column">
                <Text color={palette.mutedHex}>{navDivider}</Text>
                <Box justifyContent="space-between">
                  <Text color={palette.accentHex}>
                    {toastMsg || payload.footer || `Signed: ${senderName}`}
                  </Text>
                  <Text color={palette.secondaryHex}>{githubVersionLink}</Text>
                </Box>
              </Box>
            </Box>
          </Box>

          <Box marginTop={1}>
            <Text color={palette.mutedHex}>
              [1-5 / ←→] Tabs  •  [T] Theme  •  [M] Beat  •  [E] Save  •  [R] Cake  •  [Q] Exit
            </Text>
          </Box>
        </Box>
      )}
    </Box>
  );
};
