import type { ZsprSprite } from './ZsprSprite';

/** `quad` is accepted as an alias for `quadruple` (old avianart-web HeartSpeed value). */
export type HeartBeepRate = 'off' | 'half' | 'quarter' | 'normal' | 'double' | 'quadruple' | 'quad';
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
    /** MSU-1 track resume behavior. */
    msu1Resume?: boolean;
    /** Reduce flashing (epilepsy-friendly / race default). */
    reduceFlashing?: boolean;
    overworldPalettes?: PaletteShuffleMode;
    underworldPalettes?: PaletteShuffleMode;
    /** Legacy SFX ID shuffle. */
    shuffleSfx?: boolean;
    /** Shuffle instruments used by SFX sequences (OWR). */
    shuffleSfxInstruments?: boolean;
    /** Shuffle instruments used by song sequences (OWR). */
    shuffleSongInstruments?: boolean;
    /** Optional RNG seed for shuffle options. */
    shuffleSeed?: number;
    sprite?: ZsprSprite | null;
}
