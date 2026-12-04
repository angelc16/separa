# Video demo de Separa

Video de 2:37 hecho con [Remotion](https://www.remotion.dev). Versión final: [`out/separa-v3.mp4`](out/separa-v3.mp4) · [YouTube](https://youtu.be/bH6THeKpYb8).

- `src/separa/`: escenas, voz, subtítulos y miniatura (`Miniatura.tsx`).
- `storyboard.md`: guion por escena y fuente de cada cifra.

```bash
npm i
npm run dev                                          # vista previa
npx remotion render SeparaVideo out/separa.mp4       # video
npx remotion still Miniatura out/miniatura.png       # miniatura
npm test && npm run lint
```

La música (Mixkit) y las grabaciones de pantalla no están en el repo: van en `public/musica/` y `public/grabacion/` para volver a renderizar.
