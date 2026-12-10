"use client";

// Ajustes de la web inglesa: el lema y el lugar, y los nombres en inglés de los tipos de proyecto y de las
// categorías del blog. Lo que se deja vacío se ve en español.

import { useState } from "react";
import { guardarAjustesIngles, guardarNombresIngles } from "@/lib/admin/ajustes";
import { useDialogos } from "../Dialogos";

export type NombreTraducible = { grupo: string; es: string; en: string };
type Props = { sitio: { lema: string; ubicacion: string }; sitioEs: { lema: string; ubicacion: string }; tipos: NombreTraducible[]; categorias: NombreTraducible[] };

const json = (x: unknown) => JSON.stringify(x);
const aMapa = (l: NombreTraducible[]) => Object.fromEntries(l.map((x) => [x.grupo, x.en]));

export function AjustesIngles({ sitio: sitioInicial, sitioEs, tipos, categorias }: Props) {
  const { avisar } = useDialogos();
  const [guardado, setGuardado] = useState(() => ({ sitio: sitioInicial, tipos: aMapa(tipos), categorias: aMapa(categorias) }));
  const [sitio, setSitio] = useState(sitioInicial);
  const [nombresTipos, setTipos] = useState(() => aMapa(tipos));
  const [nombresCategorias, setCategorias] = useState(() => aMapa(categorias));
  const [guardando, setGuardando] = useState(false);
  const cambios = {
    sitio: json(sitio) !== json(guardado.sitio),
    tipos: json(nombresTipos) !== json(guardado.tipos),
    categorias: json(nombresCategorias) !== json(guardado.categorias),
  };
  const hayCambios = cambios.sitio || cambios.tipos || cambios.categorias;

  const guardar = async () => {
    setGuardando(true);
    const rs = await Promise.all([
      cambios.sitio ? guardarAjustesIngles(sitio) : null,
      cambios.tipos ? guardarNombresIngles("tipos_proyecto", nombresTipos) : null,
      cambios.categorias ? guardarNombresIngles("categorias_articulo", nombresCategorias) : null,
    ]);
    setGuardando(false);
    const fallo = rs.find((r) => r && !r.ok);
    if (fallo && !fallo.ok) return avisar(fallo.error, "error");
    setGuardado({ sitio, tipos: nombresTipos, categorias: nombresCategorias });
    avisar("Guardado. La web en inglés se actualiza en unos minutos.");
  };

  return (
    <section className="cristal mt-6 rounded-[28px] p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Web en inglés</h2>
          <p className="mt-1 max-w-xl text-sm text-[var(--jm-suave)]">
            Lo que cambia en la versión inglesa. Lo demás (correo, redes, foto) es lo mismo en los dos idiomas. Lo que dejes vacío se ve en español.
          </p>
        </div>
        <button type="button" onClick={guardar} disabled={!hayCambios || guardando} className="boton boton-acento px-5 py-2.5 text-sm disabled:opacity-40">
          {guardando ? "Guardando…" : "Guardar inglés"}
        </button>
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Texto etiqueta="Dónde trabajas" original={sitioEs.ubicacion} valor={sitio.ubicacion} cambiar={(v) => setSitio((s) => ({ ...s, ubicacion: v }))} />
        <Texto etiqueta="Lema" original={sitioEs.lema} valor={sitio.lema} cambiar={(v) => setSitio((s) => ({ ...s, lema: v }))} />
      </div>

      {tipos.length > 0 && (
        <>
          <h3 className="mt-8 font-bold">Tipos de proyecto</h3>
          <p className="mt-1 text-sm text-[var(--jm-suave)]">Los filtros de Trabajos y la etiqueta de cada proyecto.</p>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {tipos.map((t) => (
              <Texto key={t.grupo} etiqueta={t.es} original={t.es} valor={nombresTipos[t.grupo] ?? ""} cambiar={(v) => setTipos((m) => ({ ...m, [t.grupo]: v }))} />
            ))}
          </div>
        </>
      )}

      {categorias.length > 0 && (
        <>
          <h3 className="mt-8 font-bold">Categorías del blog</h3>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {categorias.map((c) => (
              <Texto key={c.grupo} etiqueta={c.es} original={c.es} valor={nombresCategorias[c.grupo] ?? ""} cambiar={(v) => setCategorias((m) => ({ ...m, [c.grupo]: v }))} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

function Texto({ etiqueta, original, valor, cambiar }: { etiqueta: string; original: string; valor: string; cambiar: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{etiqueta}</span>
      <input value={valor} onChange={(e) => cambiar(e.target.value)} placeholder={original} className="campo" />
    </label>
  );
}
