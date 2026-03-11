import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { DashboardKpis } from '../api/client';
import type { MovementListItemDto } from '../api/client';

export function buildReportPdf(
  periodFrom: string,
  periodTo: string,
  kpis: DashboardKpis | null,
  movements: MovementListItemDto[]
): void {
  const doc = new jsPDF();
  let y = 20;

  doc.setFontSize(18);
  doc.text('Port Logistics — Rapport', 14, y);
  y += 10;

  doc.setFontSize(11);
  doc.text(`Période : ${periodFrom || '—'} au ${periodTo || '—'}`, 14, y);
  y += 6;
  doc.text(`Généré le : ${new Date().toLocaleString('fr-FR')}`, 14, y);
  y += 14;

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

  doc.save(`rapport-port-logistics-${periodFrom || 'all'}-${periodTo || 'all'}.pdf`);
}
