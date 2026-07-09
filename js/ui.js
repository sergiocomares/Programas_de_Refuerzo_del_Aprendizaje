import { SECTION_IDS } from "./utils.js";

export function getDom() {
  return {
    intensitySelect: document.getElementById("intensitySelect"),
    profilesContainer: document.getElementById("profilesContainer"),
    generateBtn: document.getElementById("generateBtn"),
    clearBtn: document.getElementById("clearBtn"),
    copyAllBtn: document.getElementById("copyAllBtn"),
    copyButtons: document.querySelectorAll("[data-copy]"),
    toast: document.getElementById("toast")
  };
}

function createCheckItem(item, name, selectedValues) {
  const label = document.createElement("label");
  label.className = "chip";

  const input = document.createElement("input");
  input.type = "checkbox";
  input.name = name;
  input.value = item.id;
  input.checked = selectedValues.includes(item.id);

  const text = document.createElement("span");
  text.textContent = item.label ?? item.name;

  label.append(input, text);
  return label;
}

export function renderSelectors(dom, profilesData, initialState) {
  dom.intensitySelect.value = initialState.intensity;

  dom.profilesContainer.innerHTML = "";
  profilesData.profiles.forEach((profile) => {
    dom.profilesContainer.append(createCheckItem(profile, "profiles", initialState.profileIds));
  });
}

function checkedValues(container, inputName) {
  return [...container.querySelectorAll(`input[name="${inputName}"]:checked`)].map((el) => el.value);
}

export function getSelectedState(dom) {
  return {
    intensity: dom.intensitySelect.value,
    profileIds: checkedValues(dom.profilesContainer, "profiles")
  };
}

export function setSectionOutputs(outputs) {
  SECTION_IDS.forEach((sectionId) => {
    const target = document.getElementById(`out-${sectionId}`);
    if (target) {
      target.value = outputs[sectionId] ?? "";
    }
  });
}

export function getSectionText(sectionId) {
  const target = document.getElementById(`out-${sectionId}`);
  return target ? target.value.trim() : "";
}

export function getAllSectionText() {
  return SECTION_IDS
    .map((sectionId) => getSectionText(sectionId))
    .filter(Boolean)
    .join("\n\n");
}

export function clearSectionOutputs() {
  SECTION_IDS.forEach((sectionId) => {
    const target = document.getElementById(`out-${sectionId}`);
    if (target) {
      target.value = "";
    }
  });
}

export function showToast(dom, text) {
  dom.toast.textContent = text;
  dom.toast.classList.add("visible");
  setTimeout(() => dom.toast.classList.remove("visible"), 1400);
}
