import React from 'react';
import { Box, Text } from 'ink';
import type { TerminalSize } from './useTerminalSize.js';
import { PALETTES, renderGradientLine } from '../player/palettes.js';

interface HeaderProps {
  title: string;
  size: TerminalSize;
}

function getDec1Status(): string {
  const now = new Date();
  const year = now.getMonth() === 11 && now.getDate() > 1 ? now.getFullYear() + 1 : now.getFullYear();
  const dec1 = new Date(year, 11, 1);
  const diffDays = Math.ceil((dec1.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (now.getMonth() === 11 && now.getDate() === 1) {
    return 'Dec 1: TODAY';
  }
  return `Dec 1 in ${diffDays}d`;
}

export const Header: React.FC<HeaderProps> = ({ title, size }) => {
  const dec1Label = getDec1Status();
  const palette = PALETTES.celebration;

  return (
    <Box
      flexDirection="column"
      width={size.contentWidth}
      borderStyle="round"
      borderColor={palette.borderInk}
      paddingX={2}
      marginBottom={1}
    >
      <Box justifyContent="space-between">
        <Text>{renderGradientLine('✦ terminal-wishes studio ✦', palette.gradient)}</Text>
        <Text color={palette.secondaryHex}>
          {size.isCompact ? dec1Label : `${dec1Label}  •  ${size.columns}x${size.rows}`}
        </Text>
      </Box>
      <Text color={palette.mutedHex}>{title}</Text>
    </Box>
  );
};
