import type React from "react";
import { C, F } from "../theme";
import { Label, Paper } from "../ui";

/** Marcador de una escena grabada (E5–E9) mientras no exista la grabación de la app publicada. */
export const Pendiente: React.FC<{ id: string; title: string; shows: string }> = ({ id, title, shows }) => (
  <Paper tone={C.surface}>
    <div
      style={{
        position: "absolute",
        inset: 120,
        border: `4px dashed ${C.muted}`,
        borderRadius: 10,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        gap: 24,
      }}
    >
      <Label size={44}>Grabación pendiente · {id}</Label>
      <div style={{ fontFamily: F.display, fontSize: 120, color: C.ink, lineHeight: 1 }}>{title}</div>
      <Label size={44}>{shows}</Label>
    </div>
  </Paper>
);
