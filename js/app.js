import { generateSections, recommendMeasureIds } from "./generator.js?v=20260710b";
import {
  clearSectionOutputs,
  getAllSectionText,
  getDom,
  getPersistedState,
  getSectionText,
  getSelectedState,
  getStudentInfo,
  hasGeneratedOutputs,
  renderSelectors,
  renderStudentInfo,
  setPdfButtonLoading,
  setSectionOutputs,
  showToast
} from "./ui.js?v=20260710b";
import { generatePDF } from "./pdfGenerator.js?v=20260710b";
import { clearState, loadState, saveState } from "./storage.js?v=20260710b";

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
    profileIds: safeProfileIds,
    studentInfo: raw.studentInfo ?? null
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
  const persistState = () => saveState(getPersistedState(dom));

  dom.generateBtn.addEventListener("click", () => {
    const selected = getSelectedState(dom);
    const selectedMeasureIds = recommendMeasureIds(measuresData, selected, selected.intensity);
    const outputs = generateSections(measuresData, templatesData, {
      ...selected,
      measureIds: selectedMeasureIds
    });

    setSectionOutputs(outputs);
    persistState();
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

  dom.pdfBtn.addEventListener("click", async () => {
    if (!hasGeneratedOutputs()) {
      showToast(dom, "Primero debes generar el PRA");
      return;
    }

    setPdfButtonLoading(dom, true);

    try {
      await generatePDF({
        studentInfo: getStudentInfo(dom),
        sections: {
          actividades: getSectionText("actividades"),
          acceso: getSectionText("acceso"),
          recursos: getSectionText("recursos"),
          agrupamientos: getSectionText("agrupamientos"),
          evaluacion: getSectionText("evaluacion")
        }
      });
      persistState();
      showToast(dom, "PDF generado correctamente.");
    } catch (error) {
      console.error(error);
      showToast(dom, "No se pudo generar el PDF");
    } finally {
      setPdfButtonLoading(dom, false);
    }
  });

  dom.intensitySelect.addEventListener("change", persistState);
  dom.profilesContainer.addEventListener("change", persistState);
  [
    dom.studentNameInput,
    dom.courseSelect,
    dom.groupInput,
    dom.subjectInput,
    dom.teacherInput,
    dom.dateInput
  ].forEach((field) => {
    field.addEventListener("input", persistState);
    field.addEventListener("change", persistState);
  });
}

async function init() {
  const dom = getDom();

  try {
    const catalog = await loadData();
    const state = buildInitialState(catalog, loadState());
    renderSelectors(dom, catalog.profilesData, state);
    renderStudentInfo(dom, state.studentInfo);
    attachEvents(dom, catalog.measuresData, catalog.templatesData);
  } catch (error) {
    console.error(error);
    showToast(dom, "Error cargando datos");
  }
}

init();
