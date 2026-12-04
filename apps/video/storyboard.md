# Storyboard v3 · Video de entrega de Separa

> v3 del 1 dic 2026 (sobre el borrador del 22 nov): suma link para compartir, simulador, página pública del acuerdo, comisiones pagadas y cobro simulado en Yape/Plin. Formato de Honorarios: una sola pieza que sirve de pitch y de demo.
> Marcadores: **[V]** verificado · **[C]** calculado con la fórmula del contrato · **[?]** por confirmar.

## Reglas de este guion

- **Duración objetivo: ~2:30.** Máximo de las bases de Codember: **3 minutos [V]** (sección 7, "Video demo de máximo 3 minutos").
- Locución a **≤165 palabras por minuto**. Este borrador tiene unas 300 palabras (~1:50 de voz). El resto del tiempo queda para que respiren la demo y las cifras.
- El gancho habla como producto, sin "de prueba". **"Testnet" se dice una sola vez, al abrir la demo (E5)**, y queda visible en pantalla: es la prueba de que funciona, y el jurado le da 25% de la nota.
- Ninguna cifra sin fuente (tabla al final). Nada en presente que no exista: el precio por demanda y el traspaso de pactos **no están hechos** y solo aparecen en E11. El cobro en Yape/Plin **es simulado** y se dice así en voz y en pantalla.
- Las cifras de E6–E9 salen de **la misma corrida grabada** que va en el README y en la descripción del video.
- Lo grabado sale de la app real en testnet (script de Playwright). Lo gráfico se hace en Remotion.

## Escenas

| id | Tiempo | Narración | Qué se ve | Tipo |
|---|---|---|---|---|
| E1 · Gancho | 0:00–0:14 | "Ana cobra en dólares y gasta en soles. Hoy fija su dólar a 3.70 por seis meses. Si un mes baja a 3.45, Separa le paga 72 dólares: 250 soles, justo lo que perdió." | Cifras grandes que se arman sobre fondo de marca: `3.70` → `3.45` → `+72.46 USDC` → `= S/ 250`. Sin intro | Gráfico |
| E2 · Marca | 0:14–0:17 | "Esto es Separa." | Logo (ticket partido) + "Tu dólar a precio fijo" | Gráfico |
| E3 · Problema | 0:17–0:28 | "En 2025, el dólar pasó de 3.73 a 3.37 soles. Las empresas se cubren con un forward bancario. Las personas, no." | Línea USD/PEN mensual del BCRP (dic 2024 → dic 2025) con la fuente en pantalla | Gráfico |
| E4 · Idea | 0:28–0:43 | "Separa junta a quien cobra en dólares con quien tiene que pagar en dólares. Los dos dejan una garantía en USDC y, en cada fecha, un contrato le paga la diferencia al que salió perdiendo." | Diagrama: Ana ↔ contrato ↔ Luis. Las garantías entran, llega el precio, la diferencia pasa de un lado al otro | Gráfico |
| E5 · Entrar | 0:43–0:53 | "Esto corre en vivo en la testnet de Stellar. Ana entra con su huella: no instala nada ni paga comisiones." | Grabación: Entrar → Crear cuenta con huella → Pedir USDC. Acelerada en la espera | Grabación |
| E6 · Oferta | 0:53–1:06 | "Vende mil dólares a 3.70, en cinco pagos, con protección Normal: la cubre si el dólar se mueve hasta 20%. Ve cuánto recibiría o pagaría en cada caso, y su pérdida máxima la conoce desde hoy." | Formulario a velocidad real donde hay texto: protección Normal, garantía calculada, rango cubierto y el simulador "Si el dólar llega a…" | Grabación |
| E7 · Pacto | 1:06–1:20 | "Ana le manda el link a Luis, que ahorra para su cuota inicial. Él ve qué le tocaría si el dólar sube o baja, y acepta con su huella: su cuenta se crea en ese momento. Nace el pacto." | Ana pulsa **Compartir** → chat de WhatsApp con la vista previa (tasa, monto, pagos, garantía). Segunda ventana (Luis): `/oferta/<n>` → simulador → **Aceptar con huella** → página del acuerdo | Grabación |
| E8 · Liquidación | 1:20–1:40 | "En la demo, cada pago dura treinta segundos y el dólar sigue un guion. En cada fecha, el contrato paga la diferencia en USDC. Cualquiera puede revisar el acuerdo, pago por pago, en la red." | Panel de demo → Reproducir (3.60 → 3.80 → 3.45 → 3.95 → 3.70). Página pública `/acuerdo/<n>`: línea de tiempo con cada pago → "ver transacción" abre Stellar Expert con el hash resaltado | Grabación |
| E9 · Resultado | 1:40–1:56 | "Sumando lo que recibe o paga, cada mes a Ana le queda su 3.70. Y lo que recibe lo puede pasar a soles: aquí, a Plin, de forma simulada." | Mis acuerdos: detalle por pago y total. Superposición: "mercado + pago = 3.70". **Pasar a soles** → Plin → cotización → comprobante con la etiqueta "Simulado" visible | Grabación + gráfico |
| E10 · Stellar | 1:56–2:09 | "Por dentro: un contrato Soroban con garantías en USDC, el precio de Reflector y cuentas con huella. Las comisiones las paga Separa, y cada pago usa el último precio antes de su fecha." | Arquitectura en una imagen + IDs de `separa`, `fx-oracle` y USDC (SAC). Rótulos: "relayer + fee-bump: el usuario no necesita XLM", "último precio, descarta los de +15 min" | Gráfico |
| E11 · Lo que falta | 2:09–2:22 | "Lo que falta: un socio de pago real para Yape y Plin, usar el precio de tu casa de cambio y no una tasa media, y el análisis regulatorio. Lo que sigue: un precio que se ajusta según la demanda." | Lista corta, una línea por límite. "Siguiente" al final | Gráfico |
| E12 · Cierre | 2:22–2:30 | "Separa. Tu dólar a precio fijo, entre personas. Pruébalo en un minuto, sin otra persona." | Logo + URL de la demo + "Pruébalo en un minuto" + repo | Gráfico |

## Cifras de la demo (E6–E9) **[C]**

Pacto de ejemplo: Ana **vende** $1,000 por pago a 3.70, 5 pagos, protección Normal (±20%).

- Garantía por lado: 1,000 × 5 × (1/0.8 − 1) = **$1,250**, la misma fórmula que el formulario (doc 05).
- Pago por fecha, visto desde Ana: si P < 3.70 recibe 1,000 × (3.70/P − 1); si P > 3.70 paga 1,000 × (1 − 3.70/P). Coincide con la corrida E2E del 16 nov (3.60 → 27.78; 4.00 → 75).

| Pago | Precio | Ana | Luis |
|---|---|---|---|
| 1 | 3.60 | +27.78 | −27.78 |
| 2 | 3.80 | −26.32 | +26.32 |
| 3 | 3.45 | +72.46 | −72.46 |
| 4 | 3.95 | −63.29 | +63.29 |
| 5 | 3.70 | 0.00 | 0.00 |
| **Total** | | **+10.63** | **−10.63** |

Verificado en testnet el 1 dic con la demo de un toque (acuerdo #24, mismo guion y S/ 3.70): los cinco pagos dieron exactamente estos montos y el total fue −10.63 para el lado que paga en dólares. **[V]** Igual hay que poner en la descripción los hashes de la corrida que se grabe.

El gancho (E1) usa el pago 3: 1,000 × (3.70/3.45 − 1) × 3.45 = **S/ 250** exactos = (3.70 − 3.45) × 1,000 (con el monto ya redondeado a 72.46 da 249.99).

## Fuentes por cifra

| Cifra | Fuente | Estado |
|---|---|---|
| Dólar de 3.73 a 3.37 en 2025 (el sol se apreció 10.9%) | BCRP, serie PN01210PM (bancario, promedio mensual): dic 2024 = 3.735, dic 2025 = 3.367. Datos en `src/data/bcrp-usdpen-2025.json` | [V] consultado el 23 nov 2026 |
| Forwards bancarios solo para empresas | BCP, sección empresas (doc 03) | [V] para empresas, **[?]** para personas. Si no se confirma, decir "no encontramos una oferta para personas" |
| Reflector tiene PEN en mainnet | Verificado on-chain el 16 nov (doc 05) | [V] |
| Sin salida barata USDC → soles (por eso el cobro en Plin es simulado) | Ruta de Horizon: 100 USDC → 61.7 soles (doc 07) | [V] al 22 nov; volver a medir antes de grabar |
| Comisión del cobro simulado (1%) | Valor de la demo (`PAYOUT_FEE`), no de un socio real | Decir "simulado" |
| Garantía, pagos, gancho | Fórmulas del contrato y del formulario | [C] |
| Montos por pago | Acuerdo #24 en testnet, página `/acuerdo/24` | [V] 1 dic 2026 |
| Hash y saldos | Corrida grabada: acuerdo **#37** (1 dic 2026), ver "Corrida grabada" abajo | [V] |

## Estado del montaje (23 nov)

- Composición `SeparaVideo` en Remotion (`src/separa/`), hoy de 2:15 a 30 fps; **hay que llevarla a 2:30** (`src/lib/timeline.ts`) con las nuevas duraciones de E7–E12.
- Hechas: E1, E2, E3, E4, E10, E11, E12. **E10, E11 y E12 cambian de texto en v3** (comisiones, regla del precio, socio de pago real, "Pruébalo en un minuto"). E5–E9 son marcadores con su duración, hasta grabar la app publicada.
- Cifras calculadas con `src/lib/fx.ts` (con tests); duraciones en `src/lib/timeline.ts`.
- 1 dic: composición llevada a **2:30** (tests de `timeline.ts`), E10–E12 con el texto v3, IDs de contratos actualizados a los redesplegados y URLs del cierre (`separa-five.vercel.app`, `github.com/angelc16/separa`).
- 1 dic (noche): voz de las 12 escenas (ElevenLabs, `npm run voz -- --escenas`), subtítulos por oración, música de fondo (`pad.mp3` en bucle), E5–E9 grabadas con `scripts/film.mjs` en `separa-five.vercel.app` y la vista previa de WhatsApp animada (escena `WhatsApp.tsx`, con la imagen OG real). Duración final **2:37** (la voz manda; test en `timeline.test.ts`). Render: `out/separa-v1.mp4`.
- 1 dic (v2): música cambiada a la pista completa "Feeling happy" de Mixkit (`src/lib/musica.ts`): baja bajo la voz (~12 dB debajo), sube en las pausas y su final natural cae en el cierre. Render `out/separa-v2-mezcla.mp4` y luego normalizado a -14 LUFS (loudnorm de dos pasadas, video copiado) en `out/separa-v2.mp4`.
- Falta: revisión del usuario y, si se quiere, efectos de sonido.

## Corrida grabada (acuerdo #37, 1 dic 2026) [V]

Montos idénticos a la tabla de arriba (Ana +10.63). Hashes en testnet:

| Evento | Hash |
|---|---|
| Oferta publicada | `b2b259bc09c0c5ae6c9e30887721a2b81371b538a0a943bfaf8fd98318572890` |
| Aceptada | `f7c1b946d1cb3daa04744bc41dcd95a768a4646703b38d4764207064bbda34af` |
| Pago 1 · 3.60 | `ec8ac2ab30da66de372144fd0c95d14e7eadfc2b7b7d71b9966829ef73c19697` |
| Pago 2 · 3.80 | `33c53a302fd6dc949162d46961093a36589b57df5d39de127e1b9ddcc70bad9a` |
| Pago 3 · 3.45 | `36a5015ec29cb615681d39cc2f0f60dc0f55e517d908201b63e733df60e1a7bc` |
| Pago 4 · 3.95 | `41bc683884b9dd65c3bb3d882368a4c1d5a22f9c0b9ea22ed4a9a1ac9b4e8413` |
| Pago 5 · 3.70 y cierre | `26f63fa409deed450fdd4834db5176ea5be2e38ab5bc5a935098468a3decaa74` |

## Qué falta para grabar

- [x] Web publicada en su dominio final (la huella queda atada al dominio).
- [x] Partir montos ya existe (aceptar una parte de la oferta). La mejora 1 (precio por demanda) queda para "Lo que sigue".
- [x] **Bot de pagos prendido para grabar E7–E8** (en la laptop, sin Railway). El flujo entre dos personas depende de él; el respaldo de la app solo cubre la demo de un toque. Si no está, grabar E8 con la demo de un toque.
- [x] Vista previa de WhatsApp (E7) animada en Remotion con la imagen y textos reales del link. Probar igual el link real en WhatsApp: probarla pegando el link real del dominio final; en local solo se verificaron las etiquetas y la imagen.
- [x] Script de Playwright (`film.mjs`): 1920×1080, dos contextos (Ana y Luis) con autenticador virtual, tipeo con retardo y marcas de tiempo por escena. Luis entra por `/oferta/<n>`, no por el Mercado.
- [x] Duración máxima: 3 minutos (bases, sección 7).
- [ ] Dirección visual: probar la misma escena (E1) en 2–3 direcciones con `npx remotion still` (guía §5).
- [x] Voz: medir cada escena con `npm run voz` y ajustar la duración real.

## Pendientes de entrega (1 dic 2026)

- [ ] Revisar la vista previa del link en un WhatsApp real (celular): pegar `https://separa-five.vercel.app/oferta/<n>`, esperar la tarjeta antes de enviar y confirmar imagen, título y descripción. Si no sale, probar con `?v=2` (WhatsApp guarda la vista previa por link). Del lado del servidor ya se verificaron las etiquetas OG y la imagen (PNG 1200×630, 65 KB).
- [ ] Subir el video final a YouTube (o similar) y poner el link en el README, con los hashes del acuerdo #37 en la descripción.
- [ ] Desplegar los bots (keeper + feeder, `services/src/worker.ts`) en Railway, para que la demo no dependa de la laptop.
