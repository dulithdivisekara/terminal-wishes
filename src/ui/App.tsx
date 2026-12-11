import React, { useState } from 'react';
import { Box, Text, useApp, useInput } from 'ink';
import SelectInput from 'ink-select-input';
import Spinner from 'ink-spinner';
import TextInput from 'ink-text-input';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { Header } from './Header.js';
import { WishWizard } from './WishWizard.js';
import { useTerminalSize } from './useTerminalSize.js';
import { listWishFiles, parseWishFile } from '../core/parser.js';
import { WishCompiler } from '../core/compiler.js';
import { renderBlockBanner, renderCompactBanner } from '../core/banners.js';
import { encryptOpenSSL } from '../core/crypto.js';
import { burnGist, isGhAuthenticated, publishGist } from '../core/publisher.js';
import { WishPlayer, type WishPayload } from '../player/WishPlayer.js';
import { PALETTES } from '../player/palettes.js';
import type { CompileResult, ParsedWish, PublishResult } from '../core/types.js';

type View = 'home' | 'detail' | 'inspect' | 'preview_ink' | 'wizard' | 'burn' | 'status';

function toPayload(wish: ParsedWish): WishPayload {
  const meta = wish.meta;
  const bannerRaw = wish.banner || 'HAPPY BIRTHDAY';
  const fullBanner =
    !bannerRaw.includes('\n') && bannerRaw.length <= 32
      ? renderBlockBanner(bannerRaw)
      : bannerRaw;
  const compactBanner = renderCompactBanner(bannerRaw.replace(/\s+/g, ' '));
  const isEncrypted = Boolean(meta.encrypted);

  return {
    isEncrypted,
    ciphertext: isEncrypted && meta.passcode ? encryptOpenSSL(`WISH_OK\n${wish.message}`, meta.passcode) : '',
    plaintext: isEncrypted ? '' : wish.message,
    hint: meta.hint || '',
    theme: meta.theme || 'celebration',
    animationType: meta.animation_type || 'cake',
    typingSpeed: meta.typing_speed ?? 0.028,
    soundBell: meta.sound_bell !== false,
    interactiveBlowout: meta.interactive_blowout !== false,
    recipient: meta.recipient || 'Friend',
    recipientHandle: meta.recipient_handle || '',
    recipientUrl: meta.recipient_url || '',
    occasion: meta.occasion || 'birthday',
    targetDate: meta.target_date || '',
    sender: meta.sender || 'Dulith Divisekara',
    senderHandle: meta.sender_handle || '',
    senderUrl: meta.sender_url || '',
    githubUrl: meta.github_url || 'https://github.com/dulithdivisekara',
    version: meta.version || 'v1.11.0',
    customAudioUrl: meta.audio_url || '',
    bannerTitle: bannerRaw.replace(/\s+/g, ' ').trim(),
    banner: fullBanner,
    compactBanner,
    footer: wish.footer || '',
  };
}

export const App: React.FC = () => {
  const { exit } = useApp();
  const size = useTerminalSize();
  const palette = PALETTES.celebration;

  const [view, setView] = useState<View>('home');
  const [wishes, setWishes] = useState<ParsedWish[]>(() => listWishFiles('wishes'));
  const [selectedWish, setSelectedWish] = useState<ParsedWish | null>(null);
  const [compileResult, setCompileResult] = useState<CompileResult | null>(null);
  const [publishResult, setPublishResult] = useState<PublishResult | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [burnInput, setBurnInput] = useState<string>('');

  const refreshWishes = () => setWishes(listWishFiles('wishes'));

  useInput((input, key) => {
    if (view === 'wizard' || view === 'burn' || view === 'preview_ink') return;
    if (input === 'q' && view === 'home') {
      exit();
    }
    if (key.escape && view !== 'home') {
      setView(view === 'inspect' ? 'detail' : 'home');
    }
  });

  const handleBuild = (wish: ParsedWish): CompileResult => {
    const compiler = new WishCompiler('terminal', 'web', 'build', 'dist');
    const name = path.basename(wish.filePath || 'wish', path.extname(wish.filePath || 'wish.md'));
    const res = compiler.compile(wish, name);
    setCompileResult(res);
    return res;
  };

  const handlePreviewBash = (wish: ParsedWish) => {
    const res = handleBuild(wish);
    try {
      execFileSync('bash', [res.shPath], { stdio: 'inherit' });
    } catch {
      // Ignore Ctrl+C during preview
    }
    setStatusMessage(`Previewed compiled ${res.shPath}`);
  };

  const handlePublish = async (wish: ParsedWish) => {
    if (!isGhAuthenticated()) {
      setStatusMessage('GitHub CLI (gh) is not authenticated. Run `gh auth login` first.');
      setView('status');
      return;
    }
    setBusy(true);
    setView('status');
    setStatusMessage('Compiling multi-OS Ink + fallback players and publishing secret Gist...');
    try {
      const compiled = handleBuild(wish);
      const pub = await publishGist(
        compiled.shPath,
        compiled.ps1Path,
        `terminal-wishes: ${wish.meta.recipient}`
      );
      setPublishResult(pub);
      setStatusMessage('Published successfully! Send one of the commands below:');
    } catch (err) {
      setStatusMessage(`Publish failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  if (view === 'preview_ink' && selectedWish) {
    return (
      <WishPlayer
        payload={toPayload(selectedWish)}
        onExit={() => setView('detail')}
      />
    );
  }

  const homeItems = [
    ...wishes.map((w) => {
      const name = path.basename(w.filePath || 'wish.md');
      const lock = w.meta.encrypted ? '[LOCKED]' : '[OPEN]';
      return {
        label: `${w.meta.recipient} — ${w.meta.occasion} (${name}) ${lock}`,
        value: `wish:${w.filePath}`,
      };
    }),
    { label: '+ Create New Wish (Interactive Wizard)', value: 'action:new' },
    { label: 'Burn / Delete Published Gist', value: 'action:burn' },
    { label: 'Exit', value: 'action:exit' },
  ];

  return (
    <Box
      flexDirection="column"
      alignItems="center"
      justifyContent="center"
      width={size.columns}
      minHeight={Math.max(size.rows - 1, 22)}
      padding={1}
    >
      <Header
        title="Multi-OS Animated Wish Studio (Ink + curl / PowerShell / Web)"
        size={size}
      />

      {view === 'home' && (
        <Box
          flexDirection="column"
          width={size.contentWidth}
          borderStyle="round"
          borderColor={palette.cardBorderInk}
          paddingX={2}
          paddingY={1}
        >
          <Text bold color={palette.secondaryHex}>
            Wish Library ({wishes.length} found)
          </Text>
          <Box marginTop={1}>
            <SelectInput
              items={homeItems}
              onSelect={(item) => {
                if (item.value === 'action:new') {
                  setView('wizard');
                } else if (item.value === 'action:burn') {
                  setBurnInput('');
                  setView('burn');
                } else if (item.value === 'action:exit') {
                  exit();
                } else if (item.value.startsWith('wish:')) {
                  const fp = item.value.slice(5);
                  const found = wishes.find((w) => w.filePath === fp) ?? parseWishFile(fp);
                  setSelectedWish(found);
                  setCompileResult(null);
                  setPublishResult(null);
                  setStatusMessage('');
                  setView('detail');
                }
              }}
            />
          </Box>
          <Box marginTop={1}>
            <Text color={palette.mutedHex}>Use ↑/↓ + Enter to select, q to quit.</Text>
          </Box>
        </Box>
      )}

      {view === 'detail' && selectedWish && (
        <Box
          flexDirection="column"
          width={size.contentWidth}
          borderStyle="round"
          borderColor={palette.secondaryHex}
          paddingX={2}
          paddingY={1}
        >
          <Text bold color={palette.primaryHex}>
            Wish: {selectedWish.meta.recipient} ({selectedWish.meta.occasion})
          </Text>
          <Text color={palette.mutedHex}>
            Theme: {selectedWish.meta.theme}  •  Animation: {selectedWish.meta.animation_type}  •  {' '}
            {selectedWish.meta.encrypted ? 'AES-256 Encrypted' : 'Open'}
          </Text>
          {statusMessage ? (
            <Box marginTop={1}>
              <Text color={palette.accentHex}>{statusMessage}</Text>
            </Box>
          ) : null}
          {compileResult ? (
            <Box marginTop={1} flexDirection="column">
              <Text color="#38EF7D">Artifacts ready in build/:</Text>
              <Text color={palette.mutedHex}>  {compileResult.shPath} | {compileResult.ps1Path} | {compileResult.htmlPath}</Text>
            </Box>
          ) : null}
          <Box marginTop={1}>
            <SelectInput
              items={[
                { label: 'Preview Interactive Ink Experience (Recipient View)', value: 'preview_ink' },
                { label: 'Test Compiled curl Script (bash)', value: 'preview_bash' },
                { label: 'Inspect Raw Wish Content', value: 'inspect' },
                { label: 'Build Multi-OS Players (.sh, .ps1, .html)', value: 'build' },
                { label: 'Publish Secret Gist & Get curl / irm Commands', value: 'publish' },
                { label: 'Back to Wish Library', value: 'back' },
              ]}
              onSelect={(item) => {
                if (item.value === 'preview_ink') {
                  setView('preview_ink');
                } else if (item.value === 'preview_bash') {
                  handlePreviewBash(selectedWish);
                } else if (item.value === 'inspect') {
                  setView('inspect');
                } else if (item.value === 'build') {
                  const res = handleBuild(selectedWish);
                  setStatusMessage(`Built: ${res.shPath}, ${res.ps1Path}, ${res.htmlPath}`);
                } else if (item.value === 'publish') {
                  void handlePublish(selectedWish);
                } else if (item.value === 'back') {
                  setView('home');
                }
              }}
            />
          </Box>
          <Box marginTop={1}>
            <Text color={palette.mutedHex}>Esc to return to library.</Text>
          </Box>
        </Box>
      )}

      {view === 'inspect' && selectedWish && (
        <Box
          flexDirection="column"
          width={size.contentWidth}
          borderStyle="round"
          borderColor={palette.accentHex}
          paddingX={2}
          paddingY={1}
        >
          <Text bold color={palette.accentHex}>
            Banner: {selectedWish.banner}
          </Text>
          <Box marginY={1} flexDirection="column">
            <Text>{selectedWish.message}</Text>
          </Box>
          <Text color={palette.mutedHex}>{selectedWish.footer}</Text>
          <Box marginTop={1}>
            <Text color={palette.mutedHex}>Press Esc to go back.</Text>
          </Box>
        </Box>
      )}

      {view === 'wizard' && (
        <WishWizard
          size={size}
          onCreated={(fp) => {
            refreshWishes();
            setSelectedWish(parseWishFile(fp));
            setStatusMessage(`Created ${fp}`);
            setView('detail');
          }}
          onCancel={() => setView('home')}
        />
      )}

      {view === 'burn' && (
        <Box
          flexDirection="column"
          width={size.contentWidth}
          borderStyle="round"
          borderColor="red"
          paddingX={2}
          paddingY={1}
        >
          <Text bold color="red">
            Burn Secret Gist (Esc to cancel)
          </Text>
          <Text>Enter Gist ID or URL to delete permanently:</Text>
          <TextInput
            value={burnInput}
            onChange={setBurnInput}
            onSubmit={(val) => {
              const ok = burnGist(val);
              setPublishResult(null);
              setStatusMessage(
                ok ? `Gist ${val} deleted permanently.` : `Failed to delete Gist ${val}.`
              );
              setView('status');
            }}
            placeholder="https://gist.github.com/..."
          />
        </Box>
      )}

      {view === 'status' && (
        <Box
          flexDirection="column"
          width={size.contentWidth}
          borderStyle="round"
          borderColor={palette.secondaryHex}
          paddingX={2}
          paddingY={1}
        >
          {busy ? (
            <Box>
              <Text color={palette.secondaryHex}>
                <Spinner type="dots" /> {statusMessage}
              </Text>
            </Box>
          ) : (
            <Box flexDirection="column">
              <Text bold color="#38EF7D">
                {statusMessage}
              </Text>
              {publishResult && (
                <Box flexDirection="column" marginTop={1}>
                  <Text color={palette.secondaryHex}>Linux / macOS (short):</Text>
                  <Text bold>  {publishResult.unixCommand}</Text>
                  <Text color={palette.secondaryHex}>Linux / macOS (direct raw):</Text>
                  <Text>  {publishResult.unixDirectCommand}</Text>
                  <Text color={palette.primaryHex}>Windows PowerShell (short):</Text>
                  <Text bold>  {publishResult.windowsCommand}</Text>
                  <Text color={palette.primaryHex}>Windows PowerShell (direct raw):</Text>
                  <Text>  {publishResult.windowsDirectCommand}</Text>
                  <Box marginTop={1}>
                    <Text color={palette.mutedHex}>Gist URL: {publishResult.gistUrl}</Text>
                  </Box>
                </Box>
              )}
              <Box marginTop={1}>
                <Text color={palette.mutedHex}>Press Esc to return.</Text>
              </Box>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};
