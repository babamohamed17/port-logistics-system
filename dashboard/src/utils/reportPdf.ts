import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DashboardKpis } from '../api/client';
import type { MovementListItemDto } from '../api/client';

export function buildReportPdf(
  periodFrom: string,
  periodTo: string,
  role: string,
  kpis: DashboardKpis | null,
  movements: MovementListItemDto[],
  weeklyTotal: number,
  monthlyTotal: number,
  weekVsLastWeekPct: number | null,
  monthVsLastMonthPct: number | null,
  throughputChartImageDataUrl?: string,
  comparisonChartImageDataUrl?: string
): void {
  const doc = new jsPDF();
  let y = 28;

  const drawHeaderFooter = () => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFillColor(16, 49, 92);
    doc.rect(0, 0, pageWidth, 14, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(10);
    doc.text('Port Logistics Platform', 14, 9.5);
    doc.setTextColor(100, 100, 100);
    doc.setFontSize(8);
    doc.text(`Generated ${new Date().toLocaleString('fr-FR')}`, 14, pageHeight - 6);
    doc.text(`Role: ${role || 'UNKNOWN'}`, pageWidth - 45, pageHeight - 6);
  };
  drawHeaderFooter();

  doc.setFontSize(18);
  doc.text('Port Logistics — Rapport', 14, y);
  y += 10;

  doc.setFontSize(11);
  doc.text(`Période : ${periodFrom || '—'} au ${periodTo || '—'}`, 14, y);
  y += 6;
  doc.text(`Généré le : ${new Date().toLocaleString('fr-FR')}`, 14, y);
  y += 14;

  doc.setFontSize(12);
  doc.text('Agrégats et comparatifs', 14, y);
  y += 8;
  doc.setFontSize(10);
  doc.text(`Total semaine courante: ${weeklyTotal} TEU`, 14, y);
  y += 6;
  doc.text(`Total mois courant: ${monthlyTotal} TEU`, 14, y);
  y += 6;
  doc.text(`Semaine vs semaine précédente: ${weekVsLastWeekPct == null ? '—' : `${weekVsLastWeekPct.toFixed(1)} %`}`, 14, y);
  y += 6;
  doc.text(`Mois vs mois précédent: ${monthVsLastMonthPct == null ? '—' : `${monthVsLastMonthPct.toFixed(1)} %`}`, 14, y);
  y += 12;

  if (kpis) {
    doc.setFontSize(12);
    doc.text('Résumé (KPIs)', 14, y);
    y += 8;
    doc.setFontSize(10);
    doc.text(`Conteneurs dans le terminal : ${kpis.containersInside?.count ?? '—'} (${kpis.containersInside?.teu ?? '—'} TEU)`, 14, y);
    y += 6;
    doc.text(`Taux d'occupation du parc : ${kpis.yardOccupancy?.occupancyRatePercent ?? '—'} %`, 14, y);
    y += 6;
    doc.text(`Temps de séjour moyen : ${kpis.averageDwellTime?.averageDwellTimeHours ?? '—'} h`, 14, y);
    y += 14;
  }

  doc.setFontSize(12);
  doc.text('Section spécifique au rôle', 14, y);
  y += 8;
  doc.setFontSize(10);
  if ((role || '').toUpperCase() === 'ADMIN') {
    doc.text('Inclut gouvernance, vue cross-client et suivi des politiques.', 14, y);
  } else if ((role || '').toUpperCase() === 'AGENT') {
    doc.text('Inclut opérations de terrain, exceptions et productivité.', 14, y);
  } else if ((role || '').toUpperCase() === 'CLIENT') {
    doc.text('Inclut visibilité client: mouvements, délais, requêtes.', 14, y);
  } else {
    doc.text('Section générique.', 14, y);
  }
  y += 12;

  doc.setFontSize(12);
  doc.text('Mouvements sur la période', 14, y);
  y += 8;

  const headers = ['Conteneur', 'Type', 'Statut', 'De', 'Vers', 'Navire', 'Terminé'];
  const rows = movements.map((m) => [
    m.containerNumber ?? '',
    m.movementType ?? '',
    m.status ?? '',
    m.fromSlotCode ?? '',
    m.toSlotCode ?? '',
    m.vesselName ?? '',
    m.completedAt ? new Date(m.completedAt).toLocaleString('fr-FR') : '',
  ]);

  autoTable(doc, {
    startY: y,
    head: [headers],
    body: rows,
    styles: { fontSize: 8 },
    headStyles: { fillColor: [66, 66, 66] },
    margin: { left: 14, right: 14 },
  });

  if (throughputChartImageDataUrl || comparisonChartImageDataUrl) {
    doc.addPage();
    drawHeaderFooter();
    let cy = 24;
    doc.setFontSize(13);
    doc.setTextColor(20, 20, 20);
    doc.text('Embedded charts', 14, cy);
    cy += 8;

    if (throughputChartImageDataUrl) {
      doc.setFontSize(10);
      doc.text('Daily throughput', 14, cy);
      cy += 4;
      doc.addImage(throughputChartImageDataUrl, 'PNG', 14, cy, 180, 85);
      cy += 92;
    }

    if (comparisonChartImageDataUrl) {
      doc.setFontSize(10);
      doc.text('Weekly/Monthly comparison', 14, cy);
      cy += 4;
      doc.addImage(comparisonChartImageDataUrl, 'PNG', 14, cy, 180, 70);
    }
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    drawHeaderFooter();
  }
  doc.save(`rapport-port-logistics-${periodFrom || 'all'}-${periodTo || 'all'}.pdf`);
}
