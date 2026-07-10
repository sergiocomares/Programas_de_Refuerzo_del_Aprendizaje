import { SECTION_IDS, intersects, toIdSet, unique } from "./utils.js?v=20260710b";

const SPECIAL_PROFILE_TO_SITUATION = {
  "no-promociona": "no-promociona",
  pendientes: "no-supera-areas",
  "no-aprueba-trimestre-anterior": "no-supera-areas"
};

function ensureSentenceEnding(text) {
  const trimmed = text.trim();

  if (!trimmed) {
    return "";
  }

  return /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

function buildSectionItems(templateSection, lines) {
  const pieces = [];

  if (templateSection.intro) {
    pieces.push(templateSection.intro);
  }

  if (lines.length > 0) {
    pieces.push(...lines);
  }

  if (templateSection.closing) {
    pieces.push(templateSection.closing);
  }

  return pieces.map(ensureSentenceEnding).filter(Boolean);
}

function toNumberedList(items) {
  return items.map((item, index) => `${index + 1}. ${item}`).join("\n\n");
}

function getTemplateSectionMap(templates) {
  return Object.fromEntries(templates.sections.map((section) => [section.id, section]));
}

function sectionLinesFromSelectedMeasures(measuresData, selectedMeasureIds, sectionId) {
  const selectedIds = toIdSet(selectedMeasureIds);
  return measuresData.measures
    .filter((measure) => selectedIds.has(measure.id) && measure.categoria === sectionId)
    .map((measure) => measure.texto);
}

function scoreMeasure(measure, selectedState) {
  const selectedProfiles = toIdSet(selectedState.profileIds);
  const selectedSpecialSituations = new Set(
    selectedState.profileIds
      .map((profileId) => SPECIAL_PROFILE_TO_SITUATION[profileId])
      .filter(Boolean)
  );
  const selectedRegularProfiles = selectedState.profileIds.filter(
    (profileId) => !SPECIAL_PROFILE_TO_SITUATION[profileId]
  );
  const selectedRegularSet = toIdSet(selectedRegularProfiles);
  const bySpecialSituation = measure.situaciones.some((situationId) => selectedSpecialSituations.has(situationId));
  const byRegularProfile = intersects(measure.perfiles, selectedRegularSet);

  if (!bySpecialSituation && !byRegularProfile) {
    return -1;
  }

  const overlapCount = measure.perfiles.filter((profileId) => selectedProfiles.has(profileId)).length;
  const specialBonus = bySpecialSituation ? 8 : 0;
  const genericBonus = measure.perfiles.length === 0 && bySpecialSituation ? 6 : 0;

  return overlapCount * 10 + specialBonus + genericBonus + measure.prioridad;
}

export function getCandidateMeasures(measuresData, selectedState) {
  return measuresData.measures
    .map((measure) => ({ measure, score: scoreMeasure(measure, selectedState) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || b.measure.prioridad - a.measure.prioridad)
    .map((entry) => entry.measure);
}

function maxPerCategoryByIntensity(intensity) {
  if (intensity === "baja") {
    return 3;
  }
  if (intensity === "alta") {
    return 8;
  }
  return 5;
}

export function recommendMeasureIds(measuresData, selectedState, intensity = "media") {
  const maxPerCategory = maxPerCategoryByIntensity(intensity);
  const selected = [];
  const counts = Object.fromEntries(SECTION_IDS.map((id) => [id, 0]));

  getCandidateMeasures(measuresData, selectedState).forEach((measure) => {
    if (counts[measure.categoria] >= maxPerCategory) {
      return;
    }

    selected.push(measure.id);
    counts[measure.categoria] += 1;
  });

  return selected;
}

export function generateSections(measuresData, templates, selectedState) {
  const templateMap = getTemplateSectionMap(templates);

  return SECTION_IDS.reduce((acc, sectionId) => {
    const templateSection = templateMap[sectionId] ?? { intro: "", closing: "" };
    const allLines = unique(sectionLinesFromSelectedMeasures(measuresData, selectedState.measureIds, sectionId));
    const sectionItems = buildSectionItems(templateSection, allLines);

    acc[sectionId] = toNumberedList(sectionItems);
    return acc;
  }, {});
}
