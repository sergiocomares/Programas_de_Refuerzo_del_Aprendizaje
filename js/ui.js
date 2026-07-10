import { SECTION_IDS } from "./utils.js?v=20260710b";

const TOOLTIP_ID = "profileTooltip";
const TOOLTIP_OFFSET = 14;

let activeTooltipAnchor = null;
let activeTooltipTarget = null;

function ensureProfileTooltip() {
  let tooltip = document.getElementById(TOOLTIP_ID);
  if (tooltip) {
    return tooltip;
  }

  tooltip = document.createElement("div");
  tooltip.id = TOOLTIP_ID;
  tooltip.className = "profile-tooltip";
  tooltip.setAttribute("role", "tooltip");
  tooltip.setAttribute("aria-hidden", "true");

  document.body.append(tooltip);

  window.addEventListener("scroll", () => {
    if (activeTooltipAnchor) {
      positionProfileTooltip(tooltip, activeTooltipAnchor);
    }
  }, { passive: true });

  window.addEventListener("resize", () => {
    if (activeTooltipAnchor) {
      positionProfileTooltip(tooltip, activeTooltipAnchor);
    }
  });

  return tooltip;
}

function buildTooltipContent(item) {
  const iconMarkup = item.icono
    ? `<span class="profile-tooltip__icon" aria-hidden="true">${item.icono}</span>`
    : "";

  return `
    <div class="profile-tooltip__header">
      ${iconMarkup}
      <div class="profile-tooltip__titles">
        <p class="profile-tooltip__abbr">${item.abreviatura ?? item.label ?? item.name}</p>
        <p class="profile-tooltip__name">${item.nombre ?? item.name ?? item.label ?? ""}</p>
      </div>
    </div>
    <p class="profile-tooltip__description">${item.descripcion ?? ""}</p>
  `;
}

function positionProfileTooltip(tooltip, anchor) {
  const rect = anchor.getBoundingClientRect();
  const tooltipRect = tooltip.getBoundingClientRect();
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  let left = rect.right + TOOLTIP_OFFSET;
  let top = rect.top + rect.height / 2 - tooltipRect.height / 2;

  if (left + tooltipRect.width > viewportWidth - 12) {
    left = rect.left - tooltipRect.width - TOOLTIP_OFFSET;
  }

  if (left < 12) {
    left = Math.min(viewportWidth - tooltipRect.width - 12, rect.left);
    top = rect.bottom + TOOLTIP_OFFSET;
  }

  if (top + tooltipRect.height > viewportHeight - 12) {
    top = viewportHeight - tooltipRect.height - 12;
  }

  if (top < 12) {
    top = 12;
  }

  tooltip.style.left = `${Math.max(12, left)}px`;
  tooltip.style.top = `${top}px`;
}

function showProfileTooltip(anchor, target, item) {
  const tooltip = ensureProfileTooltip();

  activeTooltipAnchor = anchor;
  activeTooltipTarget = target;
  tooltip.innerHTML = buildTooltipContent(item);
  tooltip.classList.add("visible");
  tooltip.setAttribute("aria-hidden", "false");
  target.setAttribute("aria-describedby", TOOLTIP_ID);

  positionProfileTooltip(tooltip, anchor);
}

function hideProfileTooltip(target) {
  const tooltip = document.getElementById(TOOLTIP_ID);
  if (!tooltip) {
    return;
  }

  tooltip.classList.remove("visible");
  tooltip.setAttribute("aria-hidden", "true");

  if (target) {
    target.removeAttribute("aria-describedby");
  }

  if (activeTooltipTarget && activeTooltipTarget !== target) {
    activeTooltipTarget.removeAttribute("aria-describedby");
  }

  activeTooltipAnchor = null;
  activeTooltipTarget = null;
}

export function getDom() {
  return {
    intensitySelect: document.getElementById("intensitySelect"),
    profilesContainer: document.getElementById("profilesContainer"),
    generateBtn: document.getElementById("generateBtn"),
    clearBtn: document.getElementById("clearBtn"),
    copyAllBtn: document.getElementById("copyAllBtn"),
    pdfBtn: document.getElementById("generatePdfBtn"),
    pdfBtnLabel: document.querySelector("[data-pdf-label]"),
    pdfBtnLoader: document.querySelector("[data-pdf-loader]"),
    copyButtons: document.querySelectorAll("[data-copy]"),
    studentNameInput: document.getElementById("studentNameInput"),
    courseSelect: document.getElementById("courseSelect"),
    groupInput: document.getElementById("groupInput"),
    subjectInput: document.getElementById("subjectInput"),
    teacherInput: document.getElementById("teacherInput"),
    dateInput: document.getElementById("dateInput"),
    toast: document.getElementById("toast")
  };
}

function currentDateValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const localDate = new Date(now.getTime() - offset * 60_000);
  return localDate.toISOString().slice(0, 10);
}

function buildStudentInfo(state) {
  const legacyTeacherName = "Sergio Jodral Estepa";

  return {
    studentName: state?.studentName ?? "",
    course: state?.course ?? "1º ESO",
    group: state?.group ?? "",
    subject: state?.subject ?? "",
    teacher: state?.teacher === legacyTeacherName ? "" : (state?.teacher ?? ""),
    date: state?.date ?? currentDateValue()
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
  text.textContent = item.label ?? item.abreviatura ?? item.name;

  const showTooltip = () => showProfileTooltip(label, input, item);
  const hideTooltip = () => hideProfileTooltip(input);

  label.addEventListener("mouseenter", showTooltip);
  label.addEventListener("mouseleave", hideTooltip);
  input.addEventListener("focus", showTooltip);
  input.addEventListener("blur", hideTooltip);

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

export function renderStudentInfo(dom, savedStudentInfo) {
  const studentInfo = buildStudentInfo(savedStudentInfo);

  dom.studentNameInput.value = studentInfo.studentName;
  dom.courseSelect.value = studentInfo.course;
  dom.groupInput.value = studentInfo.group;
  dom.subjectInput.value = studentInfo.subject;
  dom.teacherInput.value = studentInfo.teacher;
  dom.dateInput.value = studentInfo.date;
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

export function getStudentInfo(dom) {
  return {
    studentName: dom.studentNameInput.value.trim(),
    course: dom.courseSelect.value,
    group: dom.groupInput.value.trim(),
    subject: dom.subjectInput.value.trim(),
    teacher: dom.teacherInput.value.trim(),
    date: dom.dateInput.value || currentDateValue()
  };
}

export function getPersistedState(dom) {
  return {
    ...getSelectedState(dom),
    studentInfo: getStudentInfo(dom)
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

export function hasGeneratedOutputs() {
  return SECTION_IDS.some((sectionId) => Boolean(getSectionText(sectionId)));
}

export function setPdfButtonLoading(dom, isLoading) {
  dom.pdfBtn.disabled = isLoading;
  dom.pdfBtn.setAttribute("aria-busy", String(isLoading));
  dom.pdfBtnLabel.textContent = isLoading ? "Generando..." : "📄 Generar PDF";
  dom.pdfBtnLoader.hidden = !isLoading;
}

export function showToast(dom, text) {
  dom.toast.textContent = text;
  dom.toast.classList.add("visible");
  setTimeout(() => dom.toast.classList.remove("visible"), 1400);
}
