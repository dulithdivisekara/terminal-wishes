import React, { useState } from 'react';
import { Box, Text, useInput } from 'ink';
import TextInput from 'ink-text-input';
import SelectInput from 'ink-select-input';
import fs from 'node:fs';
import path from 'node:path';
import type { TerminalSize } from './useTerminalSize.js';
import type { AnimationType, ThemeName } from '../core/types.js';

interface WishWizardProps {
  size: TerminalSize;
  onCreated: (filePath: string) => void;
  onCancel: () => void;
}

type Step =
  | 'slug'
  | 'recipient'
  | 'occasion'
  | 'theme'
  | 'animation'
  | 'encrypted'
  | 'passcode'
  | 'hint'
  | 'message';

export const WishWizard: React.FC<WishWizardProps> = ({ size, onCreated, onCancel }) => {
  const [step, setStep] = useState<Step>('slug');
  const [slug, setSlug] = useState('');
  const [recipient, setRecipient] = useState('');
  const [occasion, setOccasion] = useState('birthday');
  const [theme, setTheme] = useState<ThemeName>('celebration');
  const [animation, setAnimation] = useState<AnimationType>('cake');
  const [encrypted, setEncrypted] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [hint, setHint] = useState('');
  const [message, setMessage] = useState('');

  useInput((_, key) => {
    if (key.escape) {
      onCancel();
    }
  });

  const saveWish = (finalMessage: string) => {
    const cleanSlug = (slug || 'custom_wish')
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const wishesDir = 'wishes';
    fs.mkdirSync(wishesDir, { recursive: true });
    const targetPath = path.join(wishesDir, `${cleanSlug}.md`);

    const content = `---
recipient: "${recipient || 'Best Friend'}"
occasion: "${occasion}"
theme: "${theme}"
animation_type: "${animation}"
typing_speed: 0.03
cadence_jitter: true
sound_bell: true
interactive_blowout: true
encrypted: ${encrypted}
${encrypted ? `passcode: "${passcode}"\nhint: "${hint}"` : ''}
sender: "Dulith"
---

# BANNER
HAPPY ${occasion.toUpperCase()}

# MESSAGE
${finalMessage || `Hey ${recipient || 'friend'},\n\nWishing you an unforgettable ${occasion}!\n\nCheers,\nDulith`}

# FOOTER
Transmitted via terminal-wishes | Status: 200 OK
`;

    fs.writeFileSync(targetPath, content, 'utf8');
    onCreated(targetPath);
  };

  return (
    <Box
      flexDirection="column"
      width={size.contentWidth}
      borderStyle="single"
      borderColor="cyan"
      padding={1}
    >
      <Text bold color="cyan">
        New Wish Wizard (Esc to cancel)
      </Text>
      <Box marginTop={1} flexDirection="column">
        {step === 'slug' && (
          <Box flexDirection="column">
            <Text>1. File name slug (e.g. alex_birthday):</Text>
            <TextInput
              value={slug}
              onChange={setSlug}
              onSubmit={() => setStep('recipient')}
              placeholder="my_wish"
            />
          </Box>
        )}

        {step === 'recipient' && (
          <Box flexDirection="column">
            <Text>2. Recipient name:</Text>
            <TextInput
              value={recipient}
              onChange={setRecipient}
              onSubmit={() => setStep('occasion')}
              placeholder="Pinky"
            />
          </Box>
        )}

        {step === 'occasion' && (
          <Box flexDirection="column">
            <Text>3. Occasion:</Text>
            <SelectInput
              items={[
                { label: 'Birthday', value: 'birthday' },
                { label: 'Milestone / Graduation', value: 'milestone' },
                { label: 'Thank You', value: 'thank-you' },
                { label: 'Celebration', value: 'celebration' },
              ]}
              onSelect={(item) => {
                setOccasion(item.value);
                setStep('theme');
              }}
            />
          </Box>
        )}

        {step === 'theme' && (
          <Box flexDirection="column">
            <Text>4. Color theme:</Text>
            <SelectInput
              items={[
                { label: 'Celebration (Pink / Cyan / Gold)', value: 'celebration' },
                { label: 'Cyberpunk (Cyan / Magenta / Yellow)', value: 'cyberpunk' },
                { label: 'Matrix (Neon Green)', value: 'matrix' },
                { label: 'Aurora (Mint / Lavender)', value: 'aurora' },
                { label: 'Amber (Retro Phosphor)', value: 'amber' },
              ]}
              onSelect={(item) => {
                setTheme(item.value as ThemeName);
                setStep('animation');
              }}
            />
          </Box>
        )}

        {step === 'animation' && (
          <Box flexDirection="column">
            <Text>5. Intro animation:</Text>
            <SelectInput
              items={[
                { label: 'Interactive Birthday Cake (flickering candles + blow-out)', value: 'cake' },
                { label: 'Fireworks Burst', value: 'fireworks' },
                { label: 'Confetti Celebration', value: 'confetti' },
              ]}
              onSelect={(item) => {
                setAnimation(item.value as AnimationType);
                setStep('encrypted');
              }}
            />
          </Box>
        )}

        {step === 'encrypted' && (
          <Box flexDirection="column">
            <Text>6. Lock this wish with a passcode (AES-256)?</Text>
            <SelectInput
              items={[
                { label: 'No — Open immediately on curl', value: 'no' },
                { label: 'Yes — Require passcode + hint', value: 'yes' },
              ]}
              onSelect={(item) => {
                if (item.value === 'yes') {
                  setEncrypted(true);
                  setStep('passcode');
                } else {
                  setEncrypted(false);
                  setStep('message');
                }
              }}
            />
          </Box>
        )}

        {step === 'passcode' && (
          <Box flexDirection="column">
            <Text>7. Passcode:</Text>
            <TextInput
              value={passcode}
              onChange={setPasscode}
              onSubmit={() => setStep('hint')}
              placeholder="DEC01"
            />
          </Box>
        )}

        {step === 'hint' && (
          <Box flexDirection="column">
            <Text>8. Passcode hint:</Text>
            <TextInput
              value={hint}
              onChange={setHint}
              onSubmit={() => setStep('message')}
              placeholder="Your birthday month and day"
            />
          </Box>
        )}

        {step === 'message' && (
          <Box flexDirection="column">
            <Text>9. Short wish message (or press Enter for starter template):</Text>
            <TextInput
              value={message}
              onChange={setMessage}
              onSubmit={(val) => saveWish(val)}
              placeholder="Happy Birthday! Wishing you 200 OK all year..."
            />
          </Box>
        )}
      </Box>
    </Box>
  );
};
