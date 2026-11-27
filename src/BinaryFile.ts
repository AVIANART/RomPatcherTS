/**
 * Binary file buffer with seek/read/write helpers.
 * Based on MarcFile.js from RomPatcher.js / LttP Adjuster (MIT).
 */

export type BinaryFileSource = ArrayBuffer | ArrayBufferView | BinaryFile | number;

export class BinaryFile {
    fileName: string;
    fileType: string;
    littleEndian = false;
    offset = 0;

    private readonly bytes: Uint8Array;
    private readonly view: DataView;

    constructor(source: BinaryFileSource, fileName = 'file.bin', fileType = 'application/octet-stream') {
        if(source instanceof BinaryFile) {
            this.fileName = source.fileName;
            this.fileType = source.fileType;
            this.littleEndian = source.littleEndian;
            const copy = new Uint8Array(source.fileSize);
            copy.set(source.u8);
            this.bytes = copy;
            this.view = new DataView(copy.buffer, copy.byteOffset, copy.byteLength);
            return;
        }

        if(typeof source === 'number') {
            if(source < 0 || !Number.isInteger(source)) {
                throw new Error('Invalid BinaryFile size');
            }
            this.fileName = fileName;
            this.fileType = fileType;
            this.bytes = new Uint8Array(source);
            this.view = new DataView(this.bytes.buffer);
            return;
        }

        let buffer: ArrayBuffer;
        let byteOffset = 0;
        let byteLength: number;

        if(ArrayBuffer.isView(source)) {
            buffer = source.buffer as ArrayBuffer;
            byteOffset = source.byteOffset;
            byteLength = source.byteLength;
        } else if(source instanceof ArrayBuffer) {
            buffer = source;
            byteLength = source.byteLength;
        } else {
            throw new Error('Invalid BinaryFile source');
        }

        this.fileName = fileName;
        this.fileType = fileType;
        this.bytes = new Uint8Array(buffer, byteOffset, byteLength);
        this.view = new DataView(buffer, byteOffset, byteLength);
    }

    static async fromBlob(blob: Blob, fileName?: string): Promise<BinaryFile> {
        const buffer = await blob.arrayBuffer();
        return new BinaryFile(buffer, fileName ?? (blob instanceof File ? blob.name : 'file.bin'), blob.type || 'application/octet-stream');
    }

    get fileSize(): number {
        return this.bytes.byteLength;
    }

    get u8(): Uint8Array {
        return this.bytes;
    }

    seek(offset: number): void {
        if(offset < 0 || offset > this.fileSize) {
            throw new Error(`Seek out of bounds: ${offset}`);
        }
        this.offset = offset;
    }

    skip(nBytes: number): void {
        this.seek(this.offset + nBytes);
    }

    isEOF(): boolean {
        return this.offset >= this.fileSize;
    }

    private ensureRead(n: number): void {
        if(this.offset + n > this.fileSize) {
            throw new Error('Read past end of file');
        }
    }

    private ensureWrite(n: number): void {
        if(this.offset + n > this.fileSize) {
            throw new Error('Write past end of file');
        }
    }

    slice(offset: number, len?: number): BinaryFile {
        const length = len ?? (this.fileSize - offset);
        if(offset < 0 || length < 0 || offset + length > this.fileSize) {
            throw new Error('Slice out of bounds');
        }
        const sliced = new BinaryFile(this.bytes.slice(offset, offset + length), this.fileName, this.fileType);
        sliced.littleEndian = this.littleEndian;
        return sliced;
    }

    copyToFile(target: BinaryFile, offsetSource: number, len?: number, offsetTarget?: number): void {
        const length = len ?? (this.fileSize - offsetSource);
        const destOffset = offsetTarget ?? offsetSource;
        if(offsetSource < 0 || length < 0 || offsetSource + length > this.fileSize) {
            throw new Error('copyToFile source out of bounds');
        }
        if(destOffset < 0 || destOffset + length > target.fileSize) {
            throw new Error('copyToFile target out of bounds');
        }
        target.bytes.set(this.bytes.subarray(offsetSource, offsetSource + length), destOffset);
    }

    toBlob(): Blob {
        // Copy into a fresh ArrayBuffer-backed view for Blob compatibility
        const copy = this.bytes.slice();
        return new Blob([copy.buffer], { type: this.fileType });
    }

    readU8(): number {
        this.ensureRead(1);
        const value = this.bytes[this.offset]!;
        this.offset += 1;
        return value;
    }

    readU16(): number {
        this.ensureRead(2);
        const value = this.view.getUint16(this.offset, this.littleEndian);
        this.offset += 2;
        return value;
    }

    readU24(): number {
        this.ensureRead(3);
        const b0 = this.bytes[this.offset]!;
        const b1 = this.bytes[this.offset + 1]!;
        const b2 = this.bytes[this.offset + 2]!;
        this.offset += 3;
        if(this.littleEndian) {
            return b0 + (b1 << 8) + (b2 << 16);
        }
        return (b0 << 16) + (b1 << 8) + b2;
    }

    readU32(): number {
        this.ensureRead(4);
        const value = this.view.getUint32(this.offset, this.littleEndian);
        this.offset += 4;
        return value;
    }

    readBytes(len: number): number[] {
        this.ensureRead(len);
        const out: number[] = new Array(len);
        for(let i = 0; i < len; i++) {
            out[i] = this.bytes[this.offset + i]!;
        }
        this.offset += len;
        return out;
    }

    seekReadBytes(offset: number, len: number): number[] {
        this.seek(offset);
        return this.readBytes(len);
    }

    readString(len: number): string {
        this.ensureRead(len);
        let result = '';
        for(let i = 0; i < len; i++) {
            result += String.fromCharCode(this.bytes[this.offset + i]!);
        }
        this.offset += len;
        return result;
    }

    writeU8(u8: number): void {
        this.ensureWrite(1);
        this.bytes[this.offset] = u8 & 0xff;
        this.offset += 1;
    }

    seekWriteU8(offset: number, u8: number): void {
        this.seek(offset);
        this.writeU8(u8);
    }

    writeU16(u16: number): void {
        this.ensureWrite(2);
        this.view.setUint16(this.offset, u16 >>> 0, this.littleEndian);
        this.offset += 2;
    }

    writeU24(u24: number): void {
        this.ensureWrite(3);
        const value = u24 >>> 0;
        if(this.littleEndian) {
            this.bytes[this.offset] = value & 0xff;
            this.bytes[this.offset + 1] = (value >> 8) & 0xff;
            this.bytes[this.offset + 2] = (value >> 16) & 0xff;
        } else {
            this.bytes[this.offset] = (value >> 16) & 0xff;
            this.bytes[this.offset + 1] = (value >> 8) & 0xff;
            this.bytes[this.offset + 2] = value & 0xff;
        }
        this.offset += 3;
    }

    writeU32(u32: number): void {
        this.ensureWrite(4);
        this.view.setUint32(this.offset, u32 >>> 0, this.littleEndian);
        this.offset += 4;
    }

    writeBytes(data: ArrayLike<number>): void {
        this.ensureWrite(data.length);
        for(let i = 0; i < data.length; i++) {
            this.bytes[this.offset + i] = data[i]! & 0xff;
        }
        this.offset += data.length;
    }

    seekWriteBytes(offset: number, data: ArrayLike<number>): void {
        this.seek(offset);
        this.writeBytes(data);
    }

    writeString(str: string, len?: number): void {
        const length = len ?? str.length;
        this.ensureWrite(length);
        for(let i = 0; i < length; i++) {
            this.bytes[this.offset + i] = i < str.length ? str.charCodeAt(i) & 0xff : 0;
        }
        this.offset += length;
    }
}
