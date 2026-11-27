# RomPatcherTS

TypeScript ALTTP ROM patcher and aesthetic adjuster for AVIANART.

Ported from [LttP Adjuster](https://github.com/tcprescott/LttP-Adjuster) (itself based on [RomPatcher.js](https://github.com/marcrobledo/RomPatcher.js)), with a class-oriented API and fixes for several upstream bugs.

## Features

- Apply **IPS**, **BPS**, or zip-wrapped IPS/BPS patches
- ALTTP adjuster: heart beep/color, menu speed, quickswap, music, sprites, palette shuffle
- Palette shuffle via [`@maseya/z3pr`](https://www.npmjs.com/package/@maseya/z3pr)

## Install / build

```bash
npm install
npm run build
npm run demo
```

## Library usage

```ts
import { RomPatcher, AlttpAdjuster, BinaryFile, ZsprSprite } from '@avianart/rom-patcher-ts';

const patcher = new RomPatcher();
const patched = await patcher.apply(romFile, patchFile, {
    adjust: {
        heartBeep: 'half',
        heartColor: 'blue',
        quickswap: true,
        menuSpeed: 'double',
        music: true,
        overworldPalettes: 'none',
        underworldPalettes: 'none',
    },
});

// Or adjust an already-randomized ROM:
const rom = await BinaryFile.fromBlob(romFile);
const sprite = ZsprSprite.fromBytes(await spriteFile.arrayBuffer());
new AlttpAdjuster(rom).apply({ sprite, heartBeep: 'off' });
```

## Credits

- Marc Robledo — RomPatcher.js
- Fabio Kubagawa / tcprescott — LttP Adjuster
- Maseya — z3pr palette randomizer

## License

MIT
