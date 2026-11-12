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
import { burnGist, isGhAuthenticated, publishGist } from '../core/publisher.js';
import type { CompileResult, ParsedWish, PublishResult } from '../core/types.js';

type View = 'home' | 'detail' | 'inspect' | 'wizard' | 'burn' | 'status';

export const App: React.FC = () => {
  const { exit } = useApp();
  const size = useTerminalSize();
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
    if (view === 'wizard' || view === 'burn') return;
    if (input === 'q' && view === 'home') {
      exit();
    }
    if (key.escape && view !== 'home') {
      setView(view === 'inspect' ? 'detail' : 'home');
    }
  });

  const handleBuild = (wish: ParsedWish): CompileResult => {
    const compiler = new WishCompiler('templates', 'build');
    const name = path.basename(wish.filePath || 'wish', path.extname(wish.filePath || 'wish.md'));
    const res = compiler.compile(wish, name);
    setCompileResult(res);
    return res;
  };

  const handlePreview = (wish: ParsedWish) => {
    const res = handleBuild(wish);
    try {
      execFileSync('bash', [res.shPath], { stdio: 'inherit' });
    } catch {
      // Ignore user Ctrl+C during preview
    }
    setStatusMessage(`Previewed ${res.name} (${res.shPath})`);
  };

  const handlePublish = async (wish: ParsedWish) => {
    if (!isGhAuthenticated()) {
      setStatusMessage('GitHub CLI (gh) is not authenticated. Run `gh auth login` first.');
      setView('status');
      return;
    }
    setBusy(true);
    setView('status');
    setStatusMessage('Compiling multi-OS players and publishing secret Gist...');
    try {
      const compiled = handleBuild(wish);
      const pub = await publishGist(
        compiled.shPath,
        compiled.ps1Path,
        `terminal-wishes: ${wish.meta.recipient}`
      );
      setPublishResult(pub);
      setStatusMessage('Published successfully! Copy a command below to send:');
    } catch (err) {
      setStatusMessage(`Publish failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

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
    <Box flexDirection="column" padding={1}>
      <Header
        title="Interactive Multi-OS Wish Studio (curl / PowerShell / Web)"
        size={size}
      />

      {view === 'home' && (
        <Box
          flexDirection="column"
          width={size.contentWidth}
          borderStyle="single"
          borderColor="cyan"
          padding={1}
        >
          <Text bold color="cyan">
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
            <Text dimColor>Use Up/Down + Enter to select, q to quit.</Text>
          </Box>
        </Box>
      )}

      {view === 'detail' && selectedWish && (
        <Box
          flexDirection="column"
          width={size.contentWidth}
          borderStyle="single"
          borderColor="green"
          padding={1}
        >
          <Text bold color="green">
            Wish: {selectedWish.meta.recipient} ({selectedWish.meta.occasion})
          </Text>
          <Text dimColor>
            Theme: {selectedWish.meta.theme} | Animation: {selectedWish.meta.animation_type} |{' '}
            {selectedWish.meta.encrypted ? 'AES-256 Encrypted' : 'Open'}
          </Text>
          {statusMessage ? (
            <Box marginTop={1}>
              <Text color="yellow">{statusMessage}</Text>
            </Box>
          ) : null}
          <Box marginTop={1}>
            <SelectInput
              items={[
                { label: 'Preview Live Animation in Terminal', value: 'preview' },
                { label: 'Inspect Wish Card & Message', value: 'inspect' },
                { label: 'Build Multi-OS Players (.sh, .ps1, .html)', value: 'build' },
                { label: 'Publish Secret Gist & Get curl / irm Commands', value: 'publish' },
                { label: 'Back to Wish Library', value: 'back' },
              ]}
              onSelect={(item) => {
                if (item.value === 'preview') {
                  handlePreview(selectedWish);
                } else if (item.value === 'inspect') {
                  setView('inspect');
                } else if (item.value === 'build') {
                  const res = handleBuild(selectedWish);
                  setStatusMessage(
                    `Built: ${res.shPath}, ${res.ps1Path}, ${res.htmlPath}`
                  );
                } else if (item.value === 'publish') {
                  void handlePublish(selectedWish);
                } else if (item.value === 'back') {
                  setView('home');
                }
              }}
            />
          </Box>
          <Box marginTop={1}>
            <Text dimColor>Esc to return to library.</Text>
          </Box>
        </Box>
      )}

      {view === 'inspect' && selectedWish && (
        <Box
          flexDirection="column"
          width={size.contentWidth}
          borderStyle="round"
          borderColor="yellow"
          padding={1}
        >
          <Text bold color="yellow">
            Banner: {selectedWish.banner}
          </Text>
          <Box marginY={1} flexDirection="column">
            <Text>{selectedWish.message}</Text>
          </Box>
          <Text dimColor>{selectedWish.footer}</Text>
          <Box marginTop={1}>
            <Text dimColor>Press Esc to go back.</Text>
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
          borderStyle="single"
          borderColor="red"
          padding={1}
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
          borderStyle="single"
          borderColor="cyan"
          padding={1}
        >
          {busy ? (
            <Box>
              <Text color="cyan">
                <Spinner type="dots" /> {statusMessage}
              </Text>
            </Box>
          ) : (
            <Box flexDirection="column">
              <Text bold color="green">
                {statusMessage}
              </Text>
              {publishResult && (
                <Box flexDirection="column" marginTop={1}>
                  <Text color="cyan">Linux / macOS (short):</Text>
                  <Text bold>  {publishResult.unixCommand}</Text>
                  <Text color="cyan">Linux / macOS (direct raw):</Text>
                  <Text>  {publishResult.unixDirectCommand}</Text>
                  <Text color="magenta">Windows PowerShell (short):</Text>
                  <Text bold>  {publishResult.windowsCommand}</Text>
                  <Text color="magenta">Windows PowerShell (direct raw):</Text>
                  <Text>  {publishResult.windowsDirectCommand}</Text>
                  <Box marginTop={1}>
                    <Text dimColor>Gist URL: {publishResult.gistUrl}</Text>
                  </Box>
                </Box>
              )}
              <Box marginTop={1}>
                <Text dimColor>Press Esc to return.</Text>
              </Box>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
};
