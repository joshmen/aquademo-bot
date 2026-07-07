# Nano Banana / Gemini image assets for the demo

This repo can generate higher-quality white-label landing assets with **Nano Banana** through the Gemini API.

## Requirement

Set one of these environment variables before running:

```bash
export GEMINI_API_KEY='...'
# or
export GOOGLE_API_KEY='...'
```

Get a key from:

```text
https://aistudio.google.com/apikey
```

Do not commit the key.

## Generate all demo assets

```bash
python3 scripts/generate_nano_banana_assets.py
```

Default model:

```text
gemini-3.1-flash-image
```

This writes files to:

```text
widget/public/demo-assets/nano-banana/
```

## Generate one asset

```bash
python3 scripts/generate_nano_banana_assets.py --only premium-hero
```

## Dry run prompts without calling Gemini

```bash
python3 scripts/generate_nano_banana_assets.py --dry-run
```

## Change model

```bash
NANO_BANANA_MODEL=gemini-3-pro-image python3 scripts/generate_nano_banana_assets.py
```

Useful model options from Google docs:

- `gemini-3.1-flash-lite-image` — cheaper/faster.
- `gemini-3.1-flash-image` — balanced Nano Banana 2 default.
- `gemini-3-pro-image` — premium/pro.
- `gemini-2.5-flash-image` — legacy Nano Banana.

## Prompt manifest

Prompts live in:

```text
scripts/nano_banana_assets.json
```

Current assets:

- `premium-hero.png`
- `advisor-chat-mockup.png`
- `backoffice-live.png`
- `installation-service.png`
- `comparison-scene.png`

## Landing integration

The landing can use these assets when generated:

```text
/demo-assets/nano-banana/premium-hero.png
/demo-assets/nano-banana/advisor-chat-mockup.png
/demo-assets/nano-banana/backoffice-live.png
/demo-assets/nano-banana/installation-service.png
/demo-assets/nano-banana/comparison-scene.png
```

If the files do not exist yet, keep using the current fallback assets under:

```text
widget/public/demo-assets/
```
