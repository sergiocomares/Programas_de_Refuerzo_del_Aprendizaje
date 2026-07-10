export const SECTION_IDS = [
  "actividades",
  "acceso",
  "recursos",
  "agrupamientos",
  "evaluacion"
];

export const SECTION_TITLES = {
  actividades: "Tipos de actividades y tareas",
  acceso: "Formas de acceso a la información",
  recursos: "Recursos didácticos",
  agrupamientos: "Agrupamientos, distribución de espacios y tiempos",
  evaluacion: "Instrumentos de evaluación"
};

export function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

export function toIdSet(values) {
  return new Set(values ?? []);
}

export function intersects(values, selectedSet) {
  return values.some((value) => selectedSet.has(value));
}

export function getSectionTitle(sectionId) {
  return SECTION_TITLES[sectionId] ?? sectionId;
}

export function byCategoryThenText(a, b) {
  const categoryCmp = a.categoria.localeCompare(b.categoria, "es");
  if (categoryCmp !== 0) {
    return categoryCmp;
  }
  return a.texto.localeCompare(b.texto, "es");
}
