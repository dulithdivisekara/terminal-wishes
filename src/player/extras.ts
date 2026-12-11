/**
 * Modular feature switches & structured interactive content.
 * Toggle any flag to false to trim unnecessary modules later cleanly.
 */
export const FEATURE_FLAGS = {
  audioJukebox: true,    // [M] Play/Pause music box, [J] cycle tracks + live lyrics
  wishJarPinning: true,  // Tab 2: [P] pin favorite wishes into keepsake export
  treatVoucher: false,   // Removed voucher tab
  miniQuiz: true,        // Tab 3: interactive 5-question trivia quiz + rank badge
  releaseNotes: true,    // Tab 4: v1.11.0 terminal-wishes Changelog + [D] Signature decoder
  fireworksShow: true,   // Tab 5: 2x4 Braille physics fireworks + [K] universal confetti burst
  keepsakeExport: true,  // [E] Bordered ASCII certificate saved to ~/terminal-wish-keepsake.txt
  secretToast: true,     // [U] Secret toast
} as const;

export const WISH_JAR_CARDS = [
  '1 Note: Write your wish in simple Markdown with YAML frontmatter for recipient, theme, and typing speed.',
  '2 Wish Jar: Add bonus inside jokes, reminders, or memories here. Press [P] to pin favorites to the keepsake file!',
  '3 Quiz: Customize 5 multiple-choice trivia questions with witty feedback and custom rank badges.',
  '4 Release: Press [D] to run the live hex-to-ASCII build signature decoder and reveal a clickable OSC 8 hyperlink.',
  '5 Show: Launch real-time 2x4 Braille physics fireworks with [SPACE]/[F] or trigger [K] confetti from any tab.',
  'Audio Jukebox: Built-in 16-bit PCM WAV synthesizer works offline on macOS, Linux, and Windows with zero dependencies!',
];

export interface TreatOption {
  name: string;
  note: string;
}

export const TREAT_OPTIONS: TreatOption[] = [
  { name: 'Proper On-Time Meal Treat', note: 'Mandatory: no skipping lunch or dinner while working!' },
  { name: 'Post-Exam Iced Coffee & Cake', note: 'To celebrate acing your Master’s finals & Senior Lecturer goal' },
  { name: 'Next Travel Pit-Stop Snack Box', note: 'Hand-picked fuel for your next adventure' },
];

export interface QuizQuestion {
  q: string;
  opts: string[];
  answer: number;
  okMsg: string;
  failMsg: string;
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    q: '1/5: How does terminal-wishes deliver wishes across macOS, Linux, and Windows?',
    opts: [
      'A) curl or PowerShell (irm)',
      'B) Carrier pigeon',
      'C) Floppy disk by mail',
    ],
    answer: 0,
    okMsg: 'Spot on! One curl or irm command runs it anywhere.',
    failMsg: 'Close, it actually runs via curl or PowerShell (irm)!',
  },
  {
    q: '2/5: Which key lets you cycle through the 5 color themes live?',
    opts: [
      'A) [T] Theme',
      'B) [Alt+F4]',
      'C) Unplugging the router',
    ],
    answer: 0,
    okMsg: 'Correct! Celebration, Aurora, Cyberpunk, Amber, and Matrix.',
    failMsg: 'Hint: it starts with T — press [T] anytime!',
  },
  {
    q: '3/5: How does the built-in music box work without external MP3s?',
    opts: [
      'A) Magic elves in the terminal',
      'B) 16-bit PCM WAV synthesis',
      'C) Morse code beeps',
    ],
    answer: 1,
    okMsg: 'Verified! Pure 16-bit PCM WAV synthesized in Node.js.',
    failMsg: 'Nice try — it synthesizes 16-bit PCM WAV audio on the fly!',
  },
  {
    q: '4/5: What happens when you press [E] inside the wish card?',
    opts: [
      'A) Orders a pizza',
      'B) Saves a UTF-8 ASCII keepsake certificate',
      'C) Deletes System32',
    ],
    answer: 1,
    okMsg: 'Saved! Keepsakes include your note and pinned Wish Jar cards.',
    failMsg: 'Actually [E] saves a neat UTF-8 ASCII keepsake certificate!',
  },
  {
    q: '5/5: Do you agree that terminal-based birthday wishes are awesome?',
    opts: [
      'A) Yes',
      'B) Definitely Yes',
      'C) 100% Yes (No option to say No!)',
    ],
    answer: -1,
    okMsg: 'Unanimous verdict! Welcome to terminal-wishes!',
    failMsg: 'Unanimous verdict! Welcome to terminal-wishes!',
  },
];

export const SECRET_JOURNAL_URL = 'https://github.com/dulithdivisekara/terminal-wishes';

export interface ChangelogEntry {
  tag: string;
  summary: string;
}

export const RELEASE_CHANGELOG: ChangelogEntry[] = [
  { tag: 'FEAT ', summary: 'Cross-OS hybrid runtime (Node.js 18+ Ink TUI & Bash/PS1 fallback)' },
  { tag: 'AUDIO', summary: 'Lossless MP3 & 16-bit PCM WAV jukebox with clean exit teardown' },
  { tag: 'UI   ', summary: 'Responsive Bento layout, alternate screen buffer & 5-tab navigation' },
  { tag: 'EDGE ', summary: 'Cloudflare Worker edge delivery with host-isolated routing' },
];

export const SECRET_DECODER_TEXT = 'terminal-wishes v1.11.0 - Built by Dulith Divisekara (github.com/dulithdivisekara)';

/**
 * Word-wraps paragraphs strictly without leading orphan spaces on wrapped lines.
 */
export function wrapNoteText(text: string, maxWidth: number): string {
  const limit = Math.max(20, maxWidth);
  const out: string[] = [];
  for (const para of text.split('\n')) {
    const trimmed = para.trimEnd();
    if (!trimmed.trim()) {
      out.push('');
      continue;
    }
    const words = trimmed.split(/\s+/);
    let line = '';
    for (const word of words) {
      const candidate = line ? `${line} ${word}` : word;
      if (candidate.length > limit) {
        if (line) out.push(line);
        line = word;
      } else {
        line = candidate;
      }
    }
    if (line) out.push(line);
  }
  return out.join('\n');
}

const HEX_CHARS = '0123456789ABCDEF';

/**
 * Produces a live cryptographic decode string from hex nibbles into target text.
 */
export function renderHexDecodeLine(target: string, progress: number, tick: number): string {
  const clamped = Math.max(0, Math.min(1, progress));
  const resolvedCount = Math.floor(clamped * target.length);
  const out: string[] = [];
  for (let i = 0; i < target.length; i++) {
    if (i < resolvedCount) {
      out.push(target[i]);
    } else if (target[i] === ' ') {
      out.push(' ');
    } else {
      out.push(HEX_CHARS[(i * 5 + tick * 3) % HEX_CHARS.length]);
    }
  }
  return out.join('');
}

export interface CertificateOptions {
  recipient: string;
  recipientHandle: string;
  targetDate: string;
  sender: string;
  senderHandle: string;
  messageText: string;
  pinnedWishes: string[];
  claimedTreat?: string;
  claimCode?: string;
  footer: string;
}

/**
 * Formats a clean UTF-8 bordered birthday certificate for ~/terminal-wish-keepsake.txt.
 */
export function buildAsciiCertificate(opts: CertificateOptions): string {
  const w = 64;
  const hr = '─'.repeat(w - 2);
  const pad = (line: string) => {
    const clean = line.slice(0, w - 4);
    return `│ ${clean.padEnd(w - 4, ' ')} │`;
  };
  const wrap = (text: string): string[] => {
    const out: string[] = [];
    for (const para of text.split('\n')) {
      if (!para.trim()) {
        out.push(pad(''));
        continue;
      }
      const words = para.split(/\s+/);
      let line = '';
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (next.length > w - 4) {
          out.push(pad(line));
          line = word;
        } else {
          line = next;
        }
      }
      if (line) out.push(pad(line));
    }
    return out;
  };

  const rows: string[] = [
    `╭${hr}╮`,
    pad(`★ HAPPY BIRTHDAY ${opts.recipient.toUpperCase()} (${opts.recipientHandle})`),
    pad(`Date: ${opts.targetDate}   •   From: ${opts.sender} (${opts.senderHandle})`),
    `├${hr}┤`,
    ...wrap(opts.messageText),
  ];

  if (opts.pinnedWishes.length > 0) {
    rows.push(`├${hr}┤`, pad('❖ PINNED WISH JAR HIGHLIGHTS:'));
    for (const wItem of opts.pinnedWishes) {
      rows.push(...wrap(`- ${wItem}`));
    }
  }

  if (opts.claimedTreat && opts.claimCode) {
    rows.push(
      `├${hr}┤`,
      pad(`★ CLAIMED VOUCHER: ${opts.claimedTreat}`),
      pad(`  Code: ${opts.claimCode}  (Show to ${opts.senderHandle})`)
    );
  }

  rows.push(
    `├${hr}┤`,
    pad(opts.footer),
    `╰${hr}╯`
  );

  return rows.join('\n') + '\n';
}
