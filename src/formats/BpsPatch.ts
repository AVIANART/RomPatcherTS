/**
 * BPS patch format. Based on RomPatcher.js / LttP Adjuster (MIT).
 * Spec: https://www.romhacking.net/documents/746/
 */

import { BinaryFile } from '../BinaryFile';
import { crc32 } from '../checksum';
import type { Patch } from './Patch';

const BPS_MAGIC = 'BPS1';

const enum BpsActionType {
    SourceRead = 0,
    TargetRead = 1,
    SourceCopy = 2,
    TargetCopy = 3,
}

type BpsAction =
    | { type: BpsActionType.SourceRead; length: number }
    | { type: BpsActionType.TargetRead; length: number; bytes: number[] }
    | { type: BpsActionType.SourceCopy; length: number; relativeOffset: number }
    | { type: BpsActionType.TargetCopy; length: number; relativeOffset: number };

function readVlv(file: BinaryFile): number {
    let data = 0;
    let shift = 1;
    for(;;) {
        const x = file.readU8();
        data += (x & 0x7f) * shift;
        if(x & 0x80) {
            break;
        }
        shift <<= 7;
        data += shift;
    }
    return data;
}

export class BpsPatch implements Patch {
    readonly format = 'bps' as const;
    sourceSize = 0;
    targetSize = 0;
    metaData = '';
    actions: BpsAction[] = [];
    sourceChecksum = 0;
    targetChecksum = 0;
    patchChecksum = 0;

    validateSource(rom: BinaryFile, headerSize = 0): boolean {
        return this.sourceChecksum === crc32(rom, headerSize);
    }

    apply(rom: BinaryFile, validate = true): BinaryFile {
        if(validate && !this.validateSource(rom)) {
            throw new Error('error_crc_input');
        }

        const target = new BinaryFile(this.targetSize, rom.fileName, rom.fileType);
        let sourceRelativeOffset = 0;
        let targetRelativeOffset = 0;

        for(const action of this.actions) {
            if(action.type === BpsActionType.SourceRead) {
                rom.copyToFile(target, target.offset, action.length);
                target.skip(action.length);
            } else if(action.type === BpsActionType.TargetRead) {
                target.writeBytes(action.bytes);
            } else if(action.type === BpsActionType.SourceCopy) {
                sourceRelativeOffset += action.relativeOffset;
                let remaining = action.length;
                while(remaining--) {
                    target.writeU8(rom.u8[sourceRelativeOffset]!);
                    sourceRelativeOffset++;
                }
            } else {
                targetRelativeOffset += action.relativeOffset;
                let remaining = action.length;
                while(remaining--) {
                    target.writeU8(target.u8[targetRelativeOffset]!);
                    targetRelativeOffset++;
                }
            }
        }

        if(validate && this.targetChecksum !== crc32(target)) {
            throw new Error('error_crc_output');
        }

        return target;
    }

    static parse(file: BinaryFile): BpsPatch {
        const patch = new BpsPatch();
        const savedEndian = file.littleEndian;
        file.littleEndian = true;
        file.seek(0);

        const magic = file.readString(4);
        if(magic !== BPS_MAGIC) {
            file.littleEndian = savedEndian;
            throw new Error('Invalid BPS patch');
        }

        patch.sourceSize = readVlv(file);
        patch.targetSize = readVlv(file);

        const metaDataLength = readVlv(file);
        if(metaDataLength > 0) {
            patch.metaData = file.readString(metaDataLength);
        }

        const endActionsOffset = file.fileSize - 12;
        while(file.offset < endActionsOffset) {
            const data = readVlv(file);
            const type = (data & 3) as BpsActionType;
            const length = (data >> 2) + 1;

            if(type === BpsActionType.TargetRead) {
                patch.actions.push({
                    type,
                    length,
                    bytes: file.readBytes(length),
                });
            } else if(type === BpsActionType.SourceCopy || type === BpsActionType.TargetCopy) {
                const relativeOffset = readVlv(file);
                patch.actions.push({
                    type,
                    length,
                    relativeOffset: (relativeOffset & 1 ? -1 : 1) * (relativeOffset >> 1),
                });
            } else {
                patch.actions.push({ type: BpsActionType.SourceRead, length });
            }
        }

        patch.sourceChecksum = file.readU32();
        patch.targetChecksum = file.readU32();
        patch.patchChecksum = file.readU32();

        if(patch.patchChecksum !== crc32(file, 0, true)) {
            file.littleEndian = savedEndian;
            throw new Error('error_crc_patch');
        }

        file.littleEndian = savedEndian;
        return patch;
    }
}
