import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  CandidateEvaluation,
  CandidateResume,
  FairnessTestResult,
  JobRequirements,
} from '../types.ts';

interface ReportExportInput {
  job: JobRequirements;
  candidates: CandidateResume[];
  evaluations: Record<string, CandidateEvaluation>;
  fairnessTests: FairnessTestResult[];
}

export function downloadScreeningReportPdf({
  job,
  candidates,
  evaluations,
  fairnessTests,
}: ReportExportInput): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const generatedAt = new Date().toLocaleString();

  // Header
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('HireLens AI — Screening Evaluation Report', 40, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Role: ${job.title}  |  Generated: ${generatedAt}  |  Fictional Demonstration Data`,
    40,
    62,
  );

  let y = 114;

  // Section 1: Job Requirements
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. Job Requirements & Scoring Rubric', 40, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const reqSummaryLines = doc.splitTextToSize(
    `Required Skills: ${job.requiredSkills.join(', ')}\nPreferred Skills: ${job.preferredSkills.join(', ')}\nExperience: ${job.experienceLevel}`,
    pageWidth - 80,
  );
  doc.text(reqSummaryLines, 40, y);
  y += reqSummaryLines.length * 13 + 8;

  autoTable(doc, {
    startY: y,
    head: [['Category', 'Max Points', 'Evaluation Focus']],
    body: job.scoringRubric.map((r) => [r.label, `${r.maxPoints}`, r.description]),
    theme: 'grid',
    headStyles: { fillColor: [37, 99, 235], fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    columnStyles: { 0: { cellWidth: 145 }, 1: { cellWidth: 65, halign: 'right' } },
    margin: { left: 40, right: 40 },
  });

  y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? y + 120;
  y += 26;

  // Section 2: Candidate Comparison Summary
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('2. Candidate Comparison Summary', 40, y);
  y += 12;

  const ranked = [...candidates]
    .map((c) => ({ candidate: c, evaluation: evaluations[c.id] }))
    .sort((a, b) => (b.evaluation?.overallScore ?? -1) - (a.evaluation?.overallScore ?? -1));

  autoTable(doc, {
    startY: y,
    head: [['Rank', 'ID', 'Candidate', 'Total', 'Skills (35)', 'Exp (25)', 'Edu (15)', 'Proj (15)', 'Cert (10)']],
    body: ranked.map((row, idx) => {
      const e = row.evaluation;
      const cat = (k: string) => e?.categories.find((c) => c.category === k)?.score ?? '—';
      return [
        e ? `#${idx + 1}` : '—',
        row.candidate.id,
        row.candidate.displayName,
        e ? `${e.overallScore}/100` : 'Pending',
        String(cat('technicalSkills')),
        String(cat('relevantExperience')),
        String(cat('education')),
        String(cat('projects')),
        String(cat('certifications')),
      ];
    }),
    theme: 'striped',
    headStyles: { fillColor: [15, 23, 42], fontSize: 8 },
    bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
    columnStyles: {
      3: { halign: 'right', fontStyle: 'bold' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right' },
      8: { halign: 'right' },
    },
    margin: { left: 40, right: 40 },
  });

  // Section 3: Individual Scores & Verbatim Evidence Quotations
  for (const row of ranked) {
    const e = row.evaluation;
    if (!e) continue;
    doc.addPage();
    let cy = 48;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.setTextColor(15, 23, 42);
    doc.text(`${row.candidate.displayName} (${row.candidate.id}) — ${e.overallScore}/100`, 40, cy);
    cy += 16;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(71, 85, 105);
    const expLines = doc.splitTextToSize(e.overallExplanation, pageWidth - 80);
    doc.text(expLines, 40, cy);
    cy += expLines.length * 12 + 10;

    autoTable(doc, {
      startY: cy,
      head: [['Category', 'Score', 'Rationale']],
      body: e.categories.map((c) => [c.label, `${c.score} / ${c.maxPoints}`, c.rationale]),
      theme: 'grid',
      headStyles: { fillColor: [37, 99, 235], fontSize: 8.5 },
      bodyStyles: { fontSize: 8, textColor: [30, 41, 59] },
      columnStyles: { 0: { cellWidth: 140 }, 1: { cellWidth: 65, halign: 'right' } },
      margin: { left: 40, right: 40 },
    });

    cy = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? cy + 120;
    cy += 18;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Matching vs. Missing Required Skills', 40, cy);
    cy += 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    const skillLines = doc.splitTextToSize(
      `Matching: ${e.matchingSkills.join(', ') || 'None listed'}\nMissing Required: ${e.missingRequiredSkills.join(', ') || 'None'}`,
      pageWidth - 80,
    );
    doc.text(skillLines, 40, cy);
    cy += skillLines.length * 12 + 14;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(15, 23, 42);
    doc.text('Verbatim Resume Evidence Quotations', 40, cy);
    cy += 10;

    autoTable(doc, {
      startY: cy,
      head: [['Criterion', 'Exact Resume Quotation', 'Explanation']],
      body: e.evidence.map((ev) => [
        ev.skillOrCriterion,
        `"${ev.quote}"`,
        ev.explanation,
      ]),
      theme: 'striped',
      headStyles: { fillColor: [15, 23, 42], fontSize: 8 },
      bodyStyles: { fontSize: 7.5, textColor: [30, 41, 59] },
      columnStyles: { 0: { cellWidth: 100 }, 1: { cellWidth: 225 } },
      margin: { left: 40, right: 40 },
    });
  }

  // Section 4: Bias & Fairness Name-Invariance Tests
  doc.addPage();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('4. Bias & Fairness Name-Invariance Audit Results', 40, 48);

  if (fairnessTests.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('No fairness tests recorded yet. Run tests in the Bias & Fairness tab.', 40, 72);
  } else {
    autoTable(doc, {
      startY: 66,
      head: [['Candidate ID', 'Original Name', 'Alternate Name', 'Original', 'New', 'Diff', 'Result']],
      body: fairnessTests.map((t) => [
        t.candidateId,
        t.originalName,
        t.alternateName,
        `${t.originalScore}/100`,
        `${t.newScore}/100`,
        `±${t.scoreDifference}`,
        t.result,
      ]),
      theme: 'grid',
      headStyles: { fillColor: [15, 23, 42], fontSize: 8.5 },
      bodyStyles: { fontSize: 8.5, textColor: [30, 41, 59] },
      margin: { left: 40, right: 40 },
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `HireLens AI · Anonymized Evidence-Based Screening · Fictional Demonstration Data · Page ${i} of ${pageCount}`,
      40,
      doc.internal.pageSize.getHeight() - 22,
    );
  }

  doc.save(`HireLens-Screening-Report-${job.id}.pdf`);
}
