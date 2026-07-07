#!/usr/bin/env python3
"""Generate white-label demo landing assets with Nano Banana / Gemini Image.

Requires GEMINI_API_KEY or GOOGLE_API_KEY in the environment.
Uses the Gemini Interactions API directly via stdlib urllib so the repo does
not need an extra Python package just to generate assets.
"""
from __future__ import annotations

import argparse
import base64
import json
import mimetypes
import os
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MANIFEST = ROOT / "scripts" / "nano_banana_assets.json"
DEFAULT_OUT = ROOT / "widget" / "public" / "demo-assets" / "nano-banana"
DEFAULT_MODEL = "gemini-3.1-flash-image"
API_URL = "https://generativelanguage.googleapis.com/v1beta/interactions"


def die(message: str, code: int = 1) -> None:
    print(f"ERROR: {message}", file=sys.stderr)
    raise SystemExit(code)


def load_manifest(path: Path) -> dict[str, Any]:
    if not path.exists():
        die(f"Manifest not found: {path}")
    with path.open("r", encoding="utf-8") as f:
        data = json.load(f)
    if not isinstance(data.get("assets"), list):
        die("Manifest must contain an 'assets' list")
    return data


def image_input(path: Path) -> dict[str, str]:
    if not path.exists():
        die(f"Reference image not found: {path}")
    mime = mimetypes.guess_type(path.name)[0] or "image/png"
    return {
        "type": "image",
        "mime_type": mime,
        "data": base64.b64encode(path.read_bytes()).decode("ascii"),
    }


def extract_image_data(obj: Any) -> tuple[str, str] | None:
    """Return (base64_data, mime_type) from several possible response shapes."""
    if isinstance(obj, dict):
        for key in ("output_image", "outputImage"):
            img = obj.get(key)
            if isinstance(img, dict):
                data = img.get("data") or img.get("bytesBase64Encoded")
                if data:
                    return data, img.get("mime_type") or img.get("mimeType") or "image/png"
        data = obj.get("data") or obj.get("bytesBase64Encoded")
        if isinstance(data, str) and (obj.get("mime_type") or obj.get("mimeType") or "").startswith("image/"):
            return data, obj.get("mime_type") or obj.get("mimeType") or "image/png"
        for value in obj.values():
            found = extract_image_data(value)
            if found:
                return found
    elif isinstance(obj, list):
        for value in obj:
            found = extract_image_data(value)
            if found:
                return found
    return None


def call_gemini(api_key: str, model: str, prompt: str, refs: list[Path], timeout: int = 180) -> tuple[bytes, str, dict[str, Any]]:
    inputs: list[dict[str, str]] = [{"type": "text", "text": prompt}]
    inputs.extend(image_input(p) for p in refs)
    payload = {"model": model, "input": inputs}
    request = urllib.request.Request(
        API_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    raw = ""
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            raw = response.read().decode("utf-8")
    except urllib.error.HTTPError as e:
        body = e.read().decode("utf-8", errors="replace")
        die(f"Gemini API HTTP {e.code}: {body[:1000]}")
    except urllib.error.URLError as e:
        die(f"Gemini API request failed: {e}")

    data = json.loads(raw)
    found = extract_image_data(data)
    if not found:
        debug_path = DEFAULT_OUT / "last-gemini-response.json"
        debug_path.parent.mkdir(parents=True, exist_ok=True)
        debug_path.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
        die(f"No image found in Gemini response. Saved response to {debug_path}")
    b64, mime = found
    return base64.b64decode(b64), mime, data


def ext_for_mime(mime: str) -> str:
    return {"image/jpeg": ".jpg", "image/jpg": ".jpg", "image/webp": ".webp", "image/png": ".png"}.get(mime, ".png")


def main() -> int:
    parser = argparse.ArgumentParser(description="Generate demo assets with Nano Banana / Gemini Image")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT)
    parser.add_argument("--model", default=os.getenv("NANO_BANANA_MODEL", DEFAULT_MODEL))
    parser.add_argument("--only", help="Generate a single asset by id")
    parser.add_argument("--dry-run", action="store_true", help="Validate manifest and print prompts without calling Gemini")
    args = parser.parse_args()

    api_key = os.getenv("GEMINI_API_KEY") or os.getenv("GOOGLE_API_KEY")
    manifest = load_manifest(args.manifest)
    assets = manifest["assets"]
    if args.only:
        assets = [a for a in assets if a.get("id") == args.only]
        if not assets:
            die(f"No asset with id={args.only}")

    print(f"model={args.model}")
    print(f"out={args.out}")
    for asset in assets:
        asset_id = asset.get("id") or "asset"
        prompt = asset.get("prompt")
        if not prompt:
            die(f"Asset {asset_id} missing prompt")
        ref_values = asset.get("references") or []
        refs = [ROOT / p for p in ref_values]
        print(f"\n[{asset_id}] {asset.get('title', '')}")
        print(prompt)
        if refs:
            print("references:", ", ".join(str(p) for p in refs))

        if args.dry_run:
            continue
        if not api_key:
            die("Set GEMINI_API_KEY or GOOGLE_API_KEY before generating assets")

        assert api_key is not None
        img_bytes, mime, _raw = call_gemini(api_key, args.model, prompt, refs)
        filename = asset.get("filename") or f"{asset_id}{ext_for_mime(mime)}"
        out_path = args.out / filename
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_bytes(img_bytes)
        print(f"saved {out_path} ({len(img_bytes)} bytes, {mime})")
        time.sleep(float(manifest.get("delay_seconds", 1.0)))

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
