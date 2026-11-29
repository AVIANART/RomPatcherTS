/**
 * ALTTP aesthetic adjuster.
 * Based on ZeldaPatcher.js from LttP Adjuster (MIT), with bug fixes.
 */

import { randomize, type PaletteMode } from '@maseya/z3pr';
import type { BinaryFile } from '../BinaryFile';
import { writeSnesChecksum } from '../checksum';
import type {
    AdjusterOptions,
    HeartBeepRate,
    HeartColor,
    MenuSpeed,
    PaletteShuffleMode,
} from './AdjusterOptions';
import type { ZsprSprite } from './ZsprSprite';
import {
    vanillaOwPaletteData,
    vanillaOwPaletteData2,
    vanillaUwPaletteData,
} from './vanillaPalettes';
import { randomizeSfx } from './SfxShuffler';
import { randomizeSfxInstruments, randomizeSongInstruments } from './InstrumentShuffler';

const BEEP_VALUES: Record<Exclude<HeartBeepRate, 'quad'>, number> = {
    off: 0x00,
    half: 0x40,
    quarter: 0x80,
    normal: 0x20,
    double: 0x10,
    // Half of double — matches avianart-web Quadruple Speed intent.
    quadruple: 0x08,
};

const HEART_COLORS: Exclude<HeartColor, 'random'>[] = ['red', 'blue', 'green', 'yellow'];

const PALETTE_MODE_MAP: Record<PaletteShuffleMode, PaletteMode> = {
    none: 'none',
    shuffled: 'maseya',
    blackout: 'blackout',
    grayscale: 'grayscale',
    legacy: 'classic',
    puke: 'puke',
};

export class AlttpAdjuster {
    constructor(private readonly rom: BinaryFile) {}

    apply(options: AdjusterOptions = {}): BinaryFile {
        const {
            heartBeep = 'normal',
            heartColor = 'red',
            quickswap = false,
            menuSpeed = 'normal',
            music = true,
            msu1Resume = true,
            reduceFlashing = true,
            overworldPalettes = 'none',
            underworldPalettes = 'none',
            shuffleSfx = false,
            shuffleSfxInstruments = false,
            shuffleSongInstruments = false,
            shuffleSeed,
            sprite = null,
        } = options;

        this.applyQuickswap(quickswap);
        this.applyMusic(music);
        this.applyMsu1Resume(msu1Resume);
        this.applyReduceFlashing(reduceFlashing);
        this.applyMenuSpeed(menuSpeed);
        this.applyHeartBeep(heartBeep);
        this.applyHeartColor(heartColor);
        if(sprite) {
            this.applySprite(sprite);
        }
        this.applyVanillaPalettes();
        this.applyPaletteShuffle(underworldPalettes, overworldPalettes);

        const seed = shuffleSeed ?? (Date.now() >>> 0);
        if(shuffleSfx) {
            randomizeSfx(this.rom, seed);
        }
        if(shuffleSfxInstruments) {
            randomizeSfxInstruments(this.rom, seed ^ 0x51f51f51);
        }
        if(shuffleSongInstruments) {
            randomizeSongInstruments(this.rom, seed ^ 0xa5a5a5a5);
        }

        writeSnesChecksum(this.rom);
        return this.rom;
    }

    private applyQuickswap(isQuickswap: boolean): void {
        this.rom.seekWriteU8(0x18004B, isQuickswap ? 0x01 : 0x00);
    }

    private applyMenuSpeed(speed: MenuSpeed): void {
        if(speed === 'instant') {
            this.rom.seekWriteU8(0x6DD9A, 0x20);
            this.rom.seekWriteU8(0x6DF2A, 0x20);
            this.rom.seekWriteU8(0x6E0E9, 0x20);
        } else {
            this.rom.seekWriteU8(0x6DD9A, 0x11);
            this.rom.seekWriteU8(0x6DF2A, 0x12);
            this.rom.seekWriteU8(0x6E0E9, 0x12);
        }

        switch(speed) {
            case 'instant':
                this.rom.seekWriteU8(0x180048, 0xE8);
                break;
            case 'double':
                this.rom.seekWriteU8(0x180048, 0x10);
                break;
            case 'triple':
                this.rom.seekWriteU8(0x180048, 0x18);
                break;
            case 'quadruple':
                this.rom.seekWriteU8(0x180048, 0x20);
                break;
            case 'half':
                this.rom.seekWriteU8(0x180048, 0x04);
                break;
            default:
                this.rom.seekWriteU8(0x180048, 0x08);
                break;
        }
    }

    private applyHeartBeep(rate: HeartBeepRate): void {
        const normalized = rate === 'quad' ? 'quadruple' : rate;
        const value = BEEP_VALUES[normalized];
        if(value === undefined) {
            throw new Error(`Invalid heart beep rate: ${rate}`);
        }
        this.rom.seekWriteU8(0x180033, value);
    }

    private applyMsu1Resume(enabled: boolean): void {
        this.rom.seekWriteU8(0x18021D, enabled ? 0x08 : 0x00);
        this.rom.seekWriteU8(0x18021E, enabled ? 0x07 : 0x00);
    }

    private applyReduceFlashing(enabled: boolean): void {
        this.rom.seekWriteU8(0x18017F, enabled ? 0x01 : 0x00);
    }

    /**
     * Fixed vs upstream: valid comparison on ROM major version at 0x7FE2.
     * VT major version >= 3 uses the new single-byte heart color location.
     */
    private applyHeartColor(color: HeartColor): void {
        let resolved: Exclude<HeartColor, 'random'> = color === 'random'
            ? HEART_COLORS[Math.floor(Math.random() * 4)]!
            : color;

        if(!HEART_COLORS.includes(resolved)) {
            throw new Error(`Invalid heart color: ${color}`);
        }

        const majorVersion = this.rom.seekReadBytes(0x7FE2, 2)[0]!;
        if(majorVersion >= 3) {
            const colorValues: Record<Exclude<HeartColor, 'random'>, number> = {
                red: 0x00,
                blue: 0x01,
                green: 0x02,
                yellow: 0x03,
            };
            this.rom.seekWriteU8(0x187020, colorValues[resolved]);
            return;
        }

        const colorValues: Record<Exclude<HeartColor, 'random'>, [number, number]> = {
            red: [0x24, 0x06],
            blue: [0x2C, 0x0E],
            green: [0x3C, 0x1A],
            yellow: [0x28, 0x0A],
        };
        const addresses = [
            0x6FA1E, 0x6FA20, 0x6FA22, 0x6FA24, 0x6FA26,
            0x6FA28, 0x6FA2A, 0x6FA2C, 0x6FA2E, 0x6FA30,
        ];
        for(const address of addresses) {
            this.rom.seekWriteU8(address, colorValues[resolved][0]);
        }
        this.rom.seekWriteU8(0x65561, colorValues[resolved][1]);
    }

    private applyMusic(musicEnabled: boolean): void {
        const addresses = {
            list: [0x0CFE18, 0x0CFEC1, 0x0D0000, 0x0D00E7, 0x18021A],
            on: [[0x70], [0xC0], [0xDA, 0x58], [0xDA, 0x58], [0x00]],
            off: [[0x00], [0x00], [0x00, 0x00], [0xC4, 0x58], [1]],
        };
        const which = musicEnabled ? 'on' : 'off';
        addresses.list.forEach((address, i) => {
            this.rom.seekWriteBytes(address, addresses[which][i]!);
        });
    }

    private applySprite(sprite: ZsprSprite): void {
        this.rom.seekWriteBytes(0x80000, sprite.sprite);
        this.rom.seekWriteBytes(0xDD308, sprite.palette);
        this.rom.seekWriteBytes(0xDEDF5, sprite.glovePalette);
    }

    private applyVanillaPalettes(): void {
        this.rom.seekWriteBytes(0xDE604, vanillaOwPaletteData);
        this.rom.seekWriteBytes(0xDD734, vanillaUwPaletteData);
        for(let i = 0; i < vanillaOwPaletteData2.addresses.length; i++) {
            this.rom.seekWriteBytes(
                vanillaOwPaletteData2.addresses[i]!,
                vanillaOwPaletteData2.data[i]!,
            );
        }
    }

    private applyPaletteShuffle(
        uwPalettes: PaletteShuffleMode,
        owPalettes: PaletteShuffleMode,
    ): void {
        let romData: Uint8Array = new Uint8Array(this.rom.u8);

        romData = randomize(romData, {
            randomize_dungeon: true,
            mode: PALETTE_MODE_MAP[uwPalettes],
        }) as Uint8Array;

        romData = randomize(romData, {
            randomize_overworld: true,
            mode: PALETTE_MODE_MAP[owPalettes],
        }) as Uint8Array;

        this.rom.seekWriteBytes(0, romData);
    }
}
