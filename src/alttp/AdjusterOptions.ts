import type { ZsprSprite } from './ZsprSprite';

export type HeartBeepRate = 'off' | 'half' | 'quarter' | 'normal' | 'double';
export type HeartColor = 'red' | 'blue' | 'green' | 'yellow' | 'random';
export type MenuSpeed = 'normal' | 'instant' | 'double' | 'triple' | 'quadruple' | 'half';
export type PaletteShuffleMode = 'none' | 'shuffled' | 'blackout' | 'grayscale' | 'legacy' | 'puke';

export interface AdjusterOptions {
    heartBeep?: HeartBeepRate;
    heartColor?: HeartColor;
    quickswap?: boolean;
    menuSpeed?: MenuSpeed;
    /** When true, music is enabled. */
    music?: boolean;
    overworldPalettes?: PaletteShuffleMode;
    underworldPalettes?: PaletteShuffleMode;
    sprite?: ZsprSprite | null;
}
