declare module '@maseya/z3pr' {
    export type PaletteMode =
        | 'none'
        | 'maseya'
        | 'grayscale'
        | 'blackout'
        | 'classic'
        | 'dizzy'
        | 'sick'
        | 'puke';

    export interface RandomizeOptions {
        mode?: PaletteMode;
        randomize_overworld?: boolean;
        randomize_dungeon?: boolean;
        randomize_link_sprite?: boolean;
        randomize_sword?: boolean;
        randomize_shield?: boolean;
        randomize_hud?: boolean;
        seed?: number | number[];
    }

    export function randomize(rom: Uint8Array, options?: RandomizeOptions): Uint8Array;
    export function randomize_copy(rom: Uint8Array, options?: RandomizeOptions): Uint8Array;
}
