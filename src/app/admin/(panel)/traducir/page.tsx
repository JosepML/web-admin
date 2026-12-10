import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { crearTraduccion } from "@/lib/admin/traducciones";
import { exigirAdmin } from "@/lib/admin/sesion";
import { TABLAS_CON_IDIOMA, type TablaContenido } from "@/lib/admin/tipos";

export const metadata: Metadata = { title: "Inglés" };

/** Abre la versión en inglés de una ficha (la crea sin publicar la primera vez) */
export default async function Traducir({ searchParams }: { searchParams: Promise<{ tabla?: string; id?: string }> }) {
  const { tabla, id } = await searchParams;
  await exigirAdmin({ redirigir: `/admin/traducir?tabla=${tabla ?? ""}&id=${id ?? ""}` });
  if (!tabla || !id || !TABLAS_CON_IDIOMA.has(tabla as TablaContenido)) redirect("/admin");
  const r = await crearTraduccion(tabla as TablaContenido, id);
  if (!r.ok) throw new Error(r.error);
  redirect(`/admin/${tabla}/${r.datos.id}`);
}
