import React, { useEffect, useMemo, useState } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import TextInput from 'ink-text-input';
import chalk from 'chalk';
import { useTerminalSize } from '../ui/useTerminalSize.js';
import { decryptOpenSSL } from '../core/crypto.js';
import { getPalette, renderGradientBlock, renderGradientLine } from './palettes.js';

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
  banner: string;
  compactBanner: string;
  footer: string;
}

type Stage = 'passcode' | 'boot' | 'gift' | 'cake' | 'blowout' | 'card';
type Tab = 0 | 1 | 2;

const CONFETTI_CHARS = ['✦', '✧', '★', '·', '˚', '✿', '*'];

function makeSparkleStrip(width: number, tick: number, colors: string[]): string {
  const out: string[] = [];
  for (let i = 0; i < width; i++) {
    const hash = (i * 7 + tick * 3) % 13;
    if (hash === 0 || hash === 5) {
      const ch = CONFETTI_CHARS[(i + tick) % CONFETTI_CHARS.length];
      const col = colors[(i + tick) % colors.length];
      out.push(chalk.hex(col)(ch));
    } else {
      out.push(' ');
    }
  }
  return out.join('');
}

function getCakeLines(tick: number, blownOut: boolean, compact: boolean, primary: string, secondary: string, accent: string): string[] {
  const flame0 = blownOut
    ? chalk.dim('   .    )    .   ')
    : [
        chalk.hex(accent)('  *  ^  *  ^  *  '),
        chalk.hex(primary)('  ^  ~  ^  ~  ^  '),
        chalk.hex(accent)('  ~  *  ~  *  ~  '),
      ][tick % 3];

  if (compact) {
    return [
      flame0,
      chalk.hex(accent)('  |  |  |  |  |  '),
      chalk.hex(primary)(' ╭─────────────╮ '),
      chalk.hex(secondary)(' │  H B D !    │ '),
      chalk.hex(primary)(' ╰─────────────╯ '),
    ];
  }

  const smokeLine = blownOut ? chalk.dim('    (   .   )    ') : '';
  const sL = tick % 2 === 0 ? chalk.hex(accent)('✦') : chalk.hex(secondary)('✧');
  const sR = tick % 2 === 0 ? chalk.hex(secondary)('✧') : chalk.hex(accent)('✦');

  const lines = [
    ...(smokeLine ? [smokeLine] : []),
    `${sL} ${flame0} ${sR}`,
    `   ${chalk.hex(accent)(' |  |  |  |  | ')}   `,
    `  ${chalk.hex(primary)('╭───────────────╮')}  `,
    `  ${chalk.hex(secondary)('│ ˚  *  ˚  *  ˚ │')}  `,
    `  ${chalk.hex(primary)('├───────────────┤')}  `,
    `  ${chalk.white.bold('│  H A P P Y    │')}  `,
    `  ${chalk.hex(accent).bold('│    B - D A Y  │')}  `,
    `  ${chalk.hex(primary)('╰───────────────╯')}  `,
  ];
  return lines;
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

  // Global animation heartbeat (~180ms)
  useEffect(() => {
    const id = setInterval(() => {
      setTick((t) => (t + 1) % 1000);
    }, 180);
    return () => clearInterval(id);
  }, []);

  // Stage 1: Boot progress bar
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
    }, 110);
    return () => clearInterval(id);
  }, [stage]);

  // Stage 3b: Blowout transition -> Card
  useEffect(() => {
    if (stage !== 'blowout') return;
    if (payload.soundBell) {
      process.stdout.write('\x07');
    }
    const timer = setTimeout(() => {
      setTypedLen(0);
      setStage('card');
    }, 1250);
    return () => clearTimeout(timer);
  }, [stage, payload.soundBell]);

  // Stage 4: Typewriter effect inside card
  useEffect(() => {
    if (stage !== 'card' || tab !== 0) return;
    if (typedLen >= messageText.length) return;
    const ms = Math.max(8, Math.round((payload.typingSpeed || 0.025) * 700));
    const timer = setTimeout(() => {
      // Reveal 2 chars at a time for silky smooth Ink frame rate
      setTypedLen((n) => Math.min(messageText.length, n + 2));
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
      setStage(payload.animationType === 'cake' ? 'cake' : 'blowout');
      return;
    }

    if (stage === 'cake' && (key.return || input === ' ')) {
      setStage('blowout');
      return;
    }

    if (stage === 'card') {
      if (input === 's' || input === 'S' || input === ' ') {
        setTypedLen(messageText.length);
      } else if (input === '1') {
        setTab(0);
      } else if (input === '2') {
        setTab(1);
      } else if (input === '3') {
        setTab(2);
      } else if (key.leftArrow) {
        setTab((t) => ((t + 2) % 3) as Tab);
      } else if (key.rightArrow || key.tab) {
        setTab((t) => ((t + 1) % 3) as Tab);
      } else if ((input === 'c' || input === 'C') && tab === 2) {
        setVoucherClaimed(true);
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

  const isWide = size.columns >= 104;
  const isCompact = size.columns < 64;
  const cardWidth = Math.min(size.columns - 4, isWide ? 68 : 74);
  const sparkleColors = [palette.primaryHex, palette.secondaryHex, palette.accentHex];
  const sparkleWidth = Math.max(24, Math.min(size.columns - 8, isWide ? 96 : cardWidth));

  // Center the entire Ink canvas inside the user's terminal viewport
  return (
    <Box
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      width={size.columns}
      minHeight={Math.max(size.rows - 1, 22)}
      paddingY={1}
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
          width={Math.min(58, size.columns - 4)}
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
              {bootProgress >= 50 ? '✓' : '·'} mounting pastel-confetti-engine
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

      {stage === 'gift' && (
        <Box
          flexDirection="column"
          alignItems="center"
          width={Math.min(58, size.columns - 4)}
          borderStyle="round"
          borderColor={palette.borderInk}
          paddingX={2}
          paddingY={1}
        >
          <Text>{makeSparkleStrip(38, tick, sparkleColors)}</Text>
          <Box marginY={1} flexDirection="column" alignItems="center">
            <Text color={palette.accentHex}>      .-.   .-.      </Text>
            <Text color={palette.primaryHex}>     (   \ /   )     </Text>
            <Text color={palette.secondaryHex}>  ╭───────┴───────╮  </Text>
            <Text color={palette.primaryHex}>  │       │       │  </Text>
            <Text color={palette.secondaryHex}>  ├───────┼───────┤  </Text>
            <Text color={palette.primaryHex}>  │  FOR  │ PINKY │  </Text>
            <Text color={palette.secondaryHex}>  ╰───────┴───────╯  </Text>
          </Box>
          <Text bold color={palette.accentHex}>
            A {payload.targetDate || 'Dec 1'} delivery arrived for {payload.recipient}!
          </Text>
          <Box marginTop={1}>
            <Text color={palette.secondaryHex}>
              Press [ENTER] or [SPACE] to unwrap
            </Text>
          </Box>
        </Box>
      )}

      {(stage === 'cake' || stage === 'blowout') && (
        <Box
          flexDirection="column"
          alignItems="center"
          width={Math.min(62, size.columns - 4)}
          borderStyle="round"
          borderColor={palette.borderInk}
          paddingX={2}
          paddingY={1}
        >
          <Text>{makeSparkleStrip(42, tick, sparkleColors)}</Text>
          <Box marginY={1} flexDirection="column" alignItems="center">
            {getCakeLines(
              tick,
              stage === 'blowout',
              isCompact,
              palette.primaryHex,
              palette.secondaryHex,
              palette.accentHex
            ).map((line, i) => (
              <Text key={i}>{line}</Text>
            ))}
          </Box>
          {stage === 'cake' ? (
            <Text color={palette.accentHex} bold>
              Make a wish & press [SPACE] or [ENTER] to blow out the candles!
            </Text>
          ) : (
            <Text>{renderGradientLine('✦ Wish queued! Deploying your birthday card... ✦', palette.gradient)}</Text>
          )}
          <Text>{makeSparkleStrip(42, tick + 3, sparkleColors)}</Text>
        </Box>
      )}

      {stage === 'card' && (
        <Box flexDirection="column" alignItems="center">
          {/* Top Sparkle & Gradient Banner */}
          <Text>{makeSparkleStrip(sparkleWidth, tick, sparkleColors)}</Text>
          <Box marginY={1} flexDirection="column" alignItems="center">
            <Text>
              {renderGradientBlock(
                isCompact ? payload.compactBanner : payload.banner,
                palette.gradient
              )}
            </Text>
          </Box>

          {/* Main Responsive Bento Layout */}
          <Box flexDirection={isWide ? 'row' : 'column'} alignItems={isWide ? 'stretch' : 'center'} gap={1}>
            {/* Left / Top Side Card: Mini Cake & Cute Metadata */}
            {isWide ? (
              <Box
                flexDirection="column"
                alignItems="center"
                justifyContent="space-between"
                width={28}
                borderStyle="round"
                borderColor={palette.cardBorderInk}
                paddingX={1}
                paddingY={1}
              >
                <Text>{renderGradientLine('★ DEC 01 RELEASE ★', palette.gradient)}</Text>
                <Box flexDirection="column" alignItems="center" marginY={1}>
                  {getCakeLines(
                    tick,
                    false,
                    true,
                    palette.primaryHex,
                    palette.secondaryHex,
                    palette.accentHex
                  ).map((line, i) => (
                    <Text key={i}>{line}</Text>
                  ))}
                </Box>
                <Box flexDirection="column" width={24}>
                  <Text color={palette.secondaryHex}>To:     <Text color="white" bold>{payload.recipient}</Text></Text>
                  <Text color={palette.secondaryHex}>Status: <Text color="#38EF7D" bold>200 OK</Text></Text>
                  <Text color={palette.secondaryHex}>Bugs:   <Text color={palette.accentHex}>0 allowed</Text></Text>
                  <Text color={palette.secondaryHex}>From:   <Text color={palette.primaryHex}>{payload.sender}</Text></Text>
                </Box>
              </Box>
            ) : null}

            {/* Right / Primary Card: Interactive Tabs */}
            <Box
              flexDirection="column"
              width={cardWidth}
              borderStyle="round"
              borderColor={palette.borderInk}
              paddingX={2}
              paddingY={1}
            >
              {/* Tab Bar */}
              <Box justifyContent="space-between" marginBottom={1}>
                <Box gap={2}>
                  <Text bold={tab === 0} color={tab === 0 ? palette.primaryHex : palette.mutedHex}>
                    {tab === 0 ? '[1] Birthday Note' : ' 1  Birthday Note'}
                  </Text>
                  <Text bold={tab === 1} color={tab === 1 ? palette.secondaryHex : palette.mutedHex}>
                    {tab === 1 ? '[2] Release Notes' : ' 2  Release Notes'}
                  </Text>
                  <Text bold={tab === 2} color={tab === 2 ? palette.accentHex : palette.mutedHex}>
                    {tab === 2 ? '[3] Treat Voucher' : ' 3  Treat Voucher'}
                  </Text>
                </Box>
              </Box>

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

              {payload.footer ? (
                <Box marginTop={1} borderStyle="single" borderTop borderBottom={false} borderLeft={false} borderRight={false} borderColor={palette.mutedHex} paddingTop={1}>
                  <Text color={palette.accentHex}>{payload.footer}</Text>
                </Box>
              ) : null}
            </Box>
          </Box>

          {/* Interactive Footer Controls */}
          <Box marginTop={1}>
            <Text color={palette.mutedHex}>
              [1/2/3 or ←/→] Switch Tabs  •  [S] Skip Typing  •  [R] Replay Cake  •  [Q] Exit
            </Text>
          </Box>
        </Box>
      )}
    </Box>
  );
};
