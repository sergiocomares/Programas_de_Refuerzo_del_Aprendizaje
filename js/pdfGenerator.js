import { SECTION_IDS, getSectionTitle } from "./utils.js?v=20260710b";

const PDF_TITLE = "PROGRAMA DE REFUERZO DEL APRENDIZAJE";
const PDF_SUBTITLE = "Informe generado mediante PRA Assistant";
const FOOTER_NOTE = "Documento generado mediante PRA Assistant.";
const PAGE_MARGIN = 18;
const FOOTER_HEIGHT = 18;

function getPdfApi() {
  const jsPDF = window.jspdf?.jsPDF;

  if (!jsPDF) {
    throw new Error("jsPDF no está disponible");
  }

  return jsPDF;
}

function formatDisplayDate(value) {
  if (!value) {
    return "";
  }

  const [year, month, day] = value.split("-");
  if (!year || !month || !day) {
    return value;
  }

  return `${day}/${month}/${year}`;
}

function sanitizeText(value) {
  return (value ?? "").trim();
}

function splitContentLines(content) {
  return String(content ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function ensurePageSpace(doc, cursorY, requiredHeight) {
  const pageHeight = doc.internal.pageSize.getHeight();

  if (cursorY + requiredHeight <= pageHeight - FOOTER_HEIGHT) {
    return cursorY;
  }

  doc.addPage();
  return PAGE_MARGIN;
}

function drawWrappedText(doc, lines, x, y, maxWidth, lineHeight) {
  let cursorY = y;

  lines.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, maxWidth);
    doc.text(wrapped, x, cursorY);
    cursorY += wrapped.length * lineHeight;
  });

  return cursorY;
}

export function buildHeader(doc) {
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  doc.text(PDF_TITLE, pageWidth / 2, PAGE_MARGIN, { align: "center" });

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);
  doc.setTextColor(90, 90, 90);
  doc.text(PDF_SUBTITLE, pageWidth / 2, PAGE_MARGIN + 8, { align: "center" });
  doc.setTextColor(31, 26, 22);

  return PAGE_MARGIN + 18;
}

export function buildStudentInfo(doc, studentInfo, startY) {
  const pageWidth = doc.internal.pageSize.getWidth();
  const boxWidth = pageWidth - PAGE_MARGIN * 2;
  const rowHeight = 8;
  const labelWidth = 32;
  const rows = [
    ["Nombre", sanitizeText(studentInfo.studentName)],
    ["Curso", sanitizeText(studentInfo.course)],
    ["Grupo", sanitizeText(studentInfo.group)],
    ["Materia", sanitizeText(studentInfo.subject)],
    ["Docente", sanitizeText(studentInfo.teacher)],
    ["Fecha", formatDisplayDate(studentInfo.date)]
  ];

  let cursorY = ensurePageSpace(doc, startY, rows.length * rowHeight + 10);

  doc.setDrawColor(216, 205, 192);
  doc.roundedRect(PAGE_MARGIN, cursorY, boxWidth, rows.length * rowHeight + 6, 4, 4);
  cursorY += 7;

  rows.forEach(([label, value]) => {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10.5);
    doc.text(`${label}:`, PAGE_MARGIN + 6, cursorY);
    doc.setFont("helvetica", "normal");
    doc.text(value || "", PAGE_MARGIN + 6 + labelWidth, cursorY);
    cursorY += rowHeight;
  });

  return cursorY + 4;
}

export function buildSection(doc, sectionNumber, title, content, startY) {
  const contentLines = splitContentLines(content);
  const maxWidth = doc.internal.pageSize.getWidth() - PAGE_MARGIN * 2;
  const estimatedHeight = 16 + Math.max(contentLines.length, 1) * 6;
  let cursorY = ensurePageSpace(doc, startY, estimatedHeight);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(12);
  doc.text(`${sectionNumber}. ${title}`, PAGE_MARGIN, cursorY);
  cursorY += 8;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10.5);

  if (contentLines.length === 0) {
    return cursorY + 6;
  }

  contentLines.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, maxWidth);
    cursorY = ensurePageSpace(doc, cursorY, wrapped.length * 5 + 2);
    doc.text(wrapped, PAGE_MARGIN, cursorY);
    cursorY += wrapped.length * 5 + 1;
  });

  return cursorY + 4;
}

export function buildFooter(doc, generatedAt) {
  const totalPages = doc.internal.getNumberOfPages();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const footerDate = formatDisplayDate(generatedAt);

  for (let pageNumber = 1; pageNumber <= totalPages; pageNumber += 1) {
    doc.setPage(pageNumber);
    doc.setDrawColor(216, 205, 192);
    doc.line(PAGE_MARGIN, pageHeight - FOOTER_HEIGHT, pageWidth - PAGE_MARGIN, pageHeight - FOOTER_HEIGHT);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(90, 90, 90);
    doc.text(FOOTER_NOTE, PAGE_MARGIN, pageHeight - 10);
    doc.text(`Fecha de generación: ${footerDate}`, PAGE_MARGIN, pageHeight - 5);
    doc.text(`Página ${pageNumber} de ${totalPages}`, pageWidth - PAGE_MARGIN, pageHeight - 5, {
      align: "right"
    });
  }

  doc.setTextColor(31, 26, 22);
}

export function formatFileName(studentName) {
  const normalized = sanitizeText(studentName)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9\s-]/g, " ")
    .trim();

  if (!normalized) {
    return "PRA_SinNombre.pdf";
  }

  const parts = normalized.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return `PRA_${parts[0]}.pdf`;
  }

  const [name, ...surnames] = parts;
  const baseName = [...surnames, name].join("_").replace(/_+/g, "_");
  return `PRA_${baseName}.pdf`;
}

export async function generatePDF({ studentInfo, sections }) {
  const JsPdf = getPdfApi();
  const doc = new JsPdf({ unit: "mm", format: "a4" });
  const generatedAt = new Date().toISOString().slice(0, 10);

  let cursorY = buildHeader(doc);
  cursorY = buildStudentInfo(doc, studentInfo, cursorY);

  SECTION_IDS.forEach((sectionId, index) => {
    cursorY = buildSection(doc, index + 1, getSectionTitle(sectionId), sections[sectionId], cursorY);
  });

  buildFooter(doc, generatedAt);
  doc.save(formatFileName(studentInfo.studentName));
}