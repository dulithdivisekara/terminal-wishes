import { useEffect, useState } from 'react';
import { useStdout } from 'ink';

export interface TerminalSize {
  columns: number;
  rows: number;
  isCompact: boolean;
  contentWidth: number;
}

export function useTerminalSize(): TerminalSize {
  const { stdout } = useStdout();
  const [size, setSize] = useState<{ columns: number; rows: number }>({
    columns: stdout?.columns || 80,
    rows: stdout?.rows || 24,
  });

  useEffect(() => {
    if (!stdout) return;
    const onResize = () => {
      if (stdout.isTTY) {
        try {
          stdout.write('\x1b[2J\x1b[H');
        } catch {}
      }
      setSize({
        columns: stdout.columns || 80,
        rows: stdout.rows || 24,
      });
    };
    stdout.on('resize', onResize);
    return () => {
      stdout.off('resize', onResize);
    };
  }, [stdout]);

  return {
    columns: size.columns,
    rows: size.rows,
    isCompact: size.columns < 65,
    contentWidth: Math.max(36, Math.min(size.columns - 4, 92)),
  };
}
