#!/usr/bin/env python3
"""Queue the 24 showbiz quiz avatars through a running ComfyUI instance.

Start ComfyUI first (default API at http://127.0.0.1:8188), then:
    python scripts/generate_avatars.py                  # Qwen Image 2.1
    python scripts/generate_avatars.py --model sdxl     # SDXL, see --checkpoint

Qwen Image 2.1 needs the files ComfyUI's "Qwen Image 2.1" template downloads (see QWEN_FILES).

Each avatar is a transparent PNG: the gradient backdrop is cut to a circle, and only the subject's
ears, hat or horns may rise out of it. The cutout needs ComfyUI's background removal model,
birefnet.safetensors, in models/background_removal/.

Images land in ComfyUI's own `output/avatars/` folder, named `<slug>_00001_.png`
to match the files in public/avatars/. No third-party packages required.
"""

import argparse
import json
import math
import struct
import time
import uuid
import zlib
import urllib.request
import urllib.error

QWEN_FILES = {
    "diffusion_models": "qwen_image_2.1_int8_convrot.safetensors",
    "text_encoders": "qwen3vl_8b_int8_convrot.safetensors",
    "vae": "qwen_image_2.1_vae_bf16.safetensors",
}

STYLE = (
    # subject first: SDXL weighs the start of a long prompt most
    # costumes live in each subject, so the flowers and the costume-free ones stay plain
    "Painted portrait of {subject}, in the spirit of an evening at a 1960s theater. Slightly surreal, elegant and "
    "charming. Centered close-up, the head or bloom in the middle of the image and the body or stem reaching the "
    "bottom edge, with empty space above it. Smooth {gradient} gradient backdrop with a soft spotlight glow behind "
    "it, nothing else in the background. No frame, no border. Rich painterly shading, warm rim light, not flat "
    "vector art. Bold readable silhouette at small sizes. Square 1:1."
)

NEGATIVE = (
    "frame, border, ring, pattern, scenery, multiple subjects, cropped head, cut off hat, flat shading, "
    "harsh outlines, text, watermark, signature, extra limbs, cluttered background, blurry, lowres"
)

GRADIENTS = [
    "deep teal to warm gold",
    "burgundy to dusty rose",
    "navy to soft lilac",
    "mustard to burnt orange",
    "emerald to pale mint",
    "plum to peach",
]

# (slug, subject) — slug matches public/avatars filenames. Hats are optional; ears and horns count as headroom too.
# List order sets each avatar's seed and backdrop, so it stays put; the slug's number sets the order in the app.
AVATARS = [
    ("01-woman", "an elegant woman with dark hair in a neat bun, in an emerald evening gown and pearls, wearing a small feathered pillbox hat"),
    ("02-bearded", "a bearded man in a burgundy velvet suit and red tie, wearing a wide-brimmed burgundy top hat with a gold band"),
    ("03-afro", "a smiling person with a short, neat afro, in a mustard tuxedo with a black bow tie"),
    ("04-glasses", "a person with large round glasses, in a tweed jacket and a polka-dot cravat, wearing a navy beret"),
    ("21-robot", "a boxy retro tin robot with glowing blue eyes, in a black tuxedo and bow tie"),
    ("05-bald", "a cheerful bald man with a shiny smooth head and a neat moustache, in a red bellhop jacket with gold buttons, no hat"),
    ("06-cat", "a ginger tabby cat with tall pointed ears, in a navy suit and red cravat, wearing a small black top hat between its ears"),
    ("07-dog", "a happy beagle with floppy ears, in a tweed suit and bow tie, wearing a bowler hat"),
    ("08-fox", "a sly orange fox with tall pointed ears, in a green velvet smoking jacket and silk ascot"),
    ("09-panda", "a panda in a white dinner jacket and black bow tie, wearing a straw boater hat"),
    ("10-frog", "a green frog with a monocle, in a purple waistcoat, wearing a tiny tilted gold crown"),
    ("11-owl", "a wide-eyed owl with feathered ear tufts and round spectacles, in a black opera cape with a gold brooch"),
    ("12-bear", "a brown bear with small round ears, in a burgundy double-breasted suit, wearing a fedora"),
    ("13-rabbit", "a white rabbit with tall upright ears, in a sequined magician's tailcoat and red bow tie"),
    ("14-penguin", "a penguin in a navy tailcoat and cream bow tie, wearing a burgundy top hat"),
    ("15-lion", "a lion with a short, compact golden mane, in a ringmaster's red coat with gold braid"),
    ("17-sunflower", "a single real sunflower bloom on its green stem with two leaves, a plant with no face and no clothes"),
    ("18-tulip", "a single real red tulip bloom on its green stem with two leaves, a plant with no face and no clothes"),
    ("19-daisy", "a single real white daisy with a yellow centre on its green stem, a plant with no face and no clothes"),
    ("20-cactus", "a single round cactus in a terracotta pot, with a black bow tie, wearing a tiny bowler hat"),
    ("23-alien", "a friendly green alien with big dark almond eyes and bare green shoulders, no clothes, no hat"),
    ("24-ghost", "a cute white ghost, a plain floating sheet with two dark eyes, no clothes, no hat"),
    ("22-anime", "an anime girl with long bright pink hair and big expressive eyes, drawn in anime style, in a sparkling silver stage dress, no hat"),
    ("16-unicorn", "a unicorn with a short pastel mane and a spiralled golden horn, in a lilac evening jacket with a jewelled collar"),
]


def cutout_png(size):
    """RGB PNG: red is the circle cutout, green where the subject may break out of it (above its centre)."""
    cx, cy, r = size / 2, size * 0.58, size * 0.38  # circle sits low, leaving room above it for hats; .mirror > .av in tv.css relies on these
    rows = bytearray()
    for y in range(size):
        rows.append(0)  # PNG filter byte: none
        # the zone widens with height up to the image top, from 0 at the centre line so no step shows
        reach = r + 0.6 * max(cy - y, 0)
        for x in range(size):
            d = math.hypot(x + 0.5 - cx, y + 0.5 - cy)
            inside = min(max(r - d + 0.5, 0), 1)  # 1px anti-aliased edge
            near = min(max(reach - d + 0.5, 0), 1)
            rows += bytes((round(inside * 255), round(near * 255), 0))

    def chunk(tag, data):
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))

    header = struct.pack(">IIBBBBB", size, size, 8, 2, 0, 0, 0)  # 8-bit RGB
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(bytes(rows))) + chunk(b"IEND", b"")


def upload_image(server, name, data):
    boundary = uuid.uuid4().hex
    body = (
        f'--{boundary}\r\nContent-Disposition: form-data; name="image"; filename="{name}"\r\n'
        "Content-Type: image/png\r\n\r\n"
    ).encode() + data + (
        f'\r\n--{boundary}\r\nContent-Disposition: form-data; name="overwrite"\r\n\r\ntrue\r\n--{boundary}--\r\n'
    ).encode()
    headers = {"Content-Type": f"multipart/form-data; boundary={boundary}"}
    with urllib.request.urlopen(urllib.request.Request(f"{server}/upload/image", data=body, headers=headers)) as resp:
        return json.load(resp)["name"]


def build_graph(args, positive, negative, seed, filename_prefix, cutout):
    # ComfyUI txt2img graph in API format, plus the transparent circle cutout.
    if args.model == "qwen":
        # wired like ComfyUI's "Qwen Image 2.1" text-to-image template, without its optional prompt rewriter
        nodes = {
            "4": {"class_type": "UNETLoader", "inputs": {"unet_name": QWEN_FILES["diffusion_models"], "weight_dtype": "default"}},
            "18": {"class_type": "QwenImage21Cache", "inputs": {"model": ["4", 0], "device": "auto", "dtype": "default"}},
            "19": {"class_type": "CLIPLoader", "inputs": {"clip_name": QWEN_FILES["text_encoders"], "type": "qwen_image", "device": "default"}},
            "20": {"class_type": "VAELoader", "inputs": {"vae_name": QWEN_FILES["vae"]}},
            "6": {"class_type": "TextEncodeQwenImage21", "inputs": {"clip": ["19", 0], "prompt": positive, "negative_prompt": negative, "resolution": 1024}},
        }
        model, pos, neg, vae = ["18", 0], ["6", 0], ["6", 1], ["20", 0]
    else:
        nodes = {
            "4": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": args.checkpoint}},
            "6": {"class_type": "CLIPTextEncode", "inputs": {"text": positive, "clip": ["4", 1]}},
            "7": {"class_type": "CLIPTextEncode", "inputs": {"text": negative, "clip": ["4", 1]}},
        }
        model, pos, neg, vae = ["4", 0], ["6", 0], ["7", 0], ["4", 2]
    return nodes | {
        "5": {"class_type": "EmptyLatentImage", "inputs": {"width": args.size, "height": args.size, "batch_size": 1}},
        "3": {
            "class_type": "KSampler",
            "inputs": {
                "seed": seed,
                "steps": args.steps,
                "cfg": args.cfg,
                "sampler_name": args.sampler,
                "scheduler": args.scheduler,
                "denoise": 1.0,
                "model": model,
                "positive": pos,
                "negative": neg,
                "latent_image": ["5", 0],
            },
        },
        "8": {"class_type": "VAEDecode", "inputs": {"samples": ["3", 0], "vae": vae}},
        "10": {"class_type": "LoadBackgroundRemovalModel", "inputs": {"bg_removal_name": args.bg_model}},
        "11": {"class_type": "RemoveBackground", "inputs": {"bg_removal_model": ["10", 0], "image": ["8", 0]}},
        "12": {"class_type": "LoadImageMask", "inputs": {"image": cutout, "channel": "red"}},
        "13": {"class_type": "LoadImageMask", "inputs": {"image": cutout, "channel": "green"}},
        # visible = circle + the subject where it rises just above the circle
        "14": {"class_type": "MaskComposite", "inputs": {"destination": ["13", 0], "source": ["11", 0], "x": 0, "y": 0, "operation": "multiply"}},
        "15": {"class_type": "MaskComposite", "inputs": {"destination": ["12", 0], "source": ["14", 0], "x": 0, "y": 0, "operation": "add"}},
        # JoinImageWithAlpha takes a ComfyUI mask (1 = hidden), so invert "visible"
        "16": {"class_type": "InvertMask", "inputs": {"mask": ["15", 0]}},
        "17": {"class_type": "JoinImageWithAlpha", "inputs": {"image": ["8", 0], "alpha": ["16", 0]}},
        # render big for detail, ship small: phones load all 24 on the join screen
        "21": {"class_type": "ImageScale", "inputs": {"image": ["17", 0], "upscale_method": "area", "width": args.out_size, "height": args.out_size, "crop": "disabled"}},
        "9": {"class_type": "SaveImage", "inputs": {"images": ["21", 0], "filename_prefix": filename_prefix}},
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
    parser.add_argument("--model", choices=["qwen", "sdxl"], default="qwen")
    parser.add_argument("--checkpoint", default="sd_xl_base_1.0.safetensors", help="SDXL checkpoint")
    parser.add_argument("--size", type=int, default=1024, help="render size")
    parser.add_argument("--out-size", type=int, default=256, help="saved PNG size")
    parser.add_argument("--steps", type=int, help="default: 25 for qwen, 30 for sdxl")
    parser.add_argument("--cfg", type=float, help="default: 1 for qwen, 6.5 for sdxl")
    parser.add_argument("--sampler", help="default: euler for qwen, dpmpp_2m for sdxl")
    parser.add_argument("--scheduler", help="default: simple for qwen, karras for sdxl")
    parser.add_argument("--seed", type=int, default=1, help="base seed; each avatar uses seed + its index")
    parser.add_argument("--only", nargs="+", choices=[slug for slug, _ in AVATARS], help="render just these slugs")
    parser.add_argument("--bg-model", default="birefnet.safetensors", help="file in ComfyUI's models/background_removal")
    args = parser.parse_args()
    defaults = {"qwen": (25, 1.0, "euler", "simple"), "sdxl": (30, 6.5, "dpmpp_2m", "karras")}[args.model]
    for name, default in zip(("steps", "cfg", "sampler", "scheduler"), defaults):
        if getattr(args, name) is None:
            setattr(args, name, default)

    try:
        cutout = upload_image(args.server, f"avatar_cutout_{args.size}.png", cutout_png(args.size))
    except urllib.error.URLError as error:
        raise SystemExit(f"Could not reach ComfyUI at {args.server}: {error}")
    client_id = str(uuid.uuid4())
    queued = []
    for index, (slug, subject) in enumerate(AVATARS):
        if args.only and slug not in args.only:
            continue  # skip but keep the index, so seed and backdrop match a full run
        positive = STYLE.format(subject=subject, gradient=GRADIENTS[index % len(GRADIENTS)])
        # the model adds horns to anything unless told not to; only subjects that name a horn keep one
        negative = NEGATIVE if "horn" in subject else f"horns, {NEGATIVE}"
        if args.model == "qwen" and args.cfg == 1:
            positive += f" Avoid: {negative}."  # at cfg 1 the sampler ignores the negative prompt
        graph = build_graph(args, positive, negative, args.seed + index, f"avatars/{slug}", cutout)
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
                status = history[prompt_id].get("status", {}).get("status_str", "done")
                print(f"{status} {slug} ({len(queued) - len(pending)}/{len(queued)})")

    print("\nAll avatars rendered to ComfyUI's output/avatars/ folder.")


if __name__ == "__main__":
    main()
