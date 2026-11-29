/**
 * SFX / song instrument shuffle.
 * Logic + tables from OWR source/classes/SFX.py (Door/OWR instrument shuffle).
 */

import type { BinaryFile } from '../BinaryFile';
import { SeededRng, snesToPc } from '../util/rng';
import instrumentData from './instrumentData.json';

interface InstrumentDef {
    id: number;
    name: string;
    type: number;
    primary_type: number;
    replacements: InstrumentDef[];
}

interface InstrumentChangeMutable {
    origInstrument: number;
    type: number | number[];
    typeMode: 'flags' | 'list';
    bannedList: number[];
    includeList: number[];
    targetInstrument: number | null;
    addresses?: number[];
    tracks?: Record<string, number[]>;
}

function buildInstrumentMap(
    raw: Record<string, { id: number; name: string; type: number; primary_type: number }>,
): Record<number, InstrumentDef> {
    const map: Record<number, InstrumentDef> = {};
    for(const [key, value] of Object.entries(raw)) {
        map[Number(key)] = {
            id: value.id,
            name: value.name,
            type: value.type,
            primary_type: value.primary_type,
            replacements: [],
        };
    }
    return map;
}

function prepInstruments(
    instruments: Record<number, InstrumentDef>,
    types: Record<number, InstrumentDef[]>,
): void {
    for(const instrument of Object.values(instruments)) {
        for(const [ins, lst] of Object.entries(types)) {
            const flag = Number(ins);
            if((instrument.type & flag) > 0) {
                lst.push(instrument);
            }
        }
    }

    for(const instrument of Object.values(instruments)) {
        for(const [ins, lst] of Object.entries(types)) {
            const flag = Number(ins);
            if((instrument.primary_type & flag) > 0) {
                for(const candidate of lst) {
                    if(!instrument.replacements.includes(candidate)) {
                        instrument.replacements.push(candidate);
                    }
                }
            }
        }
    }
}

function shuffleInstruments(
    changes: InstrumentChangeMutable[],
    instruments: Record<number, InstrumentDef>,
    types: Record<number, InstrumentDef[]>,
    rng: SeededRng,
    matchPatterns: number[] = [0xff],
): void {
    for(const change of changes) {
        let candidates: InstrumentDef[];

        if(Array.isArray(change.type)) {
            candidates = change.type.map(id => instruments[id]!).filter(Boolean);
        } else if(change.type !== 0) {
            candidates = [];
            for(let n = 0; n < matchPatterns.length; n++) {
                const match = matchPatterns[n]!;
                let cand: InstrumentDef[] = [];
                for(const [ins, lst] of Object.entries(types)) {
                    const flag = Number(ins);
                    if((match & flag) > 0 && ((change.type & flag) > 0 || (n === 0 && (change.type & match) === 0))) {
                        for(const item of lst) {
                            if(!cand.includes(item)) {
                                cand.push(item);
                            }
                        }
                    }
                }
                if(n === 0) {
                    if(cand.length === 0) {
                        for(const [ins, lst] of Object.entries(types)) {
                            const flag = Number(ins);
                            if((match & flag) > 0) {
                                for(const item of lst) {
                                    if(!cand.includes(item)) {
                                        cand.push(item);
                                    }
                                }
                            }
                        }
                    }
                    candidates = cand.slice();
                } else if(cand.length > 0) {
                    candidates = cand.filter(i => candidates.includes(i));
                }
            }
        } else {
            candidates = instruments[change.origInstrument]?.replacements.slice() ?? [];
        }

        for(const includeId of change.includeList) {
            const include = instruments[includeId];
            if(include && !candidates.includes(include)) {
                candidates.push(include);
            }
        }
        candidates = candidates.filter(i => !change.bannedList.includes(i.id));
        if(candidates.length === 0) {
            throw new Error(`No instrument candidates for orig=${change.origInstrument}`);
        }
        change.targetInstrument = rng.choice(candidates).id;
    }
}

function cloneSfxChanges(): InstrumentChangeMutable[] {
    return instrumentData.sfxInstrumentChanges.map(change => ({
        origInstrument: change.orig_instrument,
        type: change.type as number | number[],
        typeMode: change.type_mode as 'flags' | 'list',
        bannedList: change.banned_list,
        includeList: change.include_list,
        targetInstrument: null,
        addresses: change.addresses,
    }));
}

function cloneSpcChanges(): InstrumentChangeMutable[] {
    return instrumentData.spcInstrumentChanges.map(change => ({
        origInstrument: change.orig_instrument,
        type: change.type as number | number[],
        typeMode: change.type_mode as 'flags' | 'list',
        bannedList: [...change.banned_list],
        includeList: [...change.include_list],
        targetInstrument: null,
        tracks: { ...(change.tracks as Record<string, number[]>) },
    }));
}

export function randomizeSfxInstruments(rom: BinaryFile, seed?: number): void {
    const rng = new SeededRng(seed ?? (Date.now() >>> 0));
    const instruments = buildInstrumentMap(instrumentData.sfxInstruments);
    const types: Record<number, InstrumentDef[]> = {
        [instrumentData.sfxType.Ambient]: [],
        [instrumentData.sfxType.Melody]: [],
        [instrumentData.sfxType.Beat]: [],
        [instrumentData.sfxType.Short]: [],
        [instrumentData.sfxType.Long]: [],
        [instrumentData.sfxType.Soft]: [],
        [instrumentData.sfxType.Hard]: [],
    };
    const matchPatterns = [
        instrumentData.sfxType.Ambient | instrumentData.sfxType.Melody | instrumentData.sfxType.Beat,
        instrumentData.sfxType.Short | instrumentData.sfxType.Long,
        instrumentData.sfxType.Soft | instrumentData.sfxType.Hard,
    ];
    prepInstruments(instruments, types);
    const changes = cloneSfxChanges();
    shuffleInstruments(changes, instruments, types, rng, matchPatterns);

    for(const change of changes) {
        for(const addr of change.addresses ?? []) {
            rom.seekWriteU8(snesToPc(addr), change.targetInstrument!);
        }
    }
}

export function randomizeSongInstruments(rom: BinaryFile, seed?: number): void {
    const rng = new SeededRng(seed ?? (Date.now() >>> 0));
    const instruments = buildInstrumentMap(instrumentData.spcInstruments);
    const types: Record<number, InstrumentDef[]> = {
        [instrumentData.spcMusicType.Ambient]: [],
        [instrumentData.spcMusicType.Melody]: [],
        [instrumentData.spcMusicType.Rhythm]: [],
        [instrumentData.spcMusicType.Beat]: [],
    };
    prepInstruments(instruments, types);
    const changes = cloneSpcChanges();
    shuffleInstruments(changes, instruments, types, rng);

    for(const change of changes) {
        for(const trackAddresses of Object.values(change.tracks ?? {})) {
            for(const addr of trackAddresses) {
                rom.seekWriteU8(snesToPc(addr), change.targetInstrument!);
            }
        }
    }
}
