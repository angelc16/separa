"""Genera public/musica/pad.mp3: pad + arpegio suave sintetizados con ffmpeg (sin derechos de terceros).
Registro medio-agudo para que se oiga en parlantes de laptop. Uso: python3 scripts/musica.py"""
import subprocess

CHORDS = [  # 4 s por acorde (una octava arriba de la versión anterior)
    [349.23, 440.00, 523.25, 659.25],  # Fmaj7
    [261.63, 392.00, 523.25, 659.25],  # C
    [220.00, 329.63, 392.00, 523.25],  # Am7
    [196.00, 293.66, 392.00, 493.88],  # G
]
SEG, XF, STEP = 4.0, 0.5, 0.5

def pad_voice(f):
    return f"(sin(2*PI*{f}*t)+sin(2*PI*{f*1.003:.3f}*t))"

pad = []
arp = []
for k, chord in enumerate(CHORDS):
    a, b = k * SEG - XF, (k + 1) * SEG + XF
    w = f"clip((t-({a}))/{2*XF},0,1)*clip(({b}-t)/{2*XF},0,1)"
    pad.append(f"{w}*({'+'.join(pad_voice(f) for f in chord)})")
    # arpegio: una nota cada 0.5 s, recorriendo el acorde una octava arriba, tipo campanita
    order = [0, 1, 2, 3, 2, 1, 2, 3]
    for j, idx in enumerate(order):
        s = k * SEG + j * STEP
        f = chord[idx] * 2
        arp.append(f"between(t,{s},{s+1.2})*sin(2*PI*{f}*(t-{s}))*exp(-(t-{s})*4.5)")

expr = f"0.05*({'+'.join(pad)})+0.18*({'+'.join(arp)})"

subprocess.run([
    "ffmpeg", "-y", "-loglevel", "error",
    "-f", "lavfi", "-i", f"aevalsrc=exprs='{expr}|{expr}':s=44100:d={len(CHORDS)*SEG}",
    "-af", "lowpass=f=5000,aecho=0.8:0.6:140|210:0.3|0.2,afade=t=in:d=1.0,loudnorm=I=-18:TP=-2",
    "-ar", "44100", "-b:a", "160k", "public/musica/pad.mp3",
], check=True)
print("OK public/musica/pad.mp3")
