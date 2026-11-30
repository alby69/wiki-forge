#!/usr/bin/env python3
"""Manage domain packs."""

import argparse
import json
import shutil
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
PACKS_DIR = REPO_ROOT / "packs"


def list_packs():
    out = []
    if PACKS_DIR.exists():
        for d in sorted(PACKS_DIR.iterdir()):
            if d.is_dir():
                out.append(d.name)
    return out


def install_pack(name: str, target: Path):
    src = PACKS_DIR / name
    if not src.exists():
        raise FileNotFoundError(f"Pack not found: {name}")
    target.mkdir(parents=True, exist_ok=True)
    # copy wiki contents
    wiki_src = src / "wiki"
    if wiki_src.exists():
        for f in wiki_src.rglob("*"):
            if f.is_file():
                rel = f.relative_to(wiki_src)
                dest = target / rel
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(f, dest)
    return True


def remove_pack(target: Path):
    if target.exists():
        shutil.rmtree(target)
    return True


def main():
    parser = argparse.ArgumentParser(description="Pack manager")
    sub = parser.add_subparsers(dest="cmd", required=True)
    sub.add_parser("list")
    ins = sub.add_parser("install")
    ins.add_argument("name")
    ins.add_argument("--target", default="wiki")
    rem = sub.add_parser("remove")
    rem.add_argument("--target", default="wiki")
    args = parser.parse_args()

    if args.cmd == "list":
        print(json.dumps({"packs": list_packs()}))
    elif args.cmd == "install":
        target = Path(args.target)
        if not target.is_absolute():
            target = REPO_ROOT / target
        install_pack(args.name, target)
        print(json.dumps({"installed": args.name, "target": str(target)}))
    elif args.cmd == "remove":
        target = Path(args.target)
        if not target.is_absolute():
            target = REPO_ROOT / target
        remove_pack(target)
        print(json.dumps({"removed": str(target)}))


if __name__ == "__main__":
    main()
