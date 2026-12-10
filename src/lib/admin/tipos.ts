// Tipos compartidos del panel y del editor (sin "use server": se importan desde el navegador y el servidor)

/** Tablas con borrador y publicado (las que publica la función `publicar` de la base) */
export const TABLAS_CONTENIDO = ["servicios", "proyectos", "articulos", "paginas", "clientes", "opiniones", "canales"] as const;
export type TablaContenido = (typeof TABLAS_CONTENIDO)[number];

/** Lo que devuelven las acciones: nunca lanzan, para que el mensaje de error llegue entero al navegador */
export type Resultado<T> = { ok: true; datos: T } | { ok: false; error: string };

/** Tablas del panel con una fila por idioma (la de inglés comparte `grupo` con la de español) */
export const TABLAS_CON_IDIOMA = new Set<TablaContenido>(["servicios", "proyectos", "articulos", "paginas", "opiniones", "canales"]);

/**
 * Campos que se traducen en cada tabla: los mismos que la web pública toma de la fila en inglés (el resto,
 * fotos, orden, años..., sale siempre del español). Las listas con fotos (galerías, vídeos) no se traducen aquí.
 */
export const TRADUCIBLES: Partial<Record<TablaContenido, string[]>> = {
  servicios: ["nombre", "frase", "resumen", "mirada", "titulo_mirada", "aporto", "para_quien", "con_quien", "pasos", "preguntas", "llamada", "seo_titulo", "seo_descripcion"],
  proyectos: ["titulo", "papel", "tarjeta", "historia", "mi_papel", "como_lo_hicimos", "el_reto", "el_resultado", "frase", "titulos_seccion", "premios", "seo_titulo", "seo_descripcion"],
  paginas: ["titulo", "seo_titulo", "seo_descripcion"],
  articulos: ["titulo", "extracto", "contenido", "seo_titulo", "seo_descripcion"],
  opiniones: ["texto", "contexto"],
  canales: ["nombre", "texto", "cifra"],
};
