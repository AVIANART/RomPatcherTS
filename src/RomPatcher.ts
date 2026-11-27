/**
 * High-level ROM patch + optional ALTTP adjust facade.
 */

import { BinaryFile } from './BinaryFile';
import { AlttpAdjuster } from './alttp/AlttpAdjuster';
import type { AdjusterOptions } from './alttp/AdjusterOptions';
import { detectAndParsePatch, type DetectPatchOptions } from './formats/detectPatch';
import type { Patch } from './formats/Patch';

export interface ApplyOptions extends DetectPatchOptions {
    validateBps?: boolean;
    adjust?: AdjusterOptions;
    outputFileName?: string;
}

function toBinaryFile(
    source: BinaryFile | ArrayBuffer | ArrayBufferView | Blob,
    fallbackName: string,
): Promise<BinaryFile> | BinaryFile {
    if(source instanceof BinaryFile) {
        return source;
    }
    if(typeof Blob !== 'undefined' && source instanceof Blob) {
        return BinaryFile.fromBlob(source, source instanceof File ? source.name : fallbackName);
    }
    return new BinaryFile(source as ArrayBuffer | ArrayBufferView, fallbackName);
}

export class RomPatcher {
    async apply(
        romSource: BinaryFile | ArrayBuffer | ArrayBufferView | Blob,
        patchSource: BinaryFile | ArrayBuffer | ArrayBufferView | Blob,
        options: ApplyOptions = {},
    ): Promise<BinaryFile> {
        const rom = await Promise.resolve(toBinaryFile(romSource, 'rom.sfc'));
        const patchFile = await Promise.resolve(toBinaryFile(patchSource, 'patch.bin'));
        const patch = detectAndParsePatch(patchFile, options);
        return this.applyParsed(rom, patch, options);
    }

    applyParsed(
        rom: BinaryFile,
        patch: Patch,
        options: ApplyOptions = {},
    ): BinaryFile {
        const validate = options.validateBps !== false;
        const patched = patch.apply(rom, validate);
        patched.fileName = options.outputFileName
            ?? patchFileNameToSfc(patchFileNameHint(patch, rom.fileName));

        if(options.adjust) {
            return new AlttpAdjuster(patched).apply(options.adjust);
        }
        return patched;
    }

    adjust(rom: BinaryFile, options: AdjusterOptions = {}): BinaryFile {
        return new AlttpAdjuster(rom).apply(options);
    }
}

function patchFileNameHint(_patch: Patch, romName: string): string {
    return romName;
}

function patchFileNameToSfc(name: string): string {
    return name.replace(/\.[^.]*$/, '') + '.sfc';
}
