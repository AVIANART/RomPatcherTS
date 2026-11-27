/**
 * Checksum helpers. CRC32 based on RomPatcher.js (MIT).
 */

import type { BinaryFile } from './BinaryFile';

const CRC32_TABLE: number[] = (() => {
    const table: number[] = [];
    for(let n = 0; n < 256; n++) {
        let c = n;
        for(let k = 0; k < 8; k++) {
            c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        }
        table[n] = c;
    }
    return table;
})();

export function padZeroes(intVal: number, nBytes: number): string {
    let hexString = (intVal >>> 0).toString(16);
    while(hexString.length < nBytes * 2) {
        hexString = '0' + hexString;
    }
    return hexString;
}

export function crc32(file: BinaryFile, headerSize = 0, ignoreLast4Bytes = false): number {
    const data = headerSize > 0 ? file.u8.subarray(headerSize) : file.u8;
    let crc = 0 ^ -1;
    const len = ignoreLast4Bytes ? data.length - 4 : data.length;
    for(let i = 0; i < len; i++) {
        crc = (crc >>> 8) ^ CRC32_TABLE[(crc ^ data[i]!) & 0xff]!;
    }
    return (crc ^ -1) >>> 0;
}

/** Japanese ALttP 1.0 CRC32 (no header). */
export const JP_10_CRC32 = 0x3322effc;

export function isJapanese10Rom(file: BinaryFile): boolean {
    return crc32(file) === JP_10_CRC32;
}

/**
 * Rewrite SNES ROM checksum at 0x7FDC–0x7FDF.
 * Fixed vs LttP Adjuster: zero bytes are included in the sum.
 */
export function writeSnesChecksum(rom: BinaryFile): void {
    if(rom.fileSize < 0x7FE0) {
        throw new Error('ROM too small for SNES checksum');
    }

    let sum = 0;
    for(let i = 0; i < 0x7FDC; i++) {
        sum = (sum + rom.u8[i]!) & 0xffff;
    }
    for(let i = 0x7FE0; i < rom.fileSize; i++) {
        sum = (sum + rom.u8[i]!) & 0xffff;
    }

    const crc = (sum + 0x01fe) & 0xffff;
    const inv = crc ^ 0xffff;
    rom.seekWriteBytes(0x7FDC, [
        inv & 0xff,
        (inv >> 8) & 0xff,
        crc & 0xff,
        (crc >> 8) & 0xff,
    ]);
}
