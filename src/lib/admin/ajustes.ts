"use server";

// Ajustes generales de la web (fila `sitio` de `ajustes`): cambian al momento, sin borrador.

import { revalidarContenido } from "@/lib/datos/revalidar";
import { dispararDespliegueWeb } from "./desplegar";
import { exigirAdmin } from "./sesion";
import type { Resultado } from "./tipos";

export async function guardarAjustes(valor: Record<string, unknown>): Promise<Resultado<null>> {
  try {
    const s = await exigirAdmin();
    const { error } = await s.from("ajustes").upsert({ clave: "sitio", valor: valor as never }, { onConflict: "clave" });
    if (error) throw new Error(error.message);
    await revalidarContenido(["ajustes"]);
    void dispararDespliegueWeb();
    return { ok: true, datos: null };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/** Lo que cambia en la web inglesa de los ajustes generales (fila `sitio_en`): lo vacío sale del español */
export async function guardarAjustesIngles(valor: Record<string, string>): Promise<Resultado<null>> {
  try {
    const s = await exigirAdmin();
    const limpio = Object.fromEntries(Object.entries(valor).filter(([, v]) => typeof v === "string" && v.trim()).map(([k, v]) => [k, v.trim()]));
    const { error } = await s.from("ajustes").upsert({ clave: "sitio_en", valor: limpio as never }, { onConflict: "clave" });
    if (error) throw new Error(error.message);
    await revalidarContenido(["ajustes"]);
    void dispararDespliegueWeb();
    return { ok: true, datos: null };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Nombres en inglés de los tipos de proyecto o las categorías del blog: una fila `idioma='en'` con el mismo `grupo`
 * que la española. Vacío quita la traducción (la web inglesa enseña entonces el nombre en español).
 */
export async function guardarNombresIngles(tabla: "tipos_proyecto" | "categorias_articulo", nombres: Record<string, string>): Promise<Resultado<null>> {
  try {
    const s = await exigirAdmin();
    const { data: es, error } = await s.from(tabla).select("*").eq("idioma", "es");
    if (error) throw new Error(error.message);
    for (const fila of es ?? []) {
      const nombre = (nombres[fila.grupo as string] ?? "").trim();
      if (!nombre) {
        const r = await s.from(tabla).delete().eq("grupo", fila.grupo).eq("idioma", "en");
        if (r.error) throw new Error(r.error.message);
        continue;
      }
      const resto: Record<string, unknown> = { ...fila };
      for (const k of ["id", "creado_en", "actualizado_en"]) delete resto[k];
      const r = await s.from(tabla).upsert({ ...resto, idioma: "en", nombre } as never, { onConflict: "idioma,grupo" });
      if (r.error) throw new Error(r.error.message);
    }
    await revalidarContenido([tabla]);
    void dispararDespliegueWeb();
    return { ok: true, datos: null };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
