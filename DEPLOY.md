# Despliegue (Vercel + Railway)

Los contratos ya están en testnet; desplegar es solo la web y los bots.

IDs vigentes al 2026-11-30. Cambian si se redespliega un contrato o si la testnet de Stellar se reinicia; la fuente de verdad es `apps/web/.env.example`.

| Contrato             | ID en testnet                                              |
| -------------------- | ---------------------------------------------------------- |
| `separa`             | `CDFIHLPTPOILB5UU47G5UWPOOGWGGHTMDGNBFPFV5I4Z2STCIVMMZCBZ` |
| `fx-oracle`          | `CCHFDYCRBKO2GP6OSU7GD6PCYM672KRP2CACJ3PPUMSZ4O2LFHQTNE2M` |
| USDC de prueba (SAC) | `CBKSQBC6I3C6PKXIG3SBRXRNZ6S2YI6S3Y3JLWAH2JEQ5EQMGSQT4BBU` |

## 1. Bots → Railway

Feeder y keeper corren juntos en un solo proceso (`services/src/worker.ts`).

1. New Project → Deploy from GitHub repo → **Root Directory:** `services`. Railway usa `services/Dockerfile`.
2. Variables: las de `services/.env.example`, con `KEEPER_INTERVAL_S=5` (los pagos de demo son cada 30 s).
3. Settings: **Restart policy = Always**. Sin dominio público (no expone puertos).
4. En los logs debe aparecer `[feeder] PEN/USD …` en menos de un minuto.

## 2. Web → Vercel

1. Add New Project → mismo repo → **Root Directory:** `apps/web` (Next.js se detecta solo). Node 24.
2. Variables: las de `apps/web/.env.example`. Las `NEXT_PUBLIC_*` se fijan en el build: si cambian, hay que redesplegar.
3. **Fijar el dominio antes de crear cuentas con huella** (la passkey queda atada a él).
4. Probar: entrar con huella → Pedir 5,000 USDC → publicar y aceptar desde otro navegador → Reproducir.

Si se redespliega un contrato, cambia su ID: actualizar las variables en ambos lados y volver a correr `bun run seed`.
