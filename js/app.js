import { generateSections, recommendMeasureIds } from "./generator.js";
import {
  clearSectionOutputs,
  getAllSectionText,
  getDom,
  getSectionText,
  getSelectedState,
  renderSelectors,
  setSectionOutputs,
  showToast
} from "./ui.js";
import { clearState, loadState, saveState } from "./storage.js";

async function loadJson(path) {
  const response = await fetch(path);
  if (!response.ok) {
    throw new Error(`No se pudo cargar ${path}`);
  }
  return response.json();
}

async function loadData() {
  const [profilesData, measuresData, templatesData] = await Promise.all([
    loadJson("./data/profiles.json"),
    loadJson("./data/measures.json"),
    loadJson("./data/templates.json")
  ]);

  return {
    profilesData,
    measuresData,
    templatesData
  };
}

function buildInitialState(catalog, savedState) {
  const validIntensities = new Set(["baja", "media", "alta"]);
  const validProfileIds = new Set(catalog.profilesData.profiles.map((item) => item.id));

  const raw = savedState ?? {};
  const safeIntensity = validIntensities.has(raw.intensity) ? raw.intensity : "media";
  const safeProfileIds = (raw.profileIds ?? []).filter((id) => validProfileIds.has(id));

  return {
    intensity: safeIntensity,
    profileIds: safeProfileIds
  };
}

async function copyToClipboard(text) {
  if (!text) {
    return false;
  }

  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function attachEvents(dom, measuresData, templatesData) {
  dom.generateBtn.addEventListener("click", () => {
    const selected = getSelectedState(dom);
    const selectedMeasureIds = recommendMeasureIds(measuresData, selected, selected.intensity);
    const outputs = generateSections(measuresData, templatesData, {
      ...selected,
      measureIds: selectedMeasureIds
    });

    setSectionOutputs(outputs);
    saveState(selected);
    showToast(dom, "Textos generados");
  });

  dom.clearBtn.addEventListener("click", () => {
    clearSectionOutputs();
    clearState();
    showToast(dom, "Campos limpiados");
  });

  dom.copyButtons.forEach((button) => {
    button.addEventListener("click", async () => {
      const sectionId = button.dataset.copy;
      const text = getSectionText(sectionId);
      const copied = await copyToClipboard(text);
      showToast(dom, copied ? "Apartado copiado" : "No se pudo copiar");
    });
  });

  dom.copyAllBtn.addEventListener("click", async () => {
    const copied = await copyToClipboard(getAllSectionText());
    showToast(dom, copied ? "Todo copiado" : "No hay texto para copiar");
  });
}

async function init() {
  const dom = getDom();

  try {
    const catalog = await loadData();
    const state = buildInitialState(catalog, loadState());
    renderSelectors(dom, catalog.profilesData, state);
    attachEvents(dom, catalog.measuresData, catalog.templatesData);
  } catch (error) {
    console.error(error);
    showToast(dom, "Error cargando datos");
  }
}

init();
