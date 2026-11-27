import type { BinaryFile } from '../BinaryFile';

export type PatchFormat = 'ips' | 'bps';

export interface Patch {
    readonly format: PatchFormat;
    apply(rom: BinaryFile, validate?: boolean): BinaryFile;
}
