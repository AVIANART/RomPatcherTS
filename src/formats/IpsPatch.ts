/**
 * IPS patch format. Based on RomPatcher.js / LttP Adjuster (MIT).
 */

import { BinaryFile } from '../BinaryFile';
import type { Patch } from './Patch';

const IPS_MAGIC = 'PATCH';
const IPS_RECORD_RLE = 0x0000;

type IpsSimpleRecord = {
    offset: number;
    type: 'simple';
    data: number[];
};

type IpsRleRecord = {
    offset: number;
    type: 'rle';
    length: number;
    byte: number;
};

type IpsRecord = IpsSimpleRecord | IpsRleRecord;

export class IpsPatch implements Patch {
    readonly format = 'ips' as const;
    records: IpsRecord[] = [];
    truncate: number | false = false;

    apply(rom: BinaryFile): BinaryFile {
        let target: BinaryFile;

        if(this.truncate !== false) {
            target = rom.slice(0, this.truncate);
        } else {
            let newFileSize = rom.fileSize;
            for(const rec of this.records) {
                const end = rec.type === 'rle'
                    ? rec.offset + rec.length
                    : rec.offset + rec.data.length;
                if(end > newFileSize) {
                    newFileSize = end;
                }
            }

            if(newFileSize === rom.fileSize) {
                target = rom.slice(0, rom.fileSize);
            } else {
                target = new BinaryFile(newFileSize, rom.fileName, rom.fileType);
                rom.copyToFile(target, 0);
            }
        }

        for(const rec of this.records) {
            target.seek(rec.offset);
            if(rec.type === 'rle') {
                for(let j = 0; j < rec.length; j++) {
                    target.writeU8(rec.byte);
                }
            } else {
                target.writeBytes(rec.data);
            }
        }

        return target;
    }

    static parse(file: BinaryFile): IpsPatch {
        const patch = new IpsPatch();
        const savedEndian = file.littleEndian;
        file.littleEndian = false;
        file.seek(0);
        const magic = file.readString(5);
        if(magic !== IPS_MAGIC) {
            file.littleEndian = savedEndian;
            throw new Error('Invalid IPS patch');
        }

        while(!file.isEOF()) {
            const offset = file.readU24();
            if(offset === 0x454f46) { // EOF
                if(file.isEOF()) {
                    break;
                }
                if(file.offset + 3 === file.fileSize) {
                    patch.truncate = file.readU24();
                    break;
                }
            }

            const length = file.readU16();
            if(length === IPS_RECORD_RLE) {
                patch.records.push({
                    offset,
                    type: 'rle',
                    length: file.readU16(),
                    byte: file.readU8(),
                });
            } else {
                patch.records.push({
                    offset,
                    type: 'simple',
                    data: file.readBytes(length),
                });
            }
        }

        file.littleEndian = savedEndian;
        return patch;
    }
}
