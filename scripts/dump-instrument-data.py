"""Dump OWR SFX/song instrument tables to JSON for RomPatcherTS."""
from __future__ import annotations

import json
import sys
from pathlib import Path

OWR_ROOT = Path(r"C:\Users\cody\Projects\OWR")
sys.path.insert(0, str(OWR_ROOT))

# Avoid pulling OWR Utils deps (yaml, etc.) just to dump tables.
import types

utils = types.ModuleType("Utils")
utils.int16_as_bytes = lambda value: [value & 0xFF, (value >> 8) & 0xFF]
utils.snes_to_pc = lambda value: ((value & 0x7F0000) >> 1) | (value & 0x7FFF)
sys.modules["Utils"] = utils

from source.classes.SFX import (  # noqa: E402
    SFXType,
    SPCMusicType,
    sfx_instrument_changes,
    sfx_instruments,
    spc_instrument_changes,
    spc_instruments,
)


def dump_sfx_instruments():
    out = {}
    for iid, inst in sfx_instruments.items():
        out[str(iid)] = {
            "id": inst.id,
            "name": inst.name,
            "type": int(inst.type),
            "primary_type": int(inst.primary_type),
        }
    return out


def dump_spc_instruments():
    out = {}
    for iid, inst in spc_instruments.items():
        out[str(iid)] = {
            "id": inst.id,
            "name": inst.name,
            "type": int(inst.type),
            "primary_type": int(inst.primary_type),
        }
    return out


def dump_sfx_changes():
    changes = []
    for change in sfx_instrument_changes:
        entry = {
            "sfx_set": change.sfx_set,
            "sfx_id": change.sfx_id,
            "orig_instrument": change.orig_instrument,
            "addresses": list(change.addresses),
            "banned_list": list(change.banned_list),
            "include_list": list(change.include_list),
        }
        if isinstance(change.type, list):
            entry["type"] = list(change.type)
            entry["type_mode"] = "list"
        else:
            entry["type"] = int(change.type)
            entry["type_mode"] = "flags"
        changes.append(entry)
    return changes


def dump_spc_changes():
    changes = []
    for change in spc_instrument_changes:
        tracks = {str(k): list(v) for k, v in change.tracks.items()}
        entry = {
            "song_id": change.song_id,
            "segment_id": change.segment_id,
            "tracks": tracks,
            "orig_instrument": change.orig_instrument,
            "banned_list": list(change.banned_list),
            "include_list": list(change.include_list),
        }
        if isinstance(change.type, list):
            entry["type"] = list(change.type)
            entry["type_mode"] = "list"
        else:
            entry["type"] = int(change.type)
            entry["type_mode"] = "flags"
        changes.append(entry)
    return changes


payload = {
    "sfxType": {name: int(member) for name, member in SFXType.__members__.items()},
    "spcMusicType": {name: int(member) for name, member in SPCMusicType.__members__.items()},
    "sfxInstruments": dump_sfx_instruments(),
    "spcInstruments": dump_spc_instruments(),
    "sfxInstrumentChanges": dump_sfx_changes(),
    "spcInstrumentChanges": dump_spc_changes(),
}

out_path = Path(__file__).resolve().parents[1] / "src" / "alttp" / "instrumentData.json"
out_path.write_text(json.dumps(payload, separators=(",", ":")), encoding="utf-8")
print(f"wrote {out_path} ({out_path.stat().st_size} bytes)")
print(f"sfx changes={len(payload['sfxInstrumentChanges'])} spc changes={len(payload['spcInstrumentChanges'])}")
