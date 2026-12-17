import { jsPDF } from 'jspdf';

function ensurePageSpace(doc, requiredHeight) {
  const pageHeight = doc.internal.pageSize.getHeight();
  if (doc.lastY + requiredHeight > pageHeight - 48) {
    doc.addPage();
    doc.lastY = 48;
  }
}

function addSectionTitle(doc, title) {
  ensurePageSpace(doc, 32);
  doc.lastY += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(67, 56, 202);
  doc.text(title.toUpperCase(), 48, doc.lastY);
  doc.lastY += 6;
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.75);
  doc.line(48, doc.lastY, doc.internal.pageSize.getWidth() - 48, doc.lastY);
  doc.lastY += 14;
}

function addKeyValueRow(doc, label, value) {
  const maxWidth = doc.internal.pageSize.getWidth() - 96;
  const fullText = `${label}: ${value || 'Not available'}`;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const lines = doc.splitTextToSize(fullText, maxWidth);
  ensurePageSpace(doc, lines.length * 14 + 6);

  const labelPrefix = `${label}: `;
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(17, 24, 39);
  const labelWidth = doc.getTextWidth(labelPrefix);

  if (lines.length === 1 && labelWidth < maxWidth) {
    doc.text(labelPrefix, 48, doc.lastY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(55, 65, 81);
    doc.text(String(value || 'Not available'), 48 + labelWidth, doc.lastY);
    doc.lastY += 15;
  } else {
    doc.text(labelPrefix, 48, doc.lastY);
    doc.lastY += 13;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(55, 65, 81);
    const valLines = doc.splitTextToSize(String(value || 'Not available'), maxWidth);
    doc.text(valLines, 48, doc.lastY);
    doc.lastY += valLines.length * 13 + 4;
  }
}

function addParagraph(doc, text, color = [31, 41, 55]) {
  const maxWidth = doc.internal.pageSize.getWidth() - 96;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(...color);
  const lines = doc.splitTextToSize(String(text || ''), maxWidth);
  ensurePageSpace(doc, lines.length * 14 + 8);
  doc.text(lines, 48, doc.lastY);
  doc.lastY += lines.length * 14 + 4;
}

function detectImageFormat(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'JPEG';
  if (dataUrl.startsWith('data:image/png')) return 'PNG';
  return null;
}

/**
 * Generates a formatted HairVision AI PDF Blob directly in the browser.
 */
export async function generateAnalysisPdfBlob({ analysis, user }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setProperties({
    title: 'HairVision AI - Visual Hair & Scalp Report',
    author: 'HairVision AI',
  });

  // Header Banner
  doc.setFillColor(49, 46, 129);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.setTextColor(255, 255, 255);
  doc.text('HairVision AI', 48, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(199, 210, 254);
  doc.text('Visual Hair & Scalp Observation Report', 48, 60);

  doc.lastY = 104;

  // User & Session Details
  addSectionTitle(doc, 'User & Session Details');
  addKeyValueRow(doc, 'Name', user?.name || 'HairVision User');
  addKeyValueRow(doc, 'Email', user?.email || 'N/A');
  addKeyValueRow(
    doc,
    'Analysis Date',
    new Date(analysis.analysisDate).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
  );
  addKeyValueRow(doc, 'AI Model', analysis.modelName);
  addKeyValueRow(doc, 'Confidence Level', analysis.confidence);

  // Uploaded Photograph (if JPEG/PNG data URL)
  const imgFormat = detectImageFormat(analysis.imageUrl);
  if (imgFormat) {
    addSectionTitle(doc, 'Uploaded Photograph');
    try {
      ensurePageSpace(doc, 165);
      doc.addImage(analysis.imageUrl, imgFormat, 48, doc.lastY, 180, 140, undefined, 'FAST');
      doc.lastY += 154;
    } catch {
      addParagraph(doc, 'Image format could not be embedded directly in PDF.', [107, 114, 128]);
    }
  }

  // Visual Observations
  addSectionTitle(doc, 'Visual Observations');
  addKeyValueRow(
    doc,
    'Hair Health Visual Score',
    analysis.hairHealthScore !== null && analysis.hairHealthScore !== undefined
      ? `${analysis.hairHealthScore} / 100 (visual estimate)`
      : 'Unavailable (unclear image)'
  );
  addKeyValueRow(doc, 'Hair Density Estimate', analysis.hairDensity);
  addKeyValueRow(doc, 'Hair Thickness Estimate', analysis.hairThickness);
  addKeyValueRow(doc, 'Hair Texture', analysis.hairTexture);
  addKeyValueRow(doc, 'Scalp Appearance', analysis.scalpAppearance);
  addKeyValueRow(doc, 'Hairline Assessment', analysis.hairlineAssessment);

  // Visible Dryness & Damage Indicators
  addSectionTitle(doc, 'Visible Dryness & Damage Indicators');
  if (analysis.damageIndicators?.length) {
    analysis.damageIndicators.forEach((item) => {
      addParagraph(doc, `• ${item}`, [55, 65, 81]);
    });
  } else {
    addParagraph(doc, 'No notable damage indicators observed in the photograph.', [55, 65, 81]);
  }

  // AI Summary
  addSectionTitle(doc, 'AI Summary');
  addParagraph(doc, analysis.aiSummary, [31, 41, 55]);

  // Recommendations
  addSectionTitle(doc, 'General Hair-Care Recommendations');
  if (analysis.recommendations?.length) {
    analysis.recommendations.forEach((rec, idx) => {
      addParagraph(doc, `${idx + 1}. ${rec}`, [55, 65, 81]);
    });
  }

  // Medical Disclaimer
  ensurePageSpace(doc, 80);
  doc.lastY += 10;
  doc.setFillColor(245, 243, 255);
  doc.rect(48, doc.lastY, pageWidth - 96, 66, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(76, 29, 149);
  doc.text('MEDICAL DISCLAIMER', 60, doc.lastY + 18);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(55, 65, 81);
  const disclaimerLines = doc.splitTextToSize(
    'HairVision AI provides visual observations and general hair-care suggestions only. This report does not constitute a medical diagnosis, clinical measurement, or medical advice, and does not prove hair loss or scalp disease. Consult a board-certified dermatologist for medical concerns.',
    pageWidth - 120
  );
  doc.text(disclaimerLines, 60, doc.lastY + 32);

  return doc.output('blob');
}
