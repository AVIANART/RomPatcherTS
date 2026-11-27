/**
 * ALTTP sprite (.zspr / raw / ROM extract) parser.
 * Based on ZeldaSprite.js from LttP Adjuster (MIT).
 */

import { BinaryFile } from '../BinaryFile';

export const DEFAULT_SPRITE_PALETTE: number[] = [
    255, 127, 126, 35, 183, 17, 158, 54, 165, 20, 255, 1, 120, 16, 157,
    89, 71, 54, 104, 59, 74, 10, 239, 18, 92, 42, 113, 21, 24, 122,
    255, 127, 126, 35, 183, 17, 158, 54, 165, 20, 255, 1, 120, 16, 157,
    89, 128, 105, 145, 118, 184, 38, 127, 67, 92, 42, 153, 17, 24, 122,
    255, 127, 126, 35, 183, 17, 158, 54, 165, 20, 255, 1, 120, 16, 157,
    89, 87, 16, 126, 69, 243, 109, 185, 126, 92, 42, 39, 34, 24, 122,
    255, 127, 126, 35, 218, 17, 158, 54, 165, 20, 255, 1, 120, 16, 151,
    61, 71, 54, 104, 59, 74, 10, 239, 18, 126, 86, 114, 24, 24, 122,
];

export const DEFAULT_GLOVE_PALETTE: number[] = [246, 82, 118, 3];

export class ZsprSprite {
    sprite: number[] = [];
    palette: number[] = [...DEFAULT_SPRITE_PALETTE];
    glovePalette: number[] = [...DEFAULT_GLOVE_PALETTE];

    static fromBytes(source: ArrayBuffer | ArrayBufferView | BinaryFile): ZsprSprite {
        const file = source instanceof BinaryFile
            ? source
            : new BinaryFile(source);
        const savedEndian = file.littleEndian;
        file.littleEndian = true;
        file.seek(0);

        const result = new ZsprSprite();

        try {
            if(file.fileSize === 0x7000) {
                result.sprite = file.readBytes(0x7000);
                result.palette = [...DEFAULT_SPRITE_PALETTE];
                result.glovePalette = [...DEFAULT_GLOVE_PALETTE];
            } else if(file.fileSize === 0x7078) {
                result.sprite = file.readBytes(0x7000);
                result.palette = file.readBytes(0x78);
                file.seek(0x7036);
                const glove1 = file.readBytes(0x2);
                file.seek(0x7054);
                const glove2 = file.readBytes(0x2);
                result.glovePalette = [...glove1, ...glove2];
            } else if(file.fileSize === 0x707C) {
                result.sprite = file.readBytes(0x7000);
                result.palette = file.readBytes(0x78);
                result.glovePalette = file.readBytes(0x4);
            } else if(file.fileSize >= 0x100000 && file.fileSize <= 0x200000) {
                file.seek(0x80000);
                result.sprite = file.readBytes(0x7000);
                file.seek(0xDD308);
                result.palette = file.readBytes(0x78);
                file.seek(0xDEDF5);
                result.glovePalette = file.readBytes(0x4);
            } else {
                const magic = file.readString(4);
                if(magic !== 'ZSPR') {
                    throw new Error('Unrecognized sprite format');
                }
                ZsprSprite.parseZspr(result, file);
            }
        } finally {
            file.littleEndian = savedEndian;
        }

        return result;
    }

    private static parseZspr(sprite: ZsprSprite, fileData: BinaryFile): void {
        fileData.seek(0x9);
        const spriteOffset = fileData.readU32();
        const spriteSize = fileData.readU16();
        const paletteOffset = fileData.readU32();
        const paletteSize = fileData.readU16();

        fileData.seek(spriteOffset);
        sprite.sprite = fileData.readBytes(spriteSize);

        if(paletteSize === 0) {
            sprite.palette = [...DEFAULT_SPRITE_PALETTE];
            sprite.glovePalette = [...DEFAULT_GLOVE_PALETTE];
            return;
        }

        fileData.seek(paletteOffset);
        if(paletteSize === 0x78) {
            sprite.palette = fileData.readBytes(0x78);
            sprite.glovePalette = [...DEFAULT_GLOVE_PALETTE];
        } else if(paletteSize === 0x7C) {
            sprite.palette = fileData.readBytes(0x78);
            sprite.glovePalette = fileData.readBytes(0x4);
        } else {
            throw new Error(`Unsupported ZSPR palette size: ${paletteSize}`);
        }
    }
}
