import type { Metadata } from "next";
import { AjustesIngles, type NombreTraducible } from "@/components/admin/ajustes/AjustesIngles";
import { FormularioAjustes } from "@/components/admin/ajustes/FormularioAjustes";
import { exigirAdmin } from "@/lib/admin/sesion";
import { getAjustes } from "@/lib/datos/ajustes";
import { FOTO_CONTACTO } from "@/lib/contacto/foto";

export const metadata: Metadata = { title: "Ajustes" };

export default async function Ajustes() {
  const s = await exigirAdmin({ redirigir: "/admin/ajustes" });
  const [ajustes, { data: en }, { data: tipos }, { data: categorias }] = await Promise.all([
    getAjustes(),
    s.from("ajustes").select("valor").eq("clave", "sitio_en").maybeSingle(),
    s.from("tipos_proyecto").select("grupo, idioma, nombre, orden").order("orden"),
    s.from("categorias_articulo").select("grupo, idioma, nombre, orden").order("orden"),
  ]);
  // Cada nombre en español con su traducción (fila inglesa del mismo grupo), si la hay
  const pares = (filas: { grupo: string; idioma: string; nombre: string }[] | null): NombreTraducible[] =>
    (filas ?? [])
      .filter((f) => f.idioma === "es")
      .map((f) => ({ grupo: f.grupo, es: f.nombre, en: (filas ?? []).find((x) => x.idioma === "en" && x.grupo === f.grupo)?.nombre ?? "" }));
  const sitioEn = (en?.valor ?? {}) as { lema?: string; ubicacion?: string };
  return (
    <>
      <FormularioAjustes inicial={{ ...ajustes, fotoContacto: ajustes.fotoContacto || FOTO_CONTACTO } as unknown as Record<string, unknown>} />
      <div className="mx-auto max-w-3xl">
        <AjustesIngles
          sitio={{ lema: sitioEn.lema ?? "", ubicacion: sitioEn.ubicacion ?? "" }}
          sitioEs={{ lema: String(ajustes.lema ?? ""), ubicacion: String(ajustes.ubicacion ?? "") }}
          tipos={pares(tipos)}
          categorias={pares(categorias)}
        />
      </div>
    </>
  );
}
