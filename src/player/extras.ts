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
  'Happy 27th! Wishing you a clean sweep on your Master’s final exams — Senior Lecturer mode is officially ON.',
  'Reminder from Unahapuluwa: stop skipping meals when you are buried in work. Eat on time!',
  'Never stop travelling — there are way too many scenic spots and big life milestones waiting for you.',
  'Even at 27, your random 16-year-old kid energy is still pretty cute (and way crazier now!).',
  'Those evening calls on your way back to boarding are honestly the most relaxing part of my day.',
  'I might be too skinny for heavy lifting, but you will always have my 100% emotional support.',
];

export interface TreatOption {
  name: string;
  note: string;
}

export const TREAT_OPTIONS: TreatOption[] = [
  { name: 'Proper On-Time Meal Treat', note: 'Mandatory: no skipping lunch or dinner while working!' },
  { name: 'Post-Exam Iced Coffee & Cake', note: 'To celebrate acing your Master’s finals & Senior Lecturer win' },
  { name: 'Next Travel Pit-Stop Snack Box', note: 'Hand-picked fuel by Unahapuluwa for your next trip' },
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
    q: '1/3: Who is turning 27 but still acts 16 half the time?',
    opts: ['A) A strict professor', 'B) Pinky (Senior Lecturer!)', 'C) A random stranger'],
    answer: 1,
    okMsg: '100%! Cute kid energy, Senior Lecturer title.',
    failMsg: 'Nope — definitely Pinky!',
  },
  {
    q: '2/3: What is the #1 rule Pinky keeps breaking while working?',
    opts: ['A) Taking meals on time', 'B) Evening boarding calls', 'C) Checking her phone'],
    answer: 0,
    okMsg: 'Yes! Please actually eat your meals on time!',
    failMsg: 'Wrong! Stop skipping meals when busy working!',
  },
  {
    q: '3/3: Who is always there for emotional support (even if skinny)?',
    opts: ['A) A gym bro', 'B) Unahapuluwa', 'C) Nobody'],
    answer: 1,
    okMsg: 'Always Unahapuluwa — crazier than ever!',
    failMsg: 'Always Unahapuluwa!',
  },
];

export interface ChangelogEntry {
  tag: string;
  summary: string;
}

export const RELEASE_CHANGELOG: ChangelogEntry[] = [
  { tag: 'FEAT', summary: 'Promoted to Senior Lecturer — now go ace those Master’s finals!' },
  { tag: 'BUFF', summary: '27 going on 16 energy + endless travel destinations unlocked' },
  { tag: 'FIX ', summary: 'Patched exam-stress tears; enforced on-time meals while working' },
  { tag: 'NOTE', summary: 'Evening boarding-walk calls & Unahapuluwa support: always online' },
];

export const SECRET_DECODER_TEXT = 'Happy 27th Pinky! Eat on time, ace finals & keep travelling — Unahapuluwa';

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
