import fs from 'node:fs';
import path from 'node:path';

const srcPath = process.argv[2];
const outPath = process.argv[3];
const src = fs.readFileSync(srcPath, 'utf8');

function extractConstArray(name) {
    const re = new RegExp(`const ${name} = \\[([\\s\\S]*?)\\];`);
    const m = src.match(re);
    if(!m) {
        throw new Error(`missing ${name}`);
    }
    const nums = m[1].split(/[,\s]+/).filter(Boolean).map(Number);
    if(nums.some(n => Number.isNaN(n))) {
        throw new Error(`bad nums ${name}`);
    }
    return nums;
}

const ow = extractConstArray('vanillaOwPaletteData');
const uw = extractConstArray('vanillaUwPaletteData');
const ow2m = src.match(/const vanillaOwPaletteData2 = \{([\s\S]*?)\};/);
if(!ow2m) {
    throw new Error('missing ow2');
}

const addresses = [...ow2m[1].matchAll(/0x[0-9a-fA-F]+/g)].slice(0, 7).map(x => parseInt(x[0], 16));
const dataBlocks = [...ow2m[1].matchAll(/\[([0-9a-fxA-F,\s]+)\]/g)]
    .slice(1)
    .map(m => m[1].split(/[,\s]+/).filter(Boolean).map(s => parseInt(s, 16)));

fs.mkdirSync(path.dirname(outPath), { recursive: true });
const content =
`/** Vanilla ALTTP palette blobs from LttP Adjuster (MIT). */
export const vanillaOwPaletteData: number[] = ${JSON.stringify(ow)};

export const vanillaUwPaletteData: number[] = ${JSON.stringify(uw)};

export const vanillaOwPaletteData2 = {
    addresses: ${JSON.stringify(addresses)} as number[],
    data: ${JSON.stringify(dataBlocks)} as number[][],
} as const;
`;

fs.writeFileSync(outPath, content);
console.log('wrote', outPath, 'ow', ow.length, 'uw', uw.length);
