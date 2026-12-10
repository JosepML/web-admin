import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { EditorCabecera } from "@/components/admin/paginas/EditorCabecera";
import { EditorPaginaIngles } from "@/components/admin/paginas/EditorPaginaIngles";
import { OrdenSecciones } from "@/components/admin/paginas/OrdenSecciones";
import { cargarParaEditar } from "@/lib/admin/contenido";
import { exigirAdmin } from "@/lib/admin/sesion";
import { rutaPagina } from "@/lib/rutas";

export const metadata: Metadata = { title: "Página" };

/** Las páginas con plantilla propia: su contenido sale de los proyectos y solo se edita la cabecera */
const CON_PLANTILLA = new Set(["trabajos", "recreaciones"]);

export default async function EditarPagina({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const sesion = await exigirAdmin({ redirigir: `/admin/paginas/${id}` });
  const [r, { data: proyectos }, { data: tipos }] = await Promise.all([
    cargarParaEditar("paginas", id),
    sesion.from("proyectos").select("id, titulo").eq("idioma", "es").order("orden"),
    sesion.from("tipos_proyecto").select("slug, nombre").eq("idioma", "es").order("orden"),
  ]);
  if (!r.ok) notFound();
  const idioma = r.datos.idioma;
  if (idioma?.actual === "en") {
    // La página inglesa: solo sus textos, sección por sección, sobre las secciones de la página en español
    const esId = idioma.otroId;
    if (!esId) notFound();
    const [{ data: es }, { data: en }] = await Promise.all([
      sesion.from("bloques").select("id, tipo, visible, datos, orden").eq("pagina_id", esId).order("orden"),
      sesion.from("bloques").select("id, tipo, visible, datos, orden").eq("pagina_id", id).order("orden"),
    ]);
    return <EditorPaginaIngles id={id} esId={esId} inicial={r.datos} bloquesEs={es ?? []} bloquesEnPublicados={en ?? []} />;
  }
  const slug = String(r.datos.fila.slug ?? "");
  const ruta = rutaPagina(slug);
  const ingles = idioma && (
    <div className="mx-auto mb-3 flex max-w-4xl justify-end">
      <Link
        href={idioma.otroId ? `/admin/paginas/${idioma.otroId}` : `/admin/traducir?tabla=paginas&id=${id}`}
        className="boton boton-suave px-4 py-2 text-sm"
        title="Los textos de esta página en la web inglesa"
      >
        {idioma.otroId ? "Textos en inglés" : "Crear versión en inglés"}
      </Link>
    </div>
  );
  if (CON_PLANTILLA.has(slug))
    return (
      <>
        {ingles}
        <EditorCabecera id={id} slug={slug} ruta={ruta} inicial={r.datos} />
      </>
    );
  return (
    <>
    {ingles}
    <OrdenSecciones
      id={id} titulo={String(r.datos.fila.titulo || slug)}
      ruta={ruta}
      inicial={r.datos}
      opciones={{
        proyectos: (proyectos ?? []).map((p) => ({ valor: p.id, nombre: p.titulo })),
        tipos: (tipos ?? []).map((t) => ({ valor: t.slug, nombre: t.nombre })),
      }}
    />
    </>
  );
}
