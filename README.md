# Separa tu dólar

Separa permite fijar hoy el tipo de cambio de los próximos meses. Dos personas con necesidades contrarias acuerdan un precio, por ejemplo S/ 3.50 por dólar, y en cada fecha de pago quien sale ganando con el dólar del día le paga la diferencia al otro. Así, suba o baje el dólar, los dos terminan cambiando muy cerca del precio que acordaron.

**App:** [separa-five.vercel.app](https://separa-five.vercel.app) · **Video demo (2:37):** [YouTube](https://youtu.be/bH6THeKpYb8) · **Red:** Stellar testnet

Es un prototipo en la red de prueba de Stellar: se usa con dólares de prueba, sin dinero real.

## El problema

En el Perú mucha gente vive en dos monedas:

- **Quien cobra en dólares** (un freelancer, alguien que recibe remesas) gasta en soles. Si el dólar baja, el mismo ingreso le alcanza para menos.
- **Quien paga en dólares** (la cuota de un departamento, una deuda) gana en soles. Si el dólar sube, la misma cuota le cuesta más.

Los bancos venden contratos para fijar el tipo de cambio a futuro, pero se los ofrecen a empresas. Una persona común no tiene cómo hacerlo.

## Cómo funciona

1. **Publicas tu precio**: tipo de cambio, dólares por mes y cuántos meses.
2. **Alguien con la necesidad contraria lo acepta.** Los dos dejan la misma garantía en el contrato.
3. **Cada mes se paga la diferencia, sola**, desde la garantía de quien sale perdiendo.
4. **Al terminar, lo que sobra de la garantía vuelve a cada uno.**

Separa no cambia tus dólares: sigues cambiando donde siempre. Solo te paga o te cobra la diferencia con tu precio.

### Un ejemplo

Alguien paga US$ 1,000 al mes de cuota y acuerda S/ 3.50 con alguien que cobra US$ 1,000 al mes. El día de pago, para quien paga la cuota:

| Dólar ese día | En el banco le cuesta | Diferencia en Separa | Al final     |
| ------------- | --------------------- | -------------------- | ------------ |
| S/ 3.65       | S/ 3,650              | recibe ≈ S/ 150      | **S/ 3,500** |
| S/ 3.50       | S/ 3,500              | nada                 | **S/ 3,500** |
| S/ 3.40       | S/ 3,400              | paga ≈ S/ 100        | **S/ 3,500** |

Para la otra persona es lo mismo al revés. El banco usa un precio algo distinto, así que en la práctica queda cerca de S/ 3,500 no exacto.

### La garantía

Hace que el acuerdo se cumpla sin confiar en la otra persona. Al publicar eliges cuánto protegerte (el dólar puede moverse 10, 20 o 30%), y eso define cuánto deja cada uno. **Lo máximo que puedes perder es tu garantía.** Si se acaba, el acuerdo termina antes.

Las garantías están en un contrato en Stellar, no en una cuenta de Separa.

## Pruébalo

**En un minuto:** abre [la app](https://separa-five.vercel.app/app) y pulsa **Pruébalo**. Se crea tu cuenta con huella, recibes dólares de prueba, publicas un precio de S/ 3.70 y una contraparte de demo lo acepta. El dólar se mueve solo y ves 5 pagos reales en la red de prueba, uno cada 30 s, en **Mis acuerdos**.

**Paso a paso, con dos personas:**

1. Abre la app → **Entrar** → **Crear cuenta con huella**. No instalas nada.
2. Pide **5,000 USDC** de prueba.
3. Publica una oferta (por ejemplo, 5 pagos de 30 s) o acepta una del **Mercado**.
4. En una ventana de incógnito, crea otra cuenta y acepta tu oferta.
5. En **Modo presentador**, pulsa **Reproducir**: el dólar se mueve solo y los pagos se liquidan cada 30 s.
6. En **Mis acuerdos** ves el resultado.

En la demo los "meses" duran 30 segundos. La contraparte de demo es una cuenta de Separa que solo existe en testnet y solo acepta ofertas de demo.

## Qué más hace

### Compartir una oferta

Cada oferta abierta tiene su link, `/oferta/<número>`, con botón **Compartir**. Al pegarlo en WhatsApp se ve la tasa, el monto, los pagos y la garantía. Quien lo abre ve qué recibiría o pagaría si el dólar sube o baja, y la acepta con su huella: la cuenta se crea en el momento.

### Pasar a soles (simulado)

En **Mis acuerdos**, **Pasar a soles** cotiza tus USDC al precio de hoy (menos 1% de comisión) y los envía a Yape o Plin. En la red de prueba los USDC sí salen de tu cuenta hacia un socio de pago de prueba; el depósito en Yape o Plin es simulado y la app lo dice.

### Sin comisiones

Nunca necesitas XLM para usar Separa:

- **Con huella**, tu cuenta es un contrato y un relayer paga cada transacción.
- **Con una billetera Stellar** (Freighter y otras), firmas tu transacción y Separa la envuelve en un *fee-bump* que paga la comisión. En testnet la cuenta se activa sola. Separa solo paga operaciones de Separa: publicar, aceptar, pagar, cancelar, habilitar el USDC de prueba y enviar USDC al socio de pago.

## Arquitectura

```mermaid
flowchart LR
  U["Usuario<br/>huella o billetera"] --> W["Web Next.js<br/>(Vercel)"]
  W -- "relayer / fee-bump" --> S["Contrato separa<br/>(Soroban)"]
  S -- "precio" --> O["fx-oracle<br/>(testnet)"]
  RM["Reflector<br/>(mainnet)"] --> F["Bot feeder"]
  F -- "copia el precio" --> O
  K["Bot keeper"] -- "settle en cada fecha" --> S
  S <--> T["USDC de prueba"]
```

La web nunca guarda dinero: las garantías y los pagos viven en el contrato `separa`. Los bots solo publican el precio y disparan los pagos vencidos; si se caen, cualquiera puede liquidar desde la web.

### Un acuerdo, paso a paso

```mermaid
sequenceDiagram
  actor A as Quien paga en dólares
  actor B as Quien cobra en dólares
  participant S as Contrato separa
  participant R as Reflector (precio del dólar)
  A->>S: Publica S/ 3.50 y deja su garantía
  B->>S: Acepta y deja la misma garantía
  loop En cada fecha de pago
    S->>R: ¿A cuánto está el dólar?
    S->>A: Si subió, le paga la diferencia desde la garantía de B
    S->>B: Si bajó, le paga la diferencia desde la garantía de A
  end
  S->>A: Devuelve lo que queda de su garantía
  S->>B: Devuelve lo que queda de su garantía
```

## Evidencia en testnet

Un acuerdo completo de punta a punta (`cd services && bun run demo`), verificado el 1 de diciembre de 2026. María cobra en dólares y fija S/ 3.70; Juan paga en dólares. Cada uno deja 150 USDC de garantía. El dólar pasa a S/ 3.60 (le paga Juan a María) y luego a S/ 4.00 (le paga María a Juan). Saldos finales: María 952.78 y Juan 1,047.22 USDC, lo esperado.

| Paso | Transacción |
| --- | --- |
| María publica: vende US$ 1,000 × 2 pagos a S/ 3.70 y deja 150 USDC (`create_offer`) | [`0b362668…`](https://stellar.expert/explorer/testnet/tx/0b362668f08604be137b7501620beef4286ec04396ad215f98c8517f0513cf39) |
| Juan acepta y deja la misma garantía (`take_offer`) | [`65e6a9f4…`](https://stellar.expert/explorer/testnet/tx/65e6a9f4378ac5a0a1e70b9fdb77812e2d8599e266b62ca881b78ac663430f1b) |
| Precio de demo: S/ 3.60 (`fx-oracle.set_price`) | [`6a3e30ee…`](https://stellar.expert/explorer/testnet/tx/6a3e30eea3639715b1b8a2ca0e3cb1c197048104c6be3659f65dd9f65a6c848c) |
| Pago 1 con el precio de esa fecha (`settle`, lo puede ejecutar cualquiera) | [`fa5156e1…`](https://stellar.expert/explorer/testnet/tx/fa5156e1d0610dce45312b4e60b89cf92b15675c0a4ab336f6cee239bcf50eeb) |
| Precio de demo: S/ 4.00 (`fx-oracle.set_price`) | [`f8f39663…`](https://stellar.expert/explorer/testnet/tx/f8f396632abb65e95adbd35e2325eaed5ad664f0377e8cfe59de7dfc21c80b4a) |
| Pago 2 y cierre: devuelve lo que queda de cada garantía (`settle`) | [`a19145d9…`](https://stellar.expert/explorer/testnet/tx/a19145d9d6f72dc83568faf2961134e79f3aa5ad29a4eee1b0f141269acc733b) |

Cada acuerdo tiene además una página pública, sin cuenta, en `/acuerdo/<número>`, con sus términos, las dos partes y cada pago con su transacción. Por ejemplo, `/acuerdo/27` es el de esta tabla y [`/acuerdo/37`](https://separa-five.vercel.app/acuerdo/37) es el que aparece en el video.

---

## Para desarrolladores

### Cómo está hecho

- **Contrato `separa`** (Soroban): ofertas, garantías y pago de cada fecha.
- **Contrato `fx-oracle`** (solo testnet): precio USD/PEN. `separa` lee el precio de Reflector (`lastprice`), pero Reflector solo publica PEN en mainnet, así que un bot (**feeder**) copia ese precio a un contrato con la misma interfaz en testnet. En mainnet `separa` se despliega apuntando directo a Reflector y este contrato no existe. Cada pago usa el último precio antes de su fecha y descarta los de más de 15 minutos (`twap_records`, `max_staleness` en la configuración), así que un precio viejo nunca define un pago. Si el modo presentador fijó un precio de demo, la app lo marca como "precio de demo".
- **Bot keeper**: liquida los pagos cuando vence cada fecha. Si se cae, cualquiera puede liquidar desde la web.
- **Web** (Next.js): entrada con huella (passkeys) o billetera Stellar, sin pagar comisiones (relayer para la huella, fee-bump de `/api/sponsor` para billeteras).
- **Demo**: `/api/demo-taker` acepta ofertas de demo como contraparte y `/api/demo-settle` ejecuta los pagos vencidos de la demo si el keeper tarda.

**USDC de prueba propio.** El faucet de Circle da 20 USDC cada 2 h y una garantía realista ronda US$ 1,200. Por eso el proyecto emite su propio USDC de prueba: cada cuenta recibe 5,000 al instante. Para usar el de Circle basta con redesplegar el contrato con ese token.

| Contrato en testnet | Dirección |
| --- | --- |
| `separa` | [`CDFIHLPT…IVMMZCBZ`](https://stellar.expert/explorer/testnet/contract/CDFIHLPTPOILB5UU47G5UWPOOGWGGHTMDGNBFPFV5I4Z2STCIVMMZCBZ) |
| `fx-oracle` | [`CCHFDYCR…LFHQTNE2M`](https://stellar.expert/explorer/testnet/contract/CCHFDYCRBKO2GP6OSU7GD6PCYM672KRP2CACJ3PPUMSZ4O2LFHQTNE2M) |
| USDC de prueba | [`CBKSQBC6…SQT4BBU`](https://stellar.expert/explorer/testnet/contract/CBKSQBC6I3C6PKXIG3SBRXRNZ6S2YI6S3Y3JLWAH2JEQ5EQMGSQT4BBU) |

### Ejecutar en local

Requisitos: Rust (target `wasm32v1-none`), `stellar` CLI, Node 24 y bun. Copia los `.env.example` de `services/` y `apps/web/`.

Dos terminales, desde la raíz del repo:

```bash
cd apps/web && npm run dev                       # web → http://localhost:3000
cd services && KEEPER_INTERVAL_S=5 bun run bots  # feeder + keeper en un proceso
```

Para correr un solo bot: `bun run feeder` o `bun run keeper`.

Ofertas de ejemplo en el mercado (6 bots, una oferta cada uno; vencen a los 7 días):

```bash
cd services && bun run seed                            # publica las que falten
cd services && bun run seed --cancel && bun run seed   # las renueva al dólar de hoy
```

Para desplegar la web (Vercel) y los bots (Railway), ver [DEPLOY.md](DEPLOY.md).

### Tests

```bash
cargo test                  # contratos
cd apps/web && npm test     # web
cd services && bun test     # bots
```

## Estado y hoja de ruta

- [x] Contrato `separa` en testnet: ofertas, garantías y pagos automáticos
- [x] Precio de Reflector, copiado a testnet por el feeder
- [x] Cuentas con huella, sin pagar comisiones
- [x] Ofertas compartibles por link (vista previa en WhatsApp)
- [x] Pasar a soles por Yape o Plin (simulado)
- [ ] Socio de pago real para Yape y Plin
- [ ] Precio de tu casa de cambio, no una tasa media
- [ ] Análisis regulatorio del contrato a plazo entre personas
- [ ] Administración por multifirma y precio solo de Reflector (mainnet)
- [ ] Entrar con correo o Google
- [ ] Garantías que generan rendimiento en Blend
- [ ] Precio que se ajusta según la demanda

> En modo demo cualquiera puede mover el precio desde la web. Se apaga con `NEXT_PUBLIC_DEMO_MODE=false`.
