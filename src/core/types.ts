export type ThemeName = 'celebration' | 'cyberpunk' | 'matrix' | 'amber' | 'aurora' | 'classic';

export type AnimationType = 'cake' | 'fireworks' | 'confetti' | 'matrix' | 'stars';

export interface WishMeta {
  recipient: string;
  recipient_handle?: string;
  recipient_url?: string;
  occasion: string;
  target_date?: string;
  theme: ThemeName;
  animation_type: AnimationType;
  typing_speed: number;
  cadence_jitter: boolean;
  sound_bell: boolean;
  interactive_blowout: boolean;
  encrypted: boolean;
  passcode?: string;
  hint?: string;
  sender?: string;
  sender_handle?: string;
  sender_url?: string;
  github_url?: string;
  version?: string;
  audio_url?: string;
}

export interface ParsedWish {
  filePath?: string;
  meta: WishMeta;
  banner: string;
  message: string;
  footer: string;
}

export interface CompileResult {
  name: string;
  shPath: string;
  ps1Path: string;
  htmlPath: string;
}

export interface PublishResult {
  gistUrl: string;
  gistId: string;
  username: string;
  shRawUrl: string;
  ps1RawUrl: string;
  shShortUrl: string;
  ps1ShortUrl: string;
  unixCommand: string;
  unixDirectCommand: string;
  windowsCommand: string;
  windowsDirectCommand: string;
}
