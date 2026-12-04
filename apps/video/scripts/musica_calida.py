"""Genera public/musica/calida.mp3: piano eléctrico tipo Rhodes + bajo suave, acordes mayores,
tempo tranquilo. Sintetizado con ffmpeg (sin derechos de terceros). Uso: python3 scripts/musica_calida.py"""
import subprocess

CHORDS = [  # (bajo, voces) 4 s por acorde
    (87.31, [174.61, 220.00, 261.63, 329.63]),   # Fmaj7
    (65.41, [130.81, 196.00, 246.94, 329.63]),   # Cmaj7
    (73.42, [146.83, 174.61, 220.00, 261.63]),   # Dm7
    (98.00, [146.83, 196.00, 246.94, 293.66]),   # G
]
SEG = 4.0
STRIKES = [0.0, 2.5]  # golpes de acorde dentro de cada compás

def ep(f, s):
    """Nota de piano eléctrico: fundamental + armónicos suaves, ataque corto y caída lenta."""
    dt = f"(t-{s})"
    tone = f"(sin(2*PI*{f}*{dt})+0.3*sin(2*PI*{2*f}*{dt})+0.08*sin(2*PI*{3*f}*{dt}))"
    return f"between(t,{s},{s+4})*{tone}*exp(-{dt}*1.1)*min(1,{dt}/0.012)"

notes = []
for k, (bass, chord) in enumerate(CHORDS):
    for off in STRIKES:
        s = k * SEG + off
        notes += [ep(f, s) for f in chord]
    s = k * SEG
    notes.append(f"1.6*between(t,{s},{s+4})*sin(2*PI*{bass}*(t-{s}))*exp(-(t-{s})*0.6)*min(1,(t-{s})/0.03)")

tremolo = "(1+0.12*sin(2*PI*4.2*t))"
expr = f"0.07*{tremolo}*({'+'.join(notes)})"

subprocess.run([
    "ffmpeg", "-y", "-loglevel", "error",
    "-f", "lavfi", "-i", f"aevalsrc=exprs='{expr}|{expr}':s=44100:d={len(CHORDS)*SEG}",
    "-af", "lowpass=f=3200,aecho=0.8:0.45:70|105:0.18|0.12,afade=t=in:d=0.8,loudnorm=I=-18:TP=-2",
    "-ar", "44100", "-b:a", "160k", "public/musica/calida.mp3",
], check=True)
print("OK public/musica/calida.mp3")
