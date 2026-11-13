/**
 * Modular feature switches & structured interactive content.
 * Toggle any flag to false to trim unnecessary modules later cleanly.
 */
export const FEATURE_FLAGS = {
  audioJukebox: true,    // [M] Play/Pause music box, [J] cycle tracks + live lyrics
  wishJarPinning: true,  // Tab 2: [P] pin favorite wishes into keepsake export
  treatVoucher: true,    // Tab 3: Treat selector + claim stamp
  miniQuiz: true,        // Tab 4: 3-question best-friend quiz + rank badge
  releaseNotes: true,    // Tab 5: v2026.12.01 Pinky Changelog + [D] Hex secret decoder
  fireworksShow: true,   // Tab 6: 2x4 Braille physics fireworks + [C] universal confetti burst
  keepsakeExport: true,  // [E] Bordered ASCII certificate saved to ~/pinky-dec01-wish.txt
  secretToast: true,     // [U] Unahapuluwa toast
} as const;

export const WISH_JAR_CARDS = [
  'May your code compile on the first try and your iced coffee stay chilled all year!',
  'Zero merge conflicts, zero Monday blues, and 100% good vibes for Dec 1 and beyond.',
  'Official reminder from Unahapuluwa: you are way cooler than you give yourself credit for.',
  'May every side-quest this year turn into an awesome story worth laughing about.',
  'Warning: excessive cake consumption is mandatory today. Do not skip dessert.',
  'Hope this new year brings big wins, peaceful nights, and zero surprise production bugs.',
];

export interface TreatOption {
  name: string;
  note: string;
}

export const TREAT_OPTIONS: TreatOption[] = [
  { name: 'Iced Coffee / Boba Run', note: 'Any flavor, any size, zero questions asked' },
  { name: 'Birthday Cake Slice', note: 'Extra frosting mandatory' },
  { name: 'Surprise Snack & Dessert Box', note: 'Hand-picked by Unahapuluwa' },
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

export interface ChangelogEntry {
  tag: string;
  summary: string;
}

export const RELEASE_CHANGELOG: ChangelogEntry[] = [
  { tag: 'FEAT', summary: 'Upgraded Pinky OS to Build 2026.12.01 (unlimited smiles)' },
  { tag: 'BUFF', summary: '+100% luck on deadlines, exams & late-night builds' },
  { tag: 'FIX ', summary: 'Patched stress leaks; enforced Dec 01 dessert breaks' },
  { tag: 'NOTE', summary: 'Iced coffee dependency left unpinned (always latest)' },
];

export const SECRET_DECODER_TEXT = 'Wishing you the brightest year ahead, Pinky! — Unahapuluwa';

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
 * Formats a clean UTF-8 bordered birthday certificate for ~/pinky-dec01-wish.txt.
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
