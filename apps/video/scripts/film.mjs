/**
 * Graba E5–E9 en la app publicada (testnet), con dos personas: Ana (publica) y Luis (acepta por el link).
 * Uso: node scripts/film.mjs [--url https://separa-five.vercel.app]
 * Requisitos: bots (feeder + keeper) prendidos; web con NEXT_PUBLIC_DEMO_MODE=true.
 * Salida: public/grabacion/{ana,luis,explorer}.webm, public/grabacion/og-oferta.png y src/data/grabacion.json
 * (marcas de tiempo por escena, id de la oferta y la vista previa del link para la escena de WhatsApp).
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { chromium } from "playwright";

const urlArg = process.argv.indexOf("--url");
const BASE = urlArg > -1 ? process.argv[urlArg + 1] : "https://separa-five.vercel.app";
const OUT = "public/grabacion";
const RAW = `${OUT}/raw`;
const VIEWPORT = { width: 1280, height: 720 };

rmSync(RAW, { recursive: true, force: true });
mkdirSync(RAW, { recursive: true });

/** Cursor visible en el video (headless no lo dibuja): sigue al mouse y late al hacer clic. */
const CURSOR = `
addEventListener("DOMContentLoaded", () => {
  const c = document.createElement("div");
  c.style.cssText = "position:fixed;z-index:2147483647;left:0;top:0;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(21,23,26,.35);border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4);pointer-events:none;transition:transform .12s;transform:translate(-100px,-100px)";
  document.body.appendChild(c);
  let x = -100, y = -100, s = 1;
  const draw = () => (c.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")");
  addEventListener("mousemove", (e) => { x = e.clientX; y = e.clientY; draw(); }, true);
  addEventListener("mousedown", () => { s = 0.7; draw(); }, true);
  addEventListener("mouseup", () => { s = 1; draw(); }, true);
});`;

const browser = await chromium.launch();

async function person(name) {
  const ctx = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1.5,
    locale: "es-PE",
    timezoneId: "America/Lima",
    permissions: ["clipboard-read", "clipboard-write"],
    recordVideo: { dir: `${RAW}/${name}`, size: { width: 1920, height: 1080 } },
  });
  await ctx.addInitScript(CURSOR);
  const page = await ctx.newPage();
  const t0 = Date.now();
  // Huella simulada: un autenticador virtual que siempre confirma.
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("WebAuthn.enable");
  await cdp.send("WebAuthn.addVirtualAuthenticator", {
    options: {
      protocol: "ctap2",
      transport: "internal",
      hasResidentKey: true,
      hasUserVerification: true,
      isUserVerified: true,
      automaticPresenceSimulation: true,
    },
  });
  const marks = {};
  const mark = (label) => {
    marks[label] = Math.round((Date.now() - t0) / 100) / 10;
    console.log(`[${name}] ${label} @ ${marks[label]} s`);
  };
  return { name, ctx, page, marks, mark };
}

const pause = (p, ms) => p.page.waitForTimeout(ms);

async function scrollTo(p, locator) {
  await locator.evaluate((el) => el.scrollIntoView({ behavior: "smooth", block: "center" }));
  await pause(p, 900);
}

async function click(p, locator) {
  await scrollTo(p, locator);
  const box = await locator.boundingBox();
  if (!box) throw new Error(`[${p.name}] no veo el elemento para hacer clic`);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await p.page.mouse.move(x, y, { steps: 25 });
  await pause(p, 200);
  await p.page.mouse.click(x, y);
}

async function type(p, locator, text) {
  await click(p, locator);
  await locator.press("ControlOrMeta+A");
  await locator.pressSequentially(text, { delay: 140 });
}

const button = (p, name, opts = {}) => p.page.getByRole("button", { name, ...opts });

try {
  // ---------- E5 · Ana entra con su huella ----------
  const ana = await person("ana");
  await ana.page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
  await pause(ana, 1500);
  ana.mark("E5");
  await click(ana, button(ana, /^Me pagan en dólares/));
  await pause(ana, 600);
  await click(ana, button(ana, "Entrar", { exact: true }));
  await click(ana, button(ana, "Crear cuenta con huella", { exact: true }));
  const faucet = button(ana, "Pedir 5,000 USDC");
  await faucet.waitFor({ timeout: 90_000 });
  ana.mark("E5-cuenta");
  await click(ana, faucet);
  await ana.page.getByText("Recibiste 5,000 USDC de prueba").waitFor({ timeout: 90_000 });
  ana.mark("E5-usdc");
  await pause(ana, 1500);

  // ---------- E6 · Ana publica su oferta ----------
  ana.mark("E6");
  await scrollTo(ana, ana.page.getByRole("heading", { name: "O publica tu precio" }));
  await type(ana, ana.page.locator("#offer-rate"), "3.70");
  await type(ana, ana.page.locator("#offer-periods"), "5");
  await click(ana, button(ana, /^Normal/));
  await pause(ana, 1200);
  await scrollTo(ana, ana.page.getByText("Si el dólar llega a…"));
  await pause(ana, 3000);
  await click(ana, button(ana, /^Publicar y depositar 1,250 USDC/));
  await ana.page.getByText("Oferta publicada").waitFor({ timeout: 90_000 });
  ana.mark("E6-publicada");
  await pause(ana, 1500);

  // ---------- E7 · Ana comparte, Luis acepta por el link ----------
  ana.mark("E7");
  const share = button(ana, "Compartir").first();
  await click(ana, share);
  await pause(ana, 800);
  const message = await ana.page.evaluate(() => navigator.clipboard.readText());
  const offerUrl = message.match(/https?:\/\/\S+\/oferta\/(\d+)/);
  if (!offerUrl) throw new Error(`No encuentro el link en el mensaje: ${message}`);
  const offerId = offerUrl[1];
  console.log(`oferta #${offerId}`);
  ana.mark("E7-compartido");

  const luis = await person("luis");
  await luis.page.goto(`${BASE}/oferta/${offerId}`, { waitUntil: "networkidle" });
  await pause(luis, 1500);
  luis.mark("E7");
  await scrollTo(luis, luis.page.getByText("Si el dólar llega a…"));
  await pause(luis, 3000);
  await click(luis, button(luis, "Aceptar con huella"));
  await click(luis, button(luis, "Crear cuenta con huella", { exact: true }));
  await luis.page.waitForURL(`**/acuerdo/${offerId}`, { timeout: 180_000 });
  await luis.page.getByText("Se aceptó").first().waitFor({ timeout: 60_000 });
  luis.mark("E7-pacto");

  // ---------- E8 · Pagos en cada fecha ----------
  // Ana reproduce el guion apenas ve el acuerdo activo (se alinea a su inicio).
  await ana.page.getByText("Activo").first().waitFor({ timeout: 30_000 });
  await click(ana, ana.page.getByText("Modo presentador"));
  await click(ana, button(ana, "Reproducir"));
  ana.mark("E8-reproducir");
  luis.mark("E8");
  // La línea de tiempo queda a la vista y sigue a cada pago nuevo.
  await scrollTo(luis, luis.page.getByRole("heading", { name: "Lo que pasó, en la red" }));
  for (let n = 1; n <= 5; n++) {
    const pago = luis.page.getByText(`Pago ${n} ·`);
    await pago.waitFor({ timeout: 120_000 });
    await scrollTo(luis, pago);
    luis.mark(`E8-pago${n}`);
  }
  await luis.page.getByText("Terminó").waitFor({ timeout: 120_000 });
  luis.mark("E8-fin");
  await pause(luis, 1500);
  // El pago 3 (dólar a 3.45): Ana recibe 72.46, la cifra del gancho.
  const seeTx = luis.page
    .getByText("Pago 3 ·")
    .locator("xpath=ancestor::*[.//a[contains(., 'ver transacción')]][1]")
    .getByRole("link", { name: "ver transacción" });
  const [explorer] = await Promise.all([luis.ctx.waitForEvent("page"), click(luis, seeTx)]);
  const explorerT0 = Date.now();
  await explorer.getByText("Successful").first().waitFor({ timeout: 30_000 }).catch(() => {});
  const explorerReady = Math.round((Date.now() - explorerT0) / 100) / 10;
  await explorer.waitForTimeout(4000);
  luis.mark("E8-explorador");

  // ---------- E9 · Resultado y pasar a soles ----------
  ana.mark("E9");
  await scrollTo(ana, ana.page.getByRole("heading", { name: "Mis acuerdos" }));
  await pause(ana, 3500);
  await click(ana, button(ana, "Pasar a soles"));
  await click(ana, button(ana, "Plin", { exact: true }));
  await type(ana, ana.page.getByLabel("Tu número"), "987654321");
  await pause(ana, 1500);
  await click(ana, button(ana, "Enviar a Plin"));
  await ana.page.getByText(/enviados a Plin/).waitFor({ timeout: 90_000 });
  ana.mark("E9-cobro");
  await pause(ana, 3500);

  // ---------- Vista previa del link (para la escena animada de WhatsApp) ----------
  const html = await (await fetch(`${BASE}/oferta/${offerId}`)).text();
  const meta = (prop) => html.match(new RegExp(`<meta property="${prop}" content="([^"]*)"`))?.[1] ?? "";
  const og = await fetch(`${BASE}/oferta/${offerId}/opengraph-image`);
  writeFileSync(`${OUT}/og-oferta.png`, Buffer.from(await og.arrayBuffer()));

  const save = async (p, file) => {
    const v = p.page.video();
    await p.ctx.close();
    await v.saveAs(`${OUT}/${file}`);
  };
  const explorerVideo = explorer.video();
  await save(ana, "ana.webm");
  await save(luis, "luis.webm");
  await explorerVideo.saveAs(`${OUT}/explorer.webm`);

  const seconds = (f) =>
    Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());
  const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;/g, "'");
  writeFileSync(
    "src/data/grabacion.json",
    JSON.stringify(
      {
        recordedAt: new Date().toISOString(),
        base: BASE,
        offerId,
        marks: { ana: ana.marks, luis: luis.marks },
        durations: { explorer: seconds(`${OUT}/explorer.webm`), explorerReady },
        preview: {
          message,
          image: "grabacion/og-oferta.png",
          title: decode(meta("og:title")),
          description: decode(meta("og:description")),
          domain: new URL(BASE).host,
        },
      },
      null,
      1,
    ),
  );
  console.log("OK: grabación en public/grabacion y marcas en src/data/grabacion.json");
} finally {
  await browser.close();
  rmSync(RAW, { recursive: true, force: true });
}
