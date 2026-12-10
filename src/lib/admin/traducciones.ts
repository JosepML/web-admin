"use server";

// Versión en inglés de una fila del panel. Cada traducción es otra fila de la misma tabla con idioma='en' y la
// misma `grupo` que su original en español. La web pública solo toma de ella los textos (TRADUCIBLES): fotos,
// orden, años, vídeos... salen siempre del español, y un texto vacío en inglés se ve en español.

import type { SupabaseClient } from "@supabase/supabase-js";
import { exigirAdmin } from "./sesion";
import { TABLAS_CON_IDIOMA, TRADUCIBLES, type Resultado, type TablaContenido } from "./tipos";

type Generica = Record<string, unknown>;

async function db(): Promise<SupabaseClient> {
  return (await exigirAdmin()) as unknown as SupabaseClient;
}

/** Columnas que pone la base o que no se copian a la traducción */
const NO_COPIAR = new Set(["id", "estado", "publicado_en", "creado_en", "actualizado_en", "id_antiguo", "destacado_orden"]);

/**
 * Id de la versión en inglés de una fila en español; la crea (sin publicar) si aún no existe.
 * Los textos cortos empiezan vacíos (se ve el español hasta que se escriban); las listas y el artículo
 * empiezan con una copia del español, para traducirlos encima sin rehacer su estructura.
 */
export async function crearTraduccion(tabla: TablaContenido, idEs: string): Promise<Resultado<{ id: string }>> {
  try {
    if (!TABLAS_CON_IDIOMA.has(tabla)) throw new Error("Esto no tiene versión en inglés.");
    const s = await db();
    const { data: es, error } = await s.from(tabla).select("*").eq("id", idEs).single();
    if (error || !es) throw new Error(error?.message ?? "No existe.");
    if (es.idioma !== "es") return { ok: true, datos: { id: idEs } };
    const { data: ya } = await s.from(tabla).select("id").eq("grupo", es.grupo).eq("idioma", "en").maybeSingle();
    if (ya) return { ok: true, datos: { id: ya.id as string } };

    const campos = new Set(TRADUCIBLES[tabla] ?? []);
    const fila: Generica = {};
    for (const [k, v] of Object.entries(es as Generica)) {
      if (NO_COPIAR.has(k)) continue;
      fila[k] = campos.has(k) && typeof v === "string" ? "" : v;
    }
    fila.idioma = "en";
    fila.estado = "borrador";
    const { data, error: e2 } = await s.from(tabla).insert(fila).select("id").single();
    if (e2) throw new Error(e2.message);
    // Nace sin publicar: la web no cambia, no hace falta refrescar nada (y esto se llama al abrir una página)
    return { ok: true, datos: { id: data!.id as string } };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}
