/**
 * Modular feature switches & structured interactive content.
 * Toggle any flag to false to trim unnecessary modules later cleanly.
 */
export const FEATURE_FLAGS = {
  audioJukebox: true,    // [M] Play/Pause music box, [J] cycle tracks + live lyrics
  wishJarPinning: true,  // Tab 2: [P] pin favorite wishes into keepsake export
  treatVoucher: false,   // Removed voucher tab
  miniQuiz: true,        // Tab 3: funny 4-question Shanthi Akka quiz + rank badge
  releaseNotes: true,    // Tab 4: v1.11.0 terminal-wishes Changelog + [D] Signature decoder
  fireworksShow: true,   // Tab 5: 2x4 Braille physics fireworks + [K] universal confetti burst
  keepsakeExport: true,  // [E] Bordered ASCII certificate saved to ~/pinky-dec01-wish.txt
  secretToast: true,     // [U] Unahapuluwa toast
} as const;

export const WISH_JAR_CARDS = [
  'Official reminder: stop drinking so much coffee, or poop might literally get stuck in your butt!',
  'You keep calling yourself "slim": yeah right, slim like an Ala goniya!',
  'Still running iOS 18 on an iPhone 16 that supports iOS 27? Peak grandma energy at 28!',
  'Please engineer a crane system to carry your massive bag from uni to the boarding house.',
  'Say hi to your absolute bestie Queen Elizabeth today (we all know how much you adore her).',
  'Ace your Master’s finals, Shanthi Akka! We are holding you to that Senior Lecturer easy-exam promise!',
  'Found out later you are an extreme Harry Potter fan (not my thing at all, I know zero about it). Still, try saying "Lumos", "Lumos Maxima", and "Nox" to Siri on your iPhone. Bet you didn\'t know Siri knows those!',
];

export interface TreatOption {
  name: string;
  note: string;
}

export const TREAT_OPTIONS: TreatOption[] = [
  { name: 'Proper On-Time Meal Treat', note: 'Mandatory: no skipping lunch or dinner while working!' },
  { name: 'Post-Exam Iced Coffee & Cake', note: 'To celebrate acing your Master’s finals & Senior Lecturer goal' },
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
    q: '[1/5] If Pinky’s iconic nicknames competed in the Olympics, who takes Gold?',
    opts: [
      'A) Shanthi Akka (undefeated heavyweight)',
      'B) Eladena (wild card entry)',
      'C) Unahapuli (secretly running the show)',
    ],
    answer: 0,
    okMsg: 'Gold medal secured! Shanthi Akka reigns supreme.',
    failMsg: 'Plot twist, Shanthi Akka still wins by a landslide!',
  },
  {
    q: '[2/5] Who is Pinky’s #1 all-time ride-or-die bestie?',
    opts: [
      'A) Queen Elizabeth (royal tea buddies)',
      'B) Iced Coffee (bloodstream edition)',
      'C) Her boarding house pillow',
    ],
    answer: 0,
    okMsg: 'Long live the Queen! (100% pure sarcasm)',
    failMsg: 'Wrong! Obviously Queen Elizabeth, stop glaring at the screen!',
  },
  {
    q: '[3/5] Official scientific verdict on how "slim" Shanthi Akka is?',
    opts: [
      'A) Invisible sideways',
      'B) Slim like an Ala goniya',
      'C) Aerodynamic sports car',
    ],
    answer: 1,
    okMsg: 'Peer-reviewed and verified! Pure Ala goniya energy.',
    failMsg: 'Nice try, science says slim like an Ala goniya!',
  },
  {
    q: '[4/5] Why is Pinky’s iPhone 16 still stuck on iOS 18 in 2026?',
    opts: [
      'A) Waiting for iOS 28',
      'B) Refusing to let her phone grow up too',
      'C) Zero storage left after packing that crane-sized bag',
    ],
    answer: 1,
    okMsg: 'Update your phone, grandma! Happy 28th!',
    failMsg: 'Time to hit Update, you are 28 now!',
  },
  {
    q: '[5/5] Final Boss Question. Do you agree that "Shanthi Akka = Sri Number Wandiya 🚗"?',
    opts: [
      'A) Yes, obviously',
      'B) 100% Yes, no brake pedal',
      'C) Yes (There is literally no "No" button)',
    ],
    answer: -1,
    okMsg: 'Unanimous verdict! Certified Sri Number Wandiya 🚗!',
    failMsg: 'Unanimous verdict! Certified Sri Number Wandiya 🚗!',
  },
];

export const SECRET_JOURNAL_URL = 'https://app.notion.com/p/2026-10-10-63d58c36fe2c8321ac4e81bc905e13f5';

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
