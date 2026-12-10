// Los textos traducibles de un bloque: recorre sus `datos` con la descripción de campos del catálogo y devuelve
// cada texto con su ruta dentro de `datos` y un nombre legible. Lo que no es texto (fotos, enlaces, ids, números,
// estilos) no sale: en inglés eso viene siempre del bloque en español.

import type { Campo } from "@/components/admin/campos/tipos";
import { CATALOGO } from "@/components/edicion/catalogo";
import type { TipoBloque } from "@/lib/datos/tipos";

export type Ruta = (string | number)[];
export type TextoBloque = { ruta: Ruta; etiqueta: string; valor: string; largo: boolean };

/** Claves que nunca son texto para leer, aunque guarden una cadena */
const NO_TEXTO = new Set([
  "href", "medio", "imagen", "poster", "proyecto", "proyectos", "video", "id", "tipo", "tipos", "origen", "estilo", "parte",
  "orden", "comparaciones", "tamano", "recorte", "valor", "prefijo", "sufijo", "decimales", "cantidad", "youtubeId", "url",
  "completo", "inicio", "icono", "color", "slug", "_es",
]);
const PARECE_DATO = /^([0-9a-f]{8}-[0-9a-f]{4}-|https?:\/\/|\/|#|mailto:|tel:)|^[\d\s.,:%-]+$/i;

const lleno = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";

export function textosDeBloque(tipo: string, datos: Record<string, unknown>): TextoBloque[] {
  const salida: TextoBloque[] = [];
  const campos = CATALOGO[tipo as TipoBloque]?.campos ?? [];

  const recorrer = (valor: unknown, ruta: Ruta, campo: Campo | undefined, etiqueta: string) => {
    if (typeof valor === "string") {
      if (!lleno(valor) || PARECE_DATO.test(valor.trim())) return;
      const esTexto = campo ? campo.tipo === "texto" || campo.tipo === "largo" || campo.tipo === "textos" : true;
      if (esTexto) salida.push({ ruta, etiqueta, valor, largo: campo?.tipo === "largo" || valor.length > 90 || valor.includes("\n") });
      return;
    }
    if (Array.isArray(valor)) {
      const hijos = campo && campo.tipo === "lista" ? campo.campos : undefined;
      const nombre = campo && campo.tipo === "lista" ? campo.elemento ?? etiqueta : etiqueta;
      valor.forEach((x, i) => {
        const et = `${nombre} ${i + 1}`;
        if (hijos) recorrerObjeto(x, [...ruta, i], hijos, et);
        else recorrer(x, [...ruta, i], campo?.tipo === "textos" ? campo : undefined, et);
      });
      return;
    }
    if (valor && typeof valor === "object") recorrerObjeto(valor, ruta, campo && campo.tipo === "grupo" ? campo.campos : undefined, etiqueta);
  };

  const recorrerObjeto = (obj: unknown, ruta: Ruta, lista: Campo[] | undefined, prefijo: string) => {
    if (!obj || typeof obj !== "object" || Array.isArray(obj)) return recorrer(obj, ruta, undefined, prefijo);
    // En el orden de los campos del formulario español (y lo demás detrás)
    const claves = Object.keys(obj as Record<string, unknown>);
    const orden = lista ? [...lista.map((c) => c.clave).filter((k) => claves.includes(k)), ...claves.filter((k) => !lista.some((c) => c.clave === k))] : claves;
    for (const k of orden) {
      const v = (obj as Record<string, unknown>)[k];
      if (NO_TEXTO.has(k)) continue;
      const campo = lista?.find((c) => c.clave === k);
      // Con descripción de campos, lo que no aparece en ella no se edita (claves internas)
      if (lista && !campo) continue;
      const nombre = campo?.etiqueta ?? k;
      recorrer(v, [...ruta, k], campo, prefijo ? `${prefijo} · ${nombre}` : nombre);
    }
  };

  recorrerObjeto(datos, [], campos.length ? campos : undefined, "");
  return salida;
}

export function leer(datos: unknown, ruta: Ruta): unknown {
  return ruta.reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string | number, unknown>)[k] : undefined), datos);
}

/** Copia de `datos` con `valor` en `ruta`, creando objetos y listas por el camino. Vacío borra la clave */
export function escribir(datos: Record<string, unknown>, ruta: Ruta, valor: string): Record<string, unknown> {
  const copia = (x: unknown, siguiente: string | number): unknown =>
    Array.isArray(x) ? [...x] : x && typeof x === "object" ? { ...(x as object) } : typeof siguiente === "number" ? [] : {};
  const raiz = { ...datos } as Record<string | number, unknown>;
  let nodo: Record<string | number, unknown> = raiz;
  ruta.forEach((k, i) => {
    if (i === ruta.length - 1) {
      if (valor.trim()) nodo[k] = valor;
      else if (Array.isArray(nodo)) nodo[k] = null;
      else delete nodo[k];
      return;
    }
    nodo[k] = copia(nodo[k], ruta[i + 1]);
    nodo = nodo[k] as Record<string | number, unknown>;
  });
  return raiz;
}

/** ¿Queda algún texto escrito en estos datos? (para no guardar bloques vacíos) */
export function tieneTexto(x: unknown): boolean {
  if (lleno(x)) return true;
  if (Array.isArray(x)) return x.some(tieneTexto);
  if (x && typeof x === "object") return Object.entries(x).some(([k, v]) => k !== "_es" && tieneTexto(v));
  return false;
}
