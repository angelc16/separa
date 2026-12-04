"""Genera efectos breves sintetizados con ffmpeg (sin licencias de terceros).
Uso: python3 scripts/sfx.py -> public/sfx/whoosh.mp3, public/sfx/pop.mp3"""
import subprocess

SFX = {
    # ruido filtrado con envolvente que sube y baja: "whoosh" de 0.45 s
    "whoosh": ("0.6*(random(0)*2-1)*pow(sin(PI*t/0.45),3)", 0.45, "highpass=f=300,lowpass=f=2200"),
    # tono que cae de 900 a ~200 Hz con caída exponencial: "pop" de 0.12 s
    "pop": ("0.8*sin(2*PI*(900*t-3500*t*t))*exp(-t*38)", 0.12, "afade=t=out:st=0.1:d=0.02"),
}

for name, (expr, dur, af) in SFX.items():
    subprocess.run([
        "ffmpeg", "-y", "-loglevel", "error",
        "-f", "lavfi", "-i", f"aevalsrc=exprs='{expr}':s=44100:d={dur}",
        "-af", af, "-ac", "2", "-b:a", "160k", f"public/sfx/{name}.mp3",
    ], check=True)
    print(f"OK public/sfx/{name}.mp3")
