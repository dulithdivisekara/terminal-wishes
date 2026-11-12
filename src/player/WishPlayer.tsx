import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import TextInput from 'ink-text-input';
import chalk from 'chalk';
import { useTerminalSize } from '../ui/useTerminalSize.js';
import { decryptOpenSSL } from '../core/crypto.js';
import { getPalette, renderGradientLine } from './palettes.js';
import {
  FireworksEngine,
  getGiftBoxFrame,
  getPixelCakeFrame,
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
  occasion: string;
  targetDate: string;
  sender: string;
  bannerTitle?: string;
  banner: string;
  compactBanner: string;
  footer: string;
}

type Stage = 'passcode' | 'boot' | 'gift' | 'gift_open' | 'cake' | 'blowout' | 'card';
type Tab = 0 | 1 | 2 | 3;

const CONFETTI_CHARS = ['✦', '✧', '★', '·', '˚', '*'];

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
  const palette = useMemo(() => getPalette(payload.theme), [payload.theme]);

  const [stage, setStage] = useState<Stage>(payload.isEncrypted ? 'passcode' : 'boot');
  const [passInput, setPassInput] = useState('');
  const [passError, setPassError] = useState('');
  const [messageText, setMessageText] = useState(payload.plaintext);

  const [bootProgress, setBootProgress] = useState(0);
  const [tick, setTick] = useState(0);
  const [typedLen, setTypedLen] = useState(0);
  const [tab, setTab] = useState<Tab>(0);
  const [voucherClaimed, setVoucherClaimed] = useState(false);

  const fwWidth = Math.max(32, Math.min(size.columns - 12, 58));
  const fwHeight = 8;
  const fireworksRef = useRef<FireworksEngine>(new FireworksEngine(fwWidth, fwHeight));
  const [fireworkLines, setFireworkLines] = useState<string[]>([]);

  useEffect(() => {
    fireworksRef.current = new FireworksEngine(fwWidth, fwHeight);
  }, [fwWidth]);

  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => (t + 1) % 10000);
      if (stage === 'blowout' || (stage === 'card' && tab === 3)) {
        if (Math.random() < 0.22) {
          fireworksRef.current.launchBurst();
        }
        setFireworkLines(fireworksRef.current.step());
      }
    }, 90);
    return () => clearInterval(id);
  }, [stage, tab]);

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
    }, 95);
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
    fireworksRef.current.launchBurst();
    fireworksRef.current.launchBurst();
    setFireworkLines(fireworksRef.current.step());
    const timer = setTimeout(() => {
      setTypedLen(0);
      setStage('card');
    }, 1600);
    return () => clearTimeout(timer);
  }, [stage, payload.soundBell]);

  useEffect(() => {
    if (stage !== 'card' || tab !== 0) return;
    if (typedLen >= messageText.length) return;
    const ms = Math.max(8, Math.round((payload.typingSpeed || 0.025) * 650));
    const timer = setTimeout(() => {
      setTypedLen((n) => Math.min(messageText.length, n + 3));
    }, ms);
    return () => clearTimeout(timer);
  }, [stage, tab, typedLen, messageText.length, payload.typingSpeed]);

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
      if (input === 's' || input === 'S') {
        setTypedLen(messageText.length);
      } else if (input === '1') {
        setTab(0);
      } else if (input === '2') {
        setTab(1);
      } else if (input === '3') {
        setTab(2);
      } else if (input === '4') {
        fireworksRef.current.launchBurst();
        setTab(3);
      } else if (key.leftArrow) {
        setTab((t) => ((t + 3) % 4) as Tab);
      } else if (key.rightArrow || key.tab) {
        setTab((t) => ((t + 1) % 4) as Tab);
      } else if ((input === 'c' || input === 'C') && tab === 2) {
        setVoucherClaimed(true);
      } else if ((input === ' ' || input === 'f' || input === 'F') && tab === 3) {
        fireworksRef.current.launchBurst();
        fireworksRef.current.launchBurst();
      } else if (input === ' ' && tab === 0) {
        setTypedLen(messageText.length);
      } else if (input === 'r' || input === 'R') {
        setStage('cake');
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

  // Unified Bento geometry: Header width matches (leftW + 1 + rightW) on wide screens
  const isWide = size.columns >= 106;
  const leftW = 29;
  const rightW = isWide ? 72 : Math.max(36, Math.min(size.columns - 4, 76));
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

  const giftLines = getGiftBoxFrame(Math.floor(tick / 2), stage === 'gift_open');
  const cakeLines = getPixelCakeFrame(Math.floor(tick / 2), stage === 'blowout');

  const navDivider = '─'.repeat(Math.max(20, rightW - 6));
  const leftDivider = '─'.repeat(leftW - 4);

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
          <Text>{renderGradientLine('terminal-wishes // establishing link', palette.gradient)}</Text>
          <Box marginTop={1} flexDirection="column">
            <Text color={palette.secondaryHex}>
              {bootProgress >= 20 ? '✓' : '·'} ssh {payload.recipient.toLowerCase()}@dec01.wish
            </Text>
            <Text color={palette.primaryHex}>
              {bootProgress >= 50 ? '✓' : '·'} initializing 24-bit pixel & braille physics engine
            </Text>
            <Text color={palette.accentHex}>
              {bootProgress >= 80 ? '✓' : '·'} status: 200 OK ({payload.targetDate || payload.occasion})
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
              ? 'Unwrapping your Dec 1 surprise...'
              : `A ${payload.targetDate || 'Dec 1'} delivery arrived for ${payload.recipient}!`}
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
            <Text>{renderGradientLine('✦ Wish queued! Launching birthday card... ✦', palette.gradient)}</Text>
          )}
          <Text>{makeSparkleStrip(44, Math.floor(tick / 2) + 3, sparkleColors)}</Text>
        </Box>
      )}

      {stage === 'card' && (
        <Box flexDirection="column" alignItems="center" width={totalW}>
          {/* Unified Sleek Header Card matching Bento width edge-to-edge */}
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
                {makeSparkleStrip(isWide ? 14 : 6, Math.floor(tick / 2), sparkleColors)}{' '}
                <Text color={palette.secondaryHex}>
                  {payload.targetDate || 'Dec 01'}  •  Best-Friend Edition  •  200 OK
                </Text>{' '}
                {makeSparkleStrip(isWide ? 14 : 6, Math.floor(tick / 2) + 4, sparkleColors)}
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
                <Text>{renderGradientLine('★ DEC 01 RELEASE ★', palette.gradient)}</Text>
                <Box flexDirection="column" alignItems="center" marginY={1}>
                  {cakeLines.map((line, i) => (
                    <Text key={i}>{line}</Text>
                  ))}
                </Box>
                <Box flexDirection="column" width={leftW - 4}>
                  <Text color={palette.mutedHex}>{leftDivider}</Text>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>To</Text>
                    <Text color="white" bold>{payload.recipient}</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>Status</Text>
                    <Text color="#38EF7D" bold>200 OK</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>Bugs</Text>
                    <Text color={palette.accentHex}>0 allowed</Text>
                  </Box>
                  <Box justifyContent="space-between">
                    <Text color={palette.secondaryHex}>From</Text>
                    <Text color={palette.primaryHex}>{payload.sender}</Text>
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
              {/* Styled Pill Navbar + Crisp Divider */}
              <Box flexDirection="column">
                <Box gap={1}>
                  <Text>{renderTabPill('1 Note', tab === 0, palette.primaryHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('2 Changelog', tab === 1, palette.secondaryHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('3 Voucher', tab === 2, palette.accentHex, palette.mutedHex)}</Text>
                  <Text>{renderTabPill('4 Fireworks', tab === 3, '#72EFDD', palette.mutedHex)}</Text>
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
                  <Box flexDirection="column" gap={1}>
                    <Text bold color={palette.secondaryHex}>
                      Changelog — {payload.recipient} vNext ({payload.targetDate || 'Dec 01'})
                    </Text>
                    <Text color="white">
                      <Text color="#38EF7D">+ feat:</Text> Another year of awesome adventures, big wins & clean builds
                    </Text>
                    <Text color="white">
                      <Text color={palette.primaryHex}>+ perf:</Text> Unlimited coffee, cake & zero-downtime laughs
                    </Text>
                    <Text color="white">
                      <Text color={palette.accentHex}>+ fix:</Text> Patched out stress & bad days for the entire year
                    </Text>
                    <Text color={palette.mutedHex}>
                      Friendship SLA: 99.999% uptime guaranteed.
                    </Text>
                  </Box>
                )}

                {tab === 2 && (
                  <Box
                    flexDirection="column"
                    alignItems="center"
                    borderStyle="double"
                    borderColor={voucherClaimed ? '#38EF7D' : palette.accentHex}
                    paddingX={2}
                    paddingY={1}
                  >
                    <Text bold color={palette.accentHex}>
                      ★ OFFICIAL BIRTHDAY TREAT VOUCHER ★
                    </Text>
                    <Box marginY={1} flexDirection="column" alignItems="center">
                      <Text color="white">Good for: 1x Coffee / Boba / Birthday Cake Slice</Text>
                      <Text color={palette.secondaryHex}>Issued to: {payload.recipient}  •  Valid: Anytime!</Text>
                    </Box>
                    {voucherClaimed ? (
                      <Text bold color="#38EF7D">
                        [ ✓ CLAIMED! Screenshot & send to {payload.sender} to redeem ]
                      </Text>
                    ) : (
                      <Text color={palette.primaryHex}>
                        Press [C] to claim this birthday voucher!
                      </Text>
                    )}
                  </Box>
                )}

                {tab === 3 && (
                  <Box flexDirection="column" alignItems="center">
                    <Box flexDirection="column" alignItems="center">
                      {fireworkLines.map((line, i) => (
                        <Text key={i}>{line}</Text>
                      ))}
                    </Box>
                    <Box marginTop={1}>
                      <Text color={palette.accentHex}>
                        Press [SPACE] or [F] to launch a Braille particle burst!
                      </Text>
                    </Box>
                  </Box>
                )}
              </Box>

              {payload.footer ? (
                <Box flexDirection="column">
                  <Text color={palette.mutedHex}>{navDivider}</Text>
                  <Text color={palette.accentHex}>{payload.footer}</Text>
                </Box>
              ) : null}
            </Box>
          </Box>

          <Box marginTop={1}>
            <Text color={palette.mutedHex}>
              [1-4 or ←/→] Switch Tabs  •  [S] Skip Typing  •  [R] Replay Cake  •  [Q] Exit
            </Text>
          </Box>
        </Box>
      )}
    </Box>
  );
};
