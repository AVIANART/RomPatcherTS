/**
 * Extract patch files from ZIP archives using fflate.
 */

import { unzipSync, strFromU8 } from 'fflate';
import { BinaryFile } from '../BinaryFile';

const PATCH_NAME_RE = /\.(ips|bps)$/i;

export interface ZipEntryFile {
    fileName: string;
    data: BinaryFile;
}

export function listPatchEntriesFromZip(bytes: Uint8Array | BinaryFile): ZipEntryFile[] {
    const u8 = bytes instanceof BinaryFile ? bytes.u8 : bytes;
    const unzipped = unzipSync(u8);
    const entries: ZipEntryFile[] = [];

    for(const [fileName, data] of Object.entries(unzipped)) {
        if(fileName.endsWith('/')) {
            continue;
        }
        if(!PATCH_NAME_RE.test(fileName)) {
            continue;
        }
        const baseName = fileName.split('/').pop() ?? fileName;
        entries.push({
            fileName: baseName,
            data: new BinaryFile(data, baseName),
        });
    }

    return entries;
}

export function extractSinglePatchFromZip(
    bytes: Uint8Array | BinaryFile,
    preferredName?: string,
): BinaryFile {
    const entries = listPatchEntriesFromZip(bytes);
    if(entries.length === 0) {
        throw new Error('No IPS/BPS patch found in ZIP');
    }

    if(preferredName) {
        const match = entries.find(e => e.fileName === preferredName || e.fileName.endsWith('/' + preferredName));
        if(match) {
            return match.data;
        }
        throw new Error(`Patch entry not found in ZIP: ${preferredName}`);
    }

    if(entries.length > 1) {
        const names = entries.map(e => e.fileName).join(', ');
        throw new Error(`Multiple patch files in ZIP; specify one: ${names}`);
    }

    return entries[0]!.data;
}

export function isZipMagic(file: BinaryFile): boolean {
    if(file.fileSize < 4) {
        return false;
    }
    const u8 = file.u8;
    return u8[0] === 0x50 && u8[1] === 0x4b && u8[2] === 0x03 && u8[3] === 0x04;
}

/** Debug helper: decode UTF-8 text from unzipped bytes if needed later. */
export function decodeUtf8(data: Uint8Array): string {
    return strFromU8(data);
}
