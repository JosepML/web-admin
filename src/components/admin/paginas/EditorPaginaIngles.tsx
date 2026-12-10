"use client";

// Textos en inglés de una página. La página inglesa no tiene secciones propias: cada una de sus secciones guarda solo
// los textos traducidos de una sección en español (`datos._es` = id de esa sección) y la web los pone encima del
// original. Fotos, vídeos, enlaces, proyectos y orden salen siempre del español. Lo que se deja vacío se ve en español.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { useDialogos } from "@/components/admin/Dialogos";
import { textoGuardado, useAutoguardado } from "@/components/admin/useAutoguardado";
import { nombreBloque } from "@/components/edicion/catalogo";
import { Icono } from "@/components/Iconos";
import { cambiarVisible, descartar, publicar, type ParaEditar } from "@/lib/admin/contenido";
import type { TipoBloque } from "@/lib/datos/tipos";
import { escribir, leer, textosDeBloque, tieneTexto, type Ruta } from "./textosBloque";

export type BloqueConOrden = { id: string; tipo: string; visible: boolean; datos: Record<string, unknown>; orden?: number };
type Datos = Record<string, unknown>;

const json = (x: unknown) => JSON.stringify(x);
const CLAVES_PAGINA = ["titulo", "seo_titulo", "seo_descripcion"] as const;
const NOMBRES_PAGINA: Record<(typeof CLAVES_PAGINA)[number], string> = {
  titulo: "Nombre de la página",
  seo_titulo: "Título en Google",
  seo_descripcion: "Descripción en Google",
};

/** Traducción de cada sección en español (por su id), a partir de las secciones guardadas de la página inglesa */
function porSeccion(es: BloqueConOrden[], en: BloqueConOrden[]) {
  const textos: Record<string, Datos> = {};
  const ids: Record<string, string> = {};
  for (const b of en) {
    // Las que se cargaron antes del panel no llevan `_es`: van por su sitio (orden y tipo), como en la web
    const esId = (b.datos._es as string | undefined) ?? es.find((x) => x.orden === b.orden && x.tipo === b.tipo)?.id;
    if (!esId || textos[esId]) continue;
    const datos = { ...b.datos };
    delete datos._es;
    textos[esId] = datos;
    ids[esId] = b.id;
  }
  return { textos, ids };
}

export function EditorPaginaIngles({
  id,
  esId,
  inicial,
  bloquesEs,
  bloquesEnPublicados,
}: {
  id: string;
  esId: string;
  inicial: ParaEditar;
  bloquesEs: BloqueConOrden[];
  bloquesEnPublicados: BloqueConOrden[];
}) {
  const router = useRouter();
  const { confirmar, avisar } = useDialogos();
  const referencia = useMemo(() => inicial.idioma?.referencia ?? {}, [inicial.idioma]);

  const publicadoInicial = useMemo(() => porSeccion(bloquesEs, bloquesEnPublicados), [bloquesEs, bloquesEnPublicados]);
  const idsBloque = useRef<Record<string, string>>({ ...publicadoInicial.ids });
  const lista = (textos: Record<string, Datos>) =>
    bloquesEs
      .filter((b) => tieneTexto(textos[b.id]))
      .map((b) => {
        idsBloque.current[b.id] ??= crypto.randomUUID();
        return { id: idsBloque.current[b.id], tipo: b.tipo, visible: true, datos: { ...textos[b.id], _es: b.id } };
      });

  const filaPublicada = useMemo(() => Object.fromEntries(CLAVES_PAGINA.map((k) => [k, String(inicial.fila[k] ?? "")])), [inicial.fila]);
  const [publicados, setPublicados] = useState(() => ({ bloques: lista(publicadoInicial.textos), pagina: filaPublicada }));
  const [textos, setTextos] = useState<Record<string, Datos>>(() => {
    const borrador = inicial.borrador?.bloques as BloqueConOrden[] | undefined;
    if (!borrador) return publicadoInicial.textos;
    const d = porSeccion(bloquesEs, borrador);
    Object.assign(idsBloque.current, d.ids);
    return d.textos;
  });
  const [pagina, setPagina] = useState<Datos>(() => ({
    ...filaPublicada,
    ...Object.fromEntries(CLAVES_PAGINA.filter((k) => inicial.borrador && k in inicial.borrador).map((k) => [k, inicial.borrador![k]])),
  }));
  const [publicando, setPublicando] = useState(false);
  const [cambiosIniciales, setCambiosIniciales] = useState<Record<string, unknown>>(() => inicial.borrador ?? {});

  const bloques = useMemo(() => lista(textos), [textos]); // eslint-disable-line react-hooks/exhaustive-deps
  const cambios = useMemo(() => {
    const c: Record<string, unknown> = {};
    if (json(bloques) !== json(publicados.bloques)) c.bloques = bloques;
    for (const k of CLAVES_PAGINA) if ((pagina[k] ?? "") !== (publicados.pagina[k] ?? "")) c[k] = pagina[k];
    return c;
  }, [bloques, pagina, publicados]);
  const guardado = useAutoguardado("paginas", id, cambios, cambiosIniciales);
  const hayCambios = Object.keys(cambios).length > 0;
  const nuevo = !inicial.fila.publicado_en;
  const visible = inicial.fila.estado === "publicado";

  const cambiarTexto = (bloque: string, ruta: Ruta, valor: string) => setTextos((t) => ({ ...t, [bloque]: escribir(t[bloque] ?? {}, ruta, valor) }));

  const alPublicar = async () => {
    setPublicando(true);
    if (await guardado.guardarYa()) {
      const r = hayCambios || nuevo ? await publicar("paginas", id) : await cambiarVisible("paginas", id, true);
      if (r.ok) {
        avisar("Publicado. La web en inglés se actualiza en unos minutos.");
        setPublicados({ bloques, pagina: { ...publicados.pagina, ...Object.fromEntries(CLAVES_PAGINA.map((k) => [k, String(pagina[k] ?? "")])) } });
        setCambiosIniciales({});
        router.refresh();
      } else avisar(r.error, "error");
    }
    setPublicando(false);
  };

  const alDescartar = async () => {
    if (!(await confirmar({ titulo: "¿Descartar los cambios?", texto: "Los textos en inglés vuelven a ser los publicados.", aceptar: "Descartar", peligro: true }))) return;
    await guardado.guardarYa();
    const r = await descartar("paginas", id);
    if (!r.ok) return avisar(r.error, "error");
    setTextos(publicadoInicial.textos);
    setPagina(publicados.pagina);
    setCambiosIniciales({});
    avisar("Cambios descartados");
  };

  const secciones = bloquesEs
    .filter((b) => b.visible)
    .map((b) => ({ b, campos: textosDeBloque(b.tipo, b.datos) }))
    .filter((x) => x.campos.length);

  return (
    <div className="mx-auto max-w-3xl">
      <div className="sticky top-16 z-30 -mx-2 mb-6 lg:top-4">
        <div className="cristal cristal-fuerte flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[28px] px-5 py-3.5">
          <Link href="/admin/paginas" className="boton-icono -ml-2" aria-label="Volver a Páginas" title="Volver a Páginas">
            <Icono nombre="izquierda" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-extrabold tracking-tight sm:text-xl">{String(pagina.titulo || referencia.titulo || "Página")}</h1>
            <p className={`text-xs ${guardado.estado === "error" ? "text-[#ff6b6b]" : "text-[var(--jm-tenue)]"}`} aria-live="polite">
              {textoGuardado(guardado.estado, hayCambios, guardado.error)}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <span role="group" aria-label="Idioma" className="mr-1 flex items-center gap-0.5 rounded-full border border-[var(--jm-borde)] p-0.5 text-xs font-semibold tracking-[0.06em]">
              <Link href={`/admin/paginas/${esId}`} className="rounded-full px-3 py-1.5 text-[var(--jm-suave)] hover:text-[var(--jm-texto)]" title="Volver al español">
                ES
              </Link>
              <span aria-current="true" className="rounded-full bg-[var(--jm-texto)] px-3 py-1.5 text-black">
                EN
              </span>
            </span>
            {hayCambios && (
              <button type="button" onClick={alDescartar} className="boton px-4 py-2 text-sm text-[var(--jm-suave)] hover:bg-[var(--jm-cristal)]">
                Descartar
              </button>
            )}
            <button type="button" onClick={alPublicar} disabled={publicando || (!hayCambios && !nuevo && visible)} className="boton boton-acento px-5 py-2 text-sm disabled:opacity-40">
              {publicando ? "Publicando…" : nuevo || !visible ? "Publicar en inglés" : "Publicar cambios"}
            </button>
          </div>
        </div>
      </div>

      <p className="cristal rounded-[24px] px-5 py-4 text-sm leading-relaxed text-[var(--jm-suave)]">
        <strong className="text-[var(--jm-texto)]">Página en inglés.</strong> Aquí solo están sus textos, sección por sección. Fotos, vídeos, botones, proyectos y el
        orden de las secciones salen siempre de la página en español. Lo que dejes vacío se ve en español en la web inglesa.
        {(nuevo || !visible) && " La traducción aún no se ve: publícala cuando esté lista."}
      </p>

      <section className="cristal mt-4 rounded-[32px] p-5 sm:p-8">
        <h2 className="text-lg font-extrabold tracking-tight">Página y Google</h2>
        <div className="mt-6 flex flex-col gap-5">
          {CLAVES_PAGINA.map((k) => (
            <CampoTexto
              key={k}
              etiqueta={NOMBRES_PAGINA[k]}
              original={String(referencia[k] ?? "")}
              valor={String(pagina[k] ?? "")}
              largo={k === "seo_descripcion"}
              cambiar={(v) => setPagina((p) => ({ ...p, [k]: v }))}
            />
          ))}
        </div>
      </section>

      {secciones.map(({ b, campos }) => (
        <section key={b.id} className="cristal mt-4 rounded-[32px] p-5 sm:p-8">
          <h2 className="text-lg font-extrabold tracking-tight">{nombreBloque(b.tipo as TipoBloque, b.datos)}</h2>
          <div className="mt-6 flex flex-col gap-5">
            {campos.map((c) => (
              <CampoTexto
                key={c.ruta.join(".")}
                etiqueta={c.etiqueta}
                original={c.valor}
                valor={String(leer(textos[b.id], c.ruta) ?? "")}
                largo={c.largo}
                cambiar={(v) => cambiarTexto(b.id, c.ruta, v)}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

function CampoTexto({ etiqueta, original, valor, largo, cambiar }: { etiqueta: string; original: string; valor: string; largo: boolean; cambiar: (v: string) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-semibold">{etiqueta}</span>
      {largo ? (
        <textarea value={valor} onChange={(e) => cambiar(e.target.value)} placeholder={original} rows={Math.min(8, Math.max(3, Math.ceil(original.length / 70)))} className="campo" />
      ) : (
        <input value={valor} onChange={(e) => cambiar(e.target.value)} placeholder={original} className="campo" />
      )}
      {original && <span className="mt-1.5 block text-xs leading-relaxed text-[var(--jm-tenue)]">En español: «{original}»</span>}
    </label>
  );
}
