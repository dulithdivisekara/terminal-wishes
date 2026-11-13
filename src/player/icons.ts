/**
 * Verified 1-cell universal Unicode geometric & typographic UI icons.
 * Every glyph here has string-width === 1 across default macOS, Linux,
 * and Windows monospace fonts without requiring patched Nerd Fonts.
 */
export const ICONS = {
  sparkle: '✦',
  star: '★',
  profile: '◇',   // Crisp hollow diamond (avoids looking like a duplicate @)
  occasion: '★',  // Recipient / To section badge
  calendar: '◷',  // Target date / live countdown
  palette: '◈',   // Active theme swatch
  music: '♫',     // Polyphonic Audio Jukebox
  note: '♪',      // Synced lyric / note cue
  save: '✓',      // Certificate export & verification
  secret: '▸',    // Prompt / toast / secret decoder
  command: '⌘',   // Script version / GitHub URL badge
  pin: '❖',       // Pinned favorite wish
  dot: '·',
} as const;
