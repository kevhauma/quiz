#!/usr/bin/env python3
"""Queue the 24 showbiz quiz avatars through a running ComfyUI instance.

Start ComfyUI first (default API at http://127.0.0.1:8188), then:
    python scripts/generate_avatars.py --checkpoint sd_xl_base_1.0.safetensors

Images land in ComfyUI's own `output/avatars/` folder, named `<slug>_00001_.png`
to match the files in public/avatars/. No third-party packages required.
"""

import argparse
import json
import time
import uuid
import urllib.request
import urllib.error

STYLE = (
    "Circular avatar icon, head-and-shoulders portrait, centered. "
    "Vintage show-business theater-marquee aesthetic. The subject sits inside a round golden "
    "frame ringed with evenly spaced glowing marquee lightbulbs (alternating warm-white and amber). "
    "Behind the subject, a deep theatrical backdrop lit by a soft golden spotlight glow from the top: {backdrop}. "
    "Rounded, dimensional, softly-shaded forms with a gentle top-left highlight and warm rim light, glossy and "
    "polished, not flat vector art. Rich jewel-tone palette of burgundy, crimson, gold, cream and navy. "
    "Playful, charming, friendly, bold readable silhouette at small sizes. Square 1:1."
)

NEGATIVE = "flat shading, harsh outlines, text, watermark, signature, extra limbs, cluttered background, blurry, lowres"

BACKDROPS = [
    "deep red velvet with a central spotlight glow",
    "parted red stage curtains with a gold valance",
    "dark navy playbill backdrop with faint gold sparkle",
]

# (slug, subject) — slug matches public/avatars filenames.
AVATARS = [
    ("01-woman", "a smiling young woman with dark hair in a bun"),
    ("02-bearded", "a friendly bearded man"),
    ("03-afro", "a person with a rounded afro hairstyle and a warm smile"),
    ("04-glasses", "a person wearing large round glasses"),
    ("05-robot", "a boxy retro robot with glowing blue eyes and an antenna"),
    ("06-bot-round", "a cute round-headed little robot"),
    ("07-cat", "a ginger cat face with pointed ears and whiskers"),
    ("08-dog", "a happy dog face with floppy ears"),
    ("09-fox", "a clever orange fox face with pointed ears"),
    ("10-panda", "a black-and-white panda face"),
    ("11-frog", "a cheerful green frog face"),
    ("12-owl", "a wide-eyed owl"),
    ("13-bear", "a round brown bear face"),
    ("14-rabbit", "a white rabbit with tall ears"),
    ("15-penguin", "a penguin"),
    ("16-lion", "a lion with a full golden mane"),
    ("17-sunflower", "a bright sunflower"),
    ("18-tulip", "a single tulip bloom"),
    ("19-daisy", "a white daisy flower"),
    ("20-cactus", "a small potted cactus with a tiny flower"),
    ("21-alien", "a friendly green alien with big dark almond eyes"),
    ("22-ghost", "a cute white ghost"),
    ("23-astronaut", "an astronaut in a helmet with a visor reflection"),
    ("24-unicorn", "a pastel-maned unicorn with a golden horn"),
]


def build_graph(args, positive, negative, seed, filename_prefix):
    # Canonical ComfyUI txt2img graph in API format.
    return {
        "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": args.checkpoint}},
        "5": {"class_type": "EmptyLatentImage", "inputs": {"width": args.size, "height": args.size, "batch_size": 1}},
        "6": {"class_type": "CLIPTextEncode", "inputs": {"text": positive, "clip": ["4", 1]}},
        "7": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": ["4", 1]}},
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": args.steps,
                "cfg": args.cfg,
                "sampler_name": args.sampler,
                "scheduler": args.scheduler,
                "denoise": 1.0,
                "model": ["4", 0],
                "positive": ["6", 0],
                "negative": ["7", 0],
                "latent_image": ["5", 0],
            },
        },
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": ["4", 2]}},
        "9": {"class_type": "SaveImage", "inputs": {"images": ["8", 0], "filename_prefix": filename_prefix}},
    }


def post(server, path, payload):
    data = json.dumps(payload).encode()
    req = urllib.request.Request(f"{server}{path}", data=data, headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req) as resp:
        return json.load(resp)


def get(server, path):
    with urllib.request.urlopen(f"{server}{path}") as resp:
        return json.load(resp)


def main():
    parser = argparse.ArgumentParser(description="Generate the 24 quiz avatars via ComfyUI.")
    parser.add_argument("--server", default="http://127.0.0.1:8188")
    parser.add_argument("--checkpoint", default="sd_xl_base_1.0.safetensors")
    parser.add_argument("--size", type=int, default=1024)
    parser.add_argument("--steps", type=int, default=30)
    parser.add_argument("--cfg", type=float, default=6.5)
    parser.add_argument("--sampler", default="dpmpp_2m")
    parser.add_argument("--scheduler", default="karras")
    parser.add_argument("--seed", type=int, default=1, help="base seed; each avatar uses seed + its index")
    args = parser.parse_args()

    client_id = str(uuid.uuid4())
    queued = []
    for index, (slug, subject) in enumerate(AVATARS):
        backdrop = BACKDROPS[index % len(BACKDROPS)]
        positive = f"{STYLE.format(backdrop=backdrop)} Subject: {subject}."
        graph = build_graph(args, positive, NEGATIVE, args.seed + index, f"avatars/{slug}")
        try:
            result = post(args.server, "/prompt", {"prompt": graph, "client_id": client_id})
        except urllib.error.URLError as error:
            raise SystemExit(f"Could not reach ComfyUI at {args.server}: {error}")
        queued.append((slug, result["prompt_id"]))
        print(f"queued {slug}")

    print(f"\nWaiting for {len(queued)} jobs to finish...")
    pending = dict(queued)
    while pending:
        time.sleep(2)
        for slug, prompt_id in list(pending.items()):
            history = get(args.server, f"/history/{prompt_id}")
            if prompt_id in history:
                del pending[slug]
                print(f"done {slug} ({len(queued) - len(pending)}/{len(queued)})")

    print("\nAll avatars rendered to ComfyUI's output/avatars/ folder.")


if __name__ == "__main__":
    main()
