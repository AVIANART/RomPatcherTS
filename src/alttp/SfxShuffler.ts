/**
 * Legacy SFX ID shuffle (Door Randomizer / OWR style).
 * Ported from avianart-web sfx.js / OWR source/classes/SFX.py.
 */

import type { BinaryFile } from '../BinaryFile';
import { int16AsBytes, SeededRng, snesToPc } from '../util/rng';

interface SfxEntry {
    name: string;
    sfxSet: number;
    origId: number;
    addr: number;
    chain: number[];
    accomp: boolean;
    targetSet?: number;
    targetId?: number;
    targetChain?: number[];
}

const SFX_TABLE: Record<number, number> = {
    2: 0x1A8BD0,
    3: 0x1A8CCC,
};

const SFX_ACCOMPANIMENT_TABLE: Record<number, number> = {
    2: 0x1A8C4E,
    3: 0x1A8D4A,
};

function createSfx(
    name: string,
    sfxSet: number,
    origId: number,
    addr: number,
    chain: number[],
    accomp = false,
): SfxEntry {
    return { name, sfxSet, origId, addr, chain, accomp };
}

function initSfxData(): SfxEntry[] {
    return [
        createSfx('Slash1', 0x02, 0x01, 0x2614, []),
        createSfx('Slash2', 0x02, 0x02, 0x2625, []),
        createSfx('Slash3', 0x02, 0x03, 0x2634, []),
        createSfx('Slash4', 0x02, 0x04, 0x2643, []),
        createSfx('Wall clink', 0x02, 0x05, 0x25DD, []),
        createSfx('Bombable door clink', 0x02, 0x06, 0x25D7, []),
        createSfx('Fwoosh shooting', 0x02, 0x07, 0x25B7, []),
        createSfx('Arrow hitting wall', 0x02, 0x08, 0x25E3, []),
        createSfx('Boomerang whooshing', 0x02, 0x09, 0x25AD, []),
        createSfx('Hookshot', 0x02, 0x0A, 0x25C7, []),
        createSfx('Placing bomb', 0x02, 0x0B, 0x2478, []),
        createSfx('Bomb exploding/Quake/Bombos/Exploding wall', 0x02, 0x0C, 0x269C, []),
        createSfx('Powder', 0x02, 0x0D, 0x2414, [0x3f]),
        createSfx('Fire rod shot', 0x02, 0x0E, 0x2404, []),
        createSfx('Ice rod shot', 0x02, 0x0F, 0x24C3, []),
        createSfx('Hammer use', 0x02, 0x10, 0x23FA, []),
        createSfx('Hammering peg', 0x02, 0x11, 0x23F0, []),
        createSfx('Digging', 0x02, 0x12, 0x23CD, []),
        createSfx('Flute use', 0x02, 0x13, 0x23A0, [0x3e]),
        createSfx('Cape on', 0x02, 0x14, 0x2380, []),
        createSfx('Cape off/Wallmaster grab', 0x02, 0x15, 0x2390, []),
        createSfx('Staircase', 0x02, 0x16, 0x232C, []),
        createSfx('Staircase', 0x02, 0x17, 0x2344, []),
        createSfx('Staircase', 0x02, 0x18, 0x2356, []),
        createSfx('Staircase', 0x02, 0x19, 0x236E, []),
        createSfx('Tall grass/Hammer hitting bush', 0x02, 0x1A, 0x2316, []),
        createSfx('Mire shallow water', 0x02, 0x1B, 0x2307, []),
        createSfx('Shallow water', 0x02, 0x1C, 0x2301, []),
        createSfx('Lifting object', 0x02, 0x1D, 0x22BB, []),
        createSfx('Cutting grass', 0x02, 0x1E, 0x2577, []),
        createSfx('Item breaking', 0x02, 0x1F, 0x22E9, []),
        createSfx('Item falling in pit', 0x02, 0x20, 0x22DA, []),
        createSfx('Bomb hitting ground/General bang', 0x02, 0x21, 0x22CF, []),
        createSfx('Pushing object/Armos bounce', 0x02, 0x22, 0x2107, []),
        createSfx('Boots dust', 0x02, 0x23, 0x22B1, []),
        createSfx('Splashing', 0x02, 0x24, 0x22A5, [0x3d]),
        createSfx('Mire shallow water again?', 0x02, 0x25, 0x2296, []),
        createSfx('Link taking damage', 0x02, 0x26, 0x2844, []),
        createSfx('Fainting', 0x02, 0x27, 0x2252, []),
        createSfx('Item splash', 0x02, 0x28, 0x2287, []),
        createSfx('Rupee refill', 0x02, 0x29, 0x243F, [0x3b]),
        createSfx('Fire rod shot hitting wall/Bombos spell', 0x02, 0x2A, 0x2033, []),
        createSfx('Heart beep/Text box', 0x02, 0x2B, 0x1FF2, []),
        createSfx('Sword up', 0x02, 0x2C, 0x1FD9, [0x3a]),
        createSfx('Magic drain', 0x02, 0x2D, 0x20A6, []),
        createSfx('GT opening', 0x02, 0x2E, 0x1FCA, [0x39]),
        createSfx('GT opening/Water drain', 0x02, 0x2F, 0x1F47, [0x38]),
        createSfx('Cucco', 0x02, 0x30, 0x1EF1, []),
        createSfx('Fairy', 0x02, 0x31, 0x20CE, []),
        createSfx('Bug net', 0x02, 0x32, 0x1D47, []),
        createSfx('Teleport2', 0x02, 0x33, 0x1CDC, [], true),
        createSfx('Teleport1', 0x02, 0x34, 0x1F6F, [0x33]),
        createSfx('Quake/Vitreous/Zora king/Armos/Pyramid/Lanmo', 0x02, 0x35, 0x1C67, [0x36]),
        createSfx('Mire entrance (extends above)', 0x02, 0x36, 0x1C64, [], true),
        createSfx('Spin charged', 0x02, 0x37, 0x1A43, []),
        createSfx('Water sound', 0x02, 0x38, 0x1F6F, [], true),
        createSfx('GT opening thunder', 0x02, 0x39, 0x1F9C, [], true),
        createSfx('Sword up', 0x02, 0x3A, 0x1FE7, [], true),
        createSfx('Quiet rupees', 0x02, 0x3B, 0x2462, [], true),
        createSfx('Error beep', 0x02, 0x3C, 0x1A37, []),
        createSfx('Big splash', 0x02, 0x3D, 0x22AB, [], true),
        createSfx('Flute again', 0x02, 0x3E, 0x23B5, [], true),
        createSfx('Powder paired', 0x02, 0x3F, 0x2435, [], true),

        createSfx('Sword beam', 0x03, 0x01, 0x1A18, []),
        createSfx('TR opening', 0x03, 0x02, 0x254E, []),
        createSfx('Pyramid hole', 0x03, 0x03, 0x224A, []),
        createSfx('Angry soldier', 0x03, 0x04, 0x220E, []),
        createSfx('Lynel shot/Javelin toss', 0x03, 0x05, 0x25B7, []),
        createSfx('BNC swing/Phantom ganon/Helma tail/Arrghus swoosh', 0x03, 0x06, 0x21F5, []),
        createSfx('Cannon fire', 0x03, 0x07, 0x223D, []),
        createSfx('Damage to enemy; $0BEX.4=1', 0x03, 0x08, 0x21E6, []),
        createSfx('Enemy death', 0x03, 0x09, 0x21C1, []),
        createSfx('Collecting rupee', 0x03, 0x0A, 0x21A9, []),
        createSfx('Collecting heart', 0x03, 0x0B, 0x2198, []),
        createSfx('Non-blank text character', 0x03, 0x0C, 0x218E, []),
        createSfx('HUD heart (used explicitly by sanc heart?)', 0x03, 0x0D, 0x21B5, []),
        createSfx('Opening chest', 0x03, 0x0E, 0x2182, []),
        createSfx('Do do do doooooo', 0x03, 0x0F, 0x24B9, [0x3C, 0x3D, 0x3E, 0x3F]),
        createSfx('Opening/Closing map (paired)', 0x03, 0x10, 0x216D, [0x3b]),
        createSfx('Opening item menu/Bomb shop guy breathing', 0x03, 0x11, 0x214F, []),
        createSfx('Closing item menu/Bomb shop guy breathing', 0x03, 0x12, 0x215E, []),
        createSfx('Throwing object (sprites use it as well)/Stalfos jump', 0x03, 0x13, 0x213B, []),
        createSfx('Key door/Trinecks/Dash key landing/Stalfos Knight collapse', 0x03, 0x14, 0x246C, []),
        createSfx('Door closing/OW door opening/Chest opening (w/ $29 in $012E)', 0x03, 0x15, 0x212F, []),
        createSfx('Armos Knight thud', 0x03, 0x16, 0x2123, []),
        createSfx('Rat squeak', 0x03, 0x17, 0x25A6, []),
        createSfx('Dragging/Mantle moving', 0x03, 0x18, 0x20DD, []),
        createSfx('Fireball/Laser shot; Somehow used by Trinexx???', 0x03, 0x19, 0x250A, []),
        createSfx('Chest reveal jingle ', 0x03, 0x1A, 0x1E8A, [0x38]),
        createSfx('Puzzle jingle', 0x03, 0x1B, 0x20B6, [0x3a]),
        createSfx('Damage to enemy', 0x03, 0x1C, 0x1A62, []),
        createSfx('Potion refill/Magic drain', 0x03, 0x1D, 0x20A6, []),
        createSfx('Flapping (Duck/Cucco swarm/Ganon bats/Keese/Raven/Vulture)', 0x03, 0x1E, 0x2091, []),
        createSfx('Link falling', 0x03, 0x1F, 0x204B, []),
        createSfx('Menu/Text cursor moved', 0x03, 0x20, 0x276C, []),
        createSfx('Damage to boss', 0x03, 0x21, 0x27E2, []),
        createSfx('Boss dying/Deleting file', 0x03, 0x22, 0x26CF, []),
        createSfx('Spin attack/Medallion swoosh', 0x03, 0x23, 0x2001, [0x39]),
        createSfx('OW map perspective change', 0x03, 0x24, 0x2043, []),
        createSfx('Pressure switch', 0x03, 0x25, 0x1E9D, []),
        createSfx('Lightning/Game over/Laser/Ganon bat/Trinexx lunge', 0x03, 0x26, 0x1E7B, []),
        createSfx('Agahnim charge', 0x03, 0x27, 0x1E40, []),
        createSfx('Agahnim/Ganon teleport', 0x03, 0x28, 0x26F7, []),
        createSfx('Agahnim shot', 0x03, 0x29, 0x1E21, []),
        createSfx('Somaria/Byrna/Ether spell/Helma fire ball', 0x03, 0x2A, 0x1E12, []),
        createSfx('Electrocution', 0x03, 0x2B, 0x1DF3, []),
        createSfx('Bees', 0x03, 0x2C, 0x1DC0, []),
        createSfx('Milestone, also via text', 0x03, 0x2D, 0x1DA9, [0x37]),
        createSfx('Collecting heart container', 0x03, 0x2E, 0x1D5D, [0x35, 0x34]),
        createSfx('Collecting absorbable key', 0x03, 0x2F, 0x1D80, [0x33]),
        createSfx('Byrna spark/Item plop/Magic bat zap/Blob emerge', 0x03, 0x30, 0x1B53, []),
        createSfx('Sprite falling/Moldorm shuffle', 0x03, 0x31, 0x1ACA, []),
        createSfx('Bumper boing/Somaria punt/Blob transmutation/Sprite boings', 0x03, 0x32, 0x1A78, []),
        createSfx('Jingle (paired $2F→$33)', 0x03, 0x33, 0x1D93, [], true),
        createSfx('Depressing jingle (paired $2E→$35→$34)', 0x03, 0x34, 0x1D66, [], true),
        createSfx('Ugly jingle (paired $2E→$35→$34)', 0x03, 0x35, 0x1D73, [], true),
        createSfx('Wizzrobe shot/Helma fireball split/Mothula beam/Blue balls', 0x03, 0x36, 0x1AA7, []),
        createSfx('Dinky jingle (paired $2D→$37)', 0x03, 0x37, 0x1DB4, [], true),
        createSfx('Apathetic jingle (paired $1A→$38)', 0x03, 0x38, 0x1E93, [], true),
        createSfx('Quiet swish (paired $23→$39)', 0x03, 0x39, 0x2017, [], true),
        createSfx('Defective jingle (paired $1B→$3A)', 0x03, 0x3A, 0x20C0, [], true),
        createSfx('Petulant jingle (paired $10→$3B)', 0x03, 0x3B, 0x2176, [], true),
        createSfx('Triumphant jingle (paired $0F→$3C→$3D→$3E→$3F)', 0x03, 0x3C, 0x248A, [], true),
        createSfx('Less triumphant jingle ($0F→$3C→$3D→$3E→$3F)', 0x03, 0x3D, 0x2494, [], true),
        createSfx('"You tried, I guess" jingle (paired $0F→$3C→$3D→$3E→$3F)', 0x03, 0x3E, 0x249E, [], true),
        createSfx('"You didn\'t really try" jingle (paired $0F→$3C→$3D→$3E→$3F)', 0x03, 0x3F, 0x2480, [], true),
    ];
}

function shuffleSfxData(rng: SeededRng): Record<number, Record<number, SfxEntry>> {
    const sfxPool = initSfxData();
    const sfxMap: Record<number, Record<number, SfxEntry>> = { 2: {}, 3: {} };
    const accompanimentMap: Record<number, Set<number>> = { 2: new Set(), 3: new Set() };
    let candidates: Array<[number, number]> = [];

    for(const sfx of sfxPool) {
        sfxMap[sfx.sfxSet]![sfx.origId] = sfx;
        if(!sfx.accomp) {
            candidates.push([sfx.sfxSet, sfx.origId]);
        } else {
            accompanimentMap[sfx.sfxSet]!.add(sfx.origId);
        }
    }

    candidates = rng.shuffle(candidates);

    let chainedSfx = sfxPool.filter(x => x.chain.length > 0);
    chainedSfx = rng.shuffle(chainedSfx);
    chainedSfx.sort((a, b) => b.chain.length - a.chain.length);

    const remaining = new Set(sfxPool);

    for(const chained of chainedSfx) {
        const chosenIndex = candidates.findIndex(
            ([set]) => accompanimentMap[set]!.size - chained.chain.length >= 0,
        );
        if(chosenIndex < 0) {
            throw new Error('Something went wrong with sfx chains');
        }
        const chosenSlot = candidates[chosenIndex]!;
        const [chosenSet] = chosenSlot;
        chained.targetSet = chosenSlot[0];
        chained.targetId = chosenSlot[1];
        chained.targetChain = [];
        for(const downstream of chained.chain) {
            const nextSlot = accompanimentMap[chosenSet]!.values().next().value as number;
            accompanimentMap[chosenSet]!.delete(nextSlot);
            const dsAcc = sfxMap[chained.sfxSet]![downstream]!;
            dsAcc.targetSet = chosenSet;
            dsAcc.targetId = nextSlot;
            chained.targetChain.push(nextSlot);
        }
        candidates.splice(chosenIndex, 1);
        remaining.delete(chained);
    }

    const unchained = [...remaining].filter(x => !x.accomp);
    for(const sfx of unchained) {
        const chosenSlot = candidates.pop();
        if(!chosenSlot) {
            throw new Error('Ran out of SFX slots');
        }
        sfx.targetSet = chosenSlot[0];
        sfx.targetId = chosenSlot[1];
    }

    return sfxMap;
}

export function randomizeSfx(rom: BinaryFile, seed?: number): void {
    const rng = new SeededRng(seed ?? (Date.now() >>> 0));
    const sfxMap = shuffleSfxData(rng);

    for(const shuffledSfx of Object.values(sfxMap)) {
        for(const sfx of Object.values(shuffledSfx)) {
            if(sfx.targetSet === undefined || sfx.targetId === undefined) {
                continue;
            }
            const baseAddress = snesToPc(SFX_TABLE[sfx.targetSet]!);
            const [lo, hi] = int16AsBytes(sfx.addr);
            rom.seekWriteU8(baseAddress + sfx.targetId * 2 - 2, lo);
            rom.seekWriteU8(baseAddress + sfx.targetId * 2 - 1, hi);

            const acBase = snesToPc(SFX_ACCOMPANIMENT_TABLE[sfx.targetSet]!);
            let last = sfx.targetId;
            if(sfx.targetChain) {
                for(const chained of sfx.targetChain) {
                    rom.seekWriteU8(acBase + last - 1, chained);
                    last = chained;
                }
            }
            rom.seekWriteU8(acBase + last - 1, 0);
        }
    }
}
