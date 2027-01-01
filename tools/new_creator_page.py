#!/usr/bin/env python3
"""Make a private creator reel page at getfreako.com/<slug>/.

    python3 tools/new_creator_page.py --handle suryaontherun --name Surya --video ~/surya-story.mp4

Writes docs/<slug>/index.html, reel.mp4 (720x1280 H.264, web-ready) and poster.jpg.
The page is noindex, not in the sitemap and not linked from the site, so only
people with the link see it. Needs ffmpeg. Delete the folder to take a page down.
"""
import argparse, html, pathlib, re, shutil, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DOCS = ROOT / 'docs'
TEMPLATE = ROOT / 'tools' / 'creator-page' / 'template.html'

ap = argparse.ArgumentParser()
ap.add_argument('--handle', required=True, help='Instagram handle, without @')
ap.add_argument('--name', required=True, help='First name shown on the page')
ap.add_argument('--video', required=True, help='Approved reel (any size; it gets compressed)')
ap.add_argument('--slug', help='URL folder, default = handle')
ap.add_argument('--headline', help="Default: 'Hi <name>, we made this for you.'")
ap.add_argument('--subline', default='A short painted story about the thing you love.')
ap.add_argument('--poster-at', default='3', help='Second of the video used as the cover')
ap.add_argument('--force', action='store_true', help='Replace an existing creator page')
a = ap.parse_args()

handle = a.handle.lstrip('@')
slug = (a.slug or handle).lower()
if not re.fullmatch(r'[a-z0-9._-]{2,40}', slug) or slug.startswith('.'):
    sys.exit('slug must be 2-40 of a-z 0-9 . _ -')
out = DOCS / slug
if out.exists() and not (out / 'reel.mp4').exists():
    sys.exit(f'docs/{slug}/ is a site page, pick another --slug')
if out.exists() and not a.force:
    sys.exit(f'docs/{slug}/ exists, add --force to replace it')
out.mkdir(parents=True, exist_ok=True)

ff = shutil.which('ffmpeg') or sys.exit('ffmpeg not found')
subprocess.run([ff, '-y', '-loglevel', 'error', '-i', a.video,
    '-vf', 'scale=720:1280:force_original_aspect_ratio=decrease:flags=lanczos,pad=720:1280:(ow-iw)/2:(oh-ih)/2',
    '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.0', '-pix_fmt', 'yuv420p', '-preset', 'slow',
    '-crf', '21', '-maxrate', '3500k', '-bufsize', '7000k', '-c:a', 'aac', '-b:a', '128k', '-ac', '2',
    '-movflags', '+faststart', str(out / 'reel.mp4')], check=True)
subprocess.run([ff, '-y', '-loglevel', 'error', '-ss', a.poster_at, '-i', str(out / 'reel.mp4'),
    '-frames:v', '1', '-q:v', '3', str(out / 'poster.jpg')], check=True)

e = html.escape
page = TEMPLATE.read_text()
for k, v in {'NAME': e(a.name), 'HANDLE': e(handle), 'SLUG': e(slug),
             'HEADLINE': e(a.headline or f'Hi {a.name}, we made this for you.'),
             'SUBLINE': e(a.subline)}.items():
    page = page.replace('{{' + k + '}}', v)
(out / 'index.html').write_text(page)
mb = (out / 'reel.mp4').stat().st_size / 1e6
print(f'docs/{slug}/ ready ({mb:.1f} MB video). Link: https://getfreako.com/{slug}/')
