#!/usr/bin/env python3
"""The site's moving pictures, from listing.json film (site-kit listing profile; lifted from the first listing build
tools/sizzle.py and tools/webfilm.py).

  film.hero:  the opening film, a list of shots, 2.0 s each, straight cuts, 24 fps, no sound.
              {"clip": "film/clips/00.mp4", "fx": 0.55}  the first 2 s of a clip (1920x1080 or larger)
              {"photo": "p01", "fx": 0.5}                 a slow 7.5 percent push-in on the real still
              Writes site/film/hero-1080.mp4, hero-phone.mp4 (864x1080), hero-poster.jpg, hero-poster-phone.jpg
              (frame 0 of each, so nothing jumps when the film starts), and film/<slug>-film.mp4 + -vertical.mp4.
  film.loops: {chapter: [source, focal x]}: one loop per chapter, played forward then back so the camera
              drifts out and home with no jump. Source is a clip path or a photo number (a push-in on the still).
              Writes site/film/ch-<name>.mp4, ch-<name>-phone.mp4, ch-<name>.jpg.

A still never becomes AI video here: clips come from the photographer, the 3D tour or an approved film pass.
  python3 tools/film.py [hero|loops|all]"""
import pathlib
import subprocess
import sys

sys.path.insert(0, str(pathlib.Path(__file__).parent))
from listing import DATA, FILM, ROOT  # noqa: E402

R = ROOT
F, S = R / 'film', R / 'site/film'
TMP = F / '_cut'
SLUG = DATA['listing']['slug']
SHOT, ZOOM = 2.0, 0.075
X264 = ['-an', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']
LOOP264 = ['-an', '-c:v', 'libx264', '-preset', 'slow', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-movflags', '+faststart']


def run(*a):
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *map(str, a)], check=True)


def still(photo):
    sys.path.insert(0, str(R / 'deliverables'))
    from photo_source import path
    return path(photo)


def push(src, dst, seconds, fps=24):
    n = round(seconds * fps)
    run('-i', src, '-an', '-vf',
        f"scale=4800:2700:force_original_aspect_ratio=increase,crop=4800:2700,zoompan=z='1+{ZOOM}*on/{n}'"
        f":x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d={n}:s=1920x1080:fps={fps},format=yuv420p",
        '-frames:v', n, '-c:v', 'libx264', '-preset', 'fast', '-crf', 15, dst)


def crop(w, h, x):  # a w-by-h window out of a 1920x1080 frame (scaled to height h first), centered on x
    sw = round(1920 * h / 1080)
    return f'scale={sw}:{h}:flags=lanczos,crop={w}:{h}:{max(0, min(sw - w, round(x * sw - w / 2)))}:0'


def stitch(parts, dst, enc):
    ins = sum((['-i', p] for p in parts), [])
    run(*ins, '-filter_complex', ''.join(f'[{i}:v]' for i in range(len(parts))) + f'concat=n={len(parts)}:v=1:a=0[v]',
        '-map', '[v]', *enc, dst)


def hero():
    shots = FILM.get('hero') or []
    if not shots:
        print('film: no film.hero shots in listing.json; the opening film is not cut (site/film/hero-* must come from elsewhere)')
        return
    TMP.mkdir(parents=True, exist_ok=True)
    S.mkdir(parents=True, exist_ok=True)
    wide, phone, vert = [], [], []
    for k, s in enumerate(shots):
        w = TMP / f'{k:02d}.mp4'
        if s.get('clip'):
            run('-i', R / s['clip'], '-t', SHOT, '-an', '-vf', 'scale=1920:1080:flags=lanczos,fps=24,format=yuv420p',
                '-c:v', 'libx264', '-preset', 'fast', '-crf', 15, w)
        else:
            push(still(s['photo']), w, SHOT)
        wide.append(w)
        fx = s.get('fx', 0.5)
        p = TMP / f'{k:02d}-phone.mp4'
        run('-i', w, '-vf', crop(864, 1080, fx), '-c:v', 'libx264', '-crf', 15, '-an', p)
        phone.append(p)
        v = TMP / f'{k:02d}-vert.mp4'
        run('-i', w, '-vf', crop(1080, 1920, fx), '-c:v', 'libx264', '-crf', 15, '-an', v)
        vert.append(v)
    stitch(wide, F / f'{SLUG}-film.mp4', [*X264, '-preset', 'slow', '-crf', 16])
    stitch(vert, F / f'{SLUG}-film-vertical.mp4', [*X264, '-preset', 'slow', '-crf', 18])
    stitch(wide, S / 'hero-1080.mp4', [*X264, '-preset', 'slow', '-crf', 24, '-maxrate', '1500k', '-bufsize', '3000k'])
    stitch(phone, S / 'hero-phone.mp4', [*X264, '-preset', 'slow', '-crf', 25, '-maxrate', '800k', '-bufsize', '1600k'])
    run('-i', S / 'hero-1080.mp4', '-frames:v', 1, '-q:v', 3, S / 'hero-poster.jpg')
    run('-i', S / 'hero-phone.mp4', '-frames:v', 1, '-q:v', 3, S / 'hero-poster-phone.jpg')
    print('film: hero cut,', len(wide), 'shots,', len(wide) * SHOT, 's')


def phone_crop(x):  # 4:5 window out of a 1920x1080 frame, centered on x
    return f'crop=864:1080:{max(0, min(1920 - 864, int(x * 1920 - 432)))}:0'


def loops():
    S.mkdir(parents=True, exist_ok=True)
    TMP.mkdir(parents=True, exist_ok=True)
    for name, (src, x) in (FILM.get('loops') or {}).items():
        if not str(src).endswith('.mp4'):         # a photo number: a slow push-in on the still
            clip = TMP / f'loop-{name}.mp4'
            push(still(src), clip, 3.9)
            src = clip
        else:
            src = R / src
        # forward then reversed; trim the hold frames at both turns
        lp = ('[0:v]fps=24,scale=1920:1080:flags=lanczos,trim=start=0.15:end=3.9,setpts=PTS-STARTPTS,split[a][b];'
              '[b]reverse,trim=start_frame=1,setpts=PTS-STARTPTS[r];[a][r]concat=n=2:v=1[l]')
        run('-i', src, '-filter_complex', lp, '-map', '[l]', *LOOP264, '-b:v', '2600k', '-maxrate', '3400k', '-bufsize', '6800k',
            S / f'ch-{name}.mp4')
        run('-i', S / f'ch-{name}.mp4', '-vf', phone_crop(x), *LOOP264, '-b:v', '1200k', '-maxrate', '1600k', '-bufsize', '3200k',
            S / f'ch-{name}-phone.mp4')
        run('-i', S / f'ch-{name}.mp4', '-frames:v', 1, '-q:v', 3, S / f'ch-{name}.jpg')
        print('film: loop', name, 'ok', flush=True)


if __name__ == '__main__':
    w = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if w in ('hero', 'all'):
        hero()
    if w in ('loops', 'all'):
        loops()
