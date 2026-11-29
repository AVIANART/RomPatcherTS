/** Tiny seeded PRNG (mulberry32). */

export class SeededRng {
    private state: number;

    constructor(seed: number = Date.now() >>> 0) {
        this.state = seed >>> 0;
    }

    next(): number {
        let t = (this.state += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }

    nextInt(minInclusive: number, maxInclusive: number): number {
        if(maxInclusive < minInclusive) {
            throw new Error('Invalid RNG range');
        }
        return minInclusive + Math.floor(this.next() * (maxInclusive - minInclusive + 1));
    }

    choice<T>(items: T[]): T {
        if(items.length === 0) {
            throw new Error('Cannot choose from empty list');
        }
        return items[this.nextInt(0, items.length - 1)]!;
    }

    shuffle<T>(items: T[]): T[] {
        const out = items.slice();
        for(let i = out.length - 1; i > 0; i--) {
            const j = this.nextInt(0, i);
            [out[i], out[j]] = [out[j]!, out[i]!];
        }
        return out;
    }
}

export function snesToPc(value: number): number {
    return ((value & 0x7f0000) >> 1) | (value & 0x7fff);
}

export function int16AsBytes(value: number): [number, number] {
    return [value & 0xff, (value >> 8) & 0xff];
}
