import { BinaryFile } from '../BinaryFile';
import type { Patch } from './Patch';
import { IpsPatch } from './IpsPatch';
import { BpsPatch } from './BpsPatch';
import { extractSinglePatchFromZip, isZipMagic } from './ZipReader';

export interface DetectPatchOptions {
    /** When the input is a ZIP with multiple patches, pick this entry name. */
    zipEntryName?: string;
}

export function detectAndParsePatch(file: BinaryFile, options: DetectPatchOptions = {}): Patch {
    file.seek(0);

    if(isZipMagic(file)) {
        const extracted = extractSinglePatchFromZip(file, options.zipEntryName);
        return detectAndParsePatch(extracted);
    }

    const header = file.readString(Math.min(5, file.fileSize));
    file.seek(0);

    if(header.startsWith('PATCH')) {
        return IpsPatch.parse(file);
    }
    if(header.startsWith('BPS1')) {
        return BpsPatch.parse(file);
    }

    throw new Error('Unsupported or invalid patch file (expected IPS, BPS, or ZIP)');
}
