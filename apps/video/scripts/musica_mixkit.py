"""Descarga pistas de Mixkit (Stock Music Free License: sin atribución) y las deja recortadas
a 20 s y normalizadas a -18 LUFS en public/musica/<slug>.mp3. Las de FULL se guardan además completas
(sin recortar) en public/musica/<slug>-completa.mp3 para el video. Uso: python3 scripts/musica_mixkit.py"""
import pathlib, subprocess, tempfile, urllib.request

TRACKS = {  # id de Mixkit -> slug
    1072: "feeling-happy",
    5: "smile",
    12: "walking-in-the-park",
}
FULL = {1072}  # fondo de SeparaVideo (src/lib/musica.ts → TRACK)

out = pathlib.Path("public/musica")
out.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as tmp:
    for mid, slug in TRACKS.items():
        raw = pathlib.Path(tmp) / f"{mid}.mp3"
        req = urllib.request.Request(f"https://assets.mixkit.co/music/{mid}/{mid}.mp3", headers={"User-Agent": "Mozilla/5.0"})
        raw.write_bytes(urllib.request.urlopen(req, timeout=60).read())
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-t", "20",
            "-af", "loudnorm=I=-18:TP=-2", "-ar", "44100", "-b:a", "192k", str(out / f"{slug}.mp3"),
        ], check=True)
        print(f"OK {out / slug}.mp3")
        if mid in FULL:
            (out / f"{slug}-completa.mp3").write_bytes(raw.read_bytes())
            print(f"OK {out / slug}-completa.mp3")
