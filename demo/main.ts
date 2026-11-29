import {
    BinaryFile,
    RomPatcher,
    ZsprSprite,
    isJapanese10Rom,
    type AdjusterOptions,
    type HeartBeepRate,
    type HeartColor,
    type MenuSpeed,
    type PaletteShuffleMode,
} from '@avianart/rom-patcher-ts';

const statusEl = document.getElementById('status')!;
const romInput = document.getElementById('rom') as HTMLInputElement;
const patchInput = document.getElementById('patch') as HTMLInputElement;
const spriteInput = document.getElementById('sprite') as HTMLInputElement;

function setStatus(message: string, kind: '' | 'ok' | 'error' = ''): void {
    statusEl.textContent = message;
    statusEl.className = kind;
}

function selectValue<T extends string>(id: string): T {
    return (document.getElementById(id) as HTMLSelectElement).value as T;
}

function downloadBinary(file: BinaryFile): void {
    const url = URL.createObjectURL(file.toBlob());
    const a = document.createElement('a');
    a.href = url;
    a.download = file.fileName.endsWith('.sfc') ? file.fileName : `${file.fileName}.sfc`;
    a.click();
    URL.revokeObjectURL(url);
}

document.getElementById('run')!.addEventListener('click', async() => {
    try {
        setStatus('Working…');
        const romFile = romInput.files?.[0];
        if(!romFile) {
            throw new Error('Choose a ROM file');
        }

        const rom = await BinaryFile.fromBlob(romFile);
        const patchFile = patchInput.files?.[0];
        const spriteFile = spriteInput.files?.[0];
        const doAdjust = (document.getElementById('doAdjust') as HTMLInputElement).checked;

        let adjust: AdjusterOptions | undefined;
        if(doAdjust) {
            adjust = {
                heartBeep: selectValue<HeartBeepRate>('beep'),
                heartColor: selectValue<HeartColor>('color'),
                menuSpeed: selectValue<MenuSpeed>('speed'),
                overworldPalettes: selectValue<PaletteShuffleMode>('owp'),
                underworldPalettes: selectValue<PaletteShuffleMode>('uwp'),
                quickswap: (document.getElementById('quickswap') as HTMLInputElement).checked,
                music: (document.getElementById('music') as HTMLInputElement).checked,
                msu1Resume: (document.getElementById('msu1Resume') as HTMLInputElement).checked,
                reduceFlashing: (document.getElementById('reduceFlashing') as HTMLInputElement).checked,
                shuffleSfxInstruments: (document.getElementById('shuffleSfxInstruments') as HTMLInputElement).checked,
                shuffleSongInstruments: (document.getElementById('shuffleSongInstruments') as HTMLInputElement).checked,
                shuffleSfx: (document.getElementById('shuffleSfx') as HTMLInputElement).checked,
            };
            if(spriteFile) {
                adjust.sprite = ZsprSprite.fromBytes(await spriteFile.arrayBuffer());
            }
        }

        const patcher = new RomPatcher();
        let result: BinaryFile;

        if(patchFile) {
            if(isJapanese10Rom(rom)) {
                setStatus('JP 1.0 CRC OK — applying patch…');
            } else {
                setStatus('Warning: ROM CRC is not JP 1.0 — applying patch anyway…');
            }
            result = await patcher.apply(rom, patchFile, {
                adjust,
                outputFileName: rom.fileName.replace(/\.[^.]+$/, '') + '.sfc',
            });
        } else if(adjust) {
            result = patcher.adjust(rom, adjust);
            result.fileName = rom.fileName.replace(/\.[^.]+$/, '') + ' (adjusted).sfc';
        } else {
            throw new Error('Provide a patch and/or enable adjuster settings');
        }

        downloadBinary(result);
        setStatus(`Done — downloaded ${result.fileName} (${result.fileSize} bytes)`, 'ok');
    } catch(err) {
        const message = err instanceof Error ? err.message : String(err);
        setStatus(message, 'error');
    }
});
