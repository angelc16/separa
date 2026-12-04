/**
 * Genera la locución con ElevenLabs y su alineación por carácter.
 * Uso: npm run voz [-- --voice <id>]   (lee ELEVENLABS_API_KEY de .env)
 * Salida: public/voz/intro.mp3 y src/data/voz-intro.json (subtítulos + tiempos para el lip sync).
 * Video de entrega: npm run voz -- --escenas [E1,E5]  → public/voz/E<n>.mp3 y src/data/voz-escenas.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { NARRACION } from "../src/data/narracion.ts";
import { type CharTiming, toCaptions } from "../src/lib/lipsync.ts";
import { sentenceCaptions } from "../src/lib/subtitulos.ts";

// Voz premade (las de la biblioteca exigen plan pago por API). Cambiar con: npm run voz -- --voice <id>
const voiceArg = process.argv.indexOf("--voice");
const VOICE_ID = voiceArg > -1 ? process.argv[voiceArg + 1] : "JBFqnCBsd6RMkjVDRZzb";
const MODEL_ID = "eleven_multilingual_v2";
const TEXT =
  "¡Hola mundo! Soy Separa. Cuando dos personas comparten un gasto, yo me encargo de que cada quien pague su mitad.";

const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.error("Falta ELEVENLABS_API_KEY en apps/video/.env");
  process.exit(1);
}

if (process.argv.includes("--list")) {
  const r = await fetch("https://api.elevenlabs.io/v1/voices", { headers: { "xi-api-key": key } });
  const body = await r.json();
  if (!r.ok) {
    console.error(r.status, JSON.stringify(body));
    process.exit(1);
  }
  const { voices } = body as {
    voices: { voice_id: string; name: string; category: string; labels: Record<string, string> }[];
  };
  for (const v of voices) console.log(v.voice_id, v.category, v.name, JSON.stringify(v.labels));
  process.exit(0);
}

async function tts(text: string) {
  const r = await fetch(
    `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/with-timestamps?output_format=mp3_44100_128`,
    {
      method: "POST",
      headers: { "xi-api-key": key!, "Content-Type": "application/json" },
      body: JSON.stringify({ text, model_id: MODEL_ID }),
    },
  );
  if (!r.ok) throw new Error(`ElevenLabs respondió ${r.status}: ${await r.text()}`);
  const d = (await r.json()) as {
    audio_base64: string;
    alignment: { characters: string[]; character_start_times_seconds: number[]; character_end_times_seconds: number[] };
  };
  const a = d.alignment;
  const chars: CharTiming[] = a.characters.map((c, i) => ({
    c,
    s: a.character_start_times_seconds[i],
    e: a.character_end_times_seconds[i],
  }));
  return { audio: Buffer.from(d.audio_base64, "base64"), chars };
}

const escenasArg = process.argv.indexOf("--escenas");
if (escenasArg > -1) {
  const only = process.argv[escenasArg + 1]?.startsWith("E") ? process.argv[escenasArg + 1].split(",") : null;
  const outFile = "src/data/voz-escenas.json";
  const prev = existsSync(outFile) ? JSON.parse(readFileSync(outFile, "utf8")) : {};
  mkdirSync("public/voz", { recursive: true });
  for (const [id, n] of Object.entries(NARRACION)) {
    if (only && !only.includes(id)) continue;
    const { audio, chars } = await tts(n.say);
    writeFileSync(`public/voz/${id}.mp3`, audio);
    const durationMs = Math.round(chars[chars.length - 1].e * 1000);
    prev[id] = { voice: VOICE_ID, durationMs, subtitles: sentenceCaptions(n.say, n.show, chars) };
    console.log(`${id}: ${(durationMs / 1000).toFixed(2)} s`);
  }
  writeFileSync(outFile, JSON.stringify(prev, null, 1));
  process.exit(0);
}

const res = await fetch(
  `https://api.elevenlabs.io/v1/text-to-speech/${VOICE_ID}/with-timestamps?output_format=mp3_44100_128`,
  {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({ text: TEXT, model_id: MODEL_ID }),
  },
);
if (!res.ok) {
  console.error(`ElevenLabs respondió ${res.status}: ${await res.text()}`);
  process.exit(1);
}

const data = (await res.json()) as {
  audio_base64: string;
  alignment: {
    characters: string[];
    character_start_times_seconds: number[];
    character_end_times_seconds: number[];
  };
};

const a = data.alignment;
const chars: CharTiming[] = a.characters.map((c, i) => ({
  c,
  s: a.character_start_times_seconds[i],
  e: a.character_end_times_seconds[i],
}));

mkdirSync("public/voz", { recursive: true });
mkdirSync("src/data", { recursive: true });
writeFileSync("public/voz/intro.mp3", Buffer.from(data.audio_base64, "base64"));
writeFileSync(
  "src/data/voz-intro.json",
  JSON.stringify(
    {
      text: TEXT,
      durationMs: Math.round(chars[chars.length - 1].e * 1000),
      captions: toCaptions(chars),
      chars,
    },
    null,
    1,
  ),
);
console.log(`OK: ${chars.length} caracteres, ${chars[chars.length - 1].e.toFixed(2)} s`);
