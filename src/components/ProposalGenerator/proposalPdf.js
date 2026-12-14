// Builds the client-facing PDF for a proposal.
// Layout and styling follow the original Proposal Generator (blue headings,
// wrapped fields, page footer). Line items show marked-up prices only, so the
// client never sees the labor/material breakdown or the markup.
import { jsPDF } from "jspdf";
import { proposalTotals } from "./proposalStore";

const BLUE = [27, 117, 187];
const DARK = [45, 45, 45];
const GRAY = [100, 100, 100];
const LIGHT = [225, 225, 225];

const money = n => Number(n || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });

export function generateProposalPdf(proposal) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const left = 20;
  const right = pageWidth - 20;
  const markup = Number(proposal.markup_pct) || 0;
  const totals = proposalTotals(proposal);
  const isChangeOrder = proposal.change_orders > 0;

  let y = 20;

  // Create a new page when content reaches the bottom
  const ensureSpace = (height = 10) => {
    if (y + height > pageHeight - 22) {
      doc.addPage();
      y = 20;
    }
  };

  const addSection = title => {
    ensureSpace(20);
    y += 5;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...BLUE);
    doc.text(title, left, y);
    y += 9;
  };

  // A label/value pair; long values wrap. Empty values are skipped.
  const addField = (label, value) => {
    if (!value) return;
    ensureSpace(14);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...DARK);
    doc.text(label, left, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(...GRAY);
    const lines = doc.splitTextToSize(String(value), right - left - 45);
    lines.forEach((line, i) => {
      if (i > 0) ensureSpace(6);
      doc.text(line, left + 45, y);
      y += 6;
    });
    y += 1;
  };

  // ── Heading ──
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.setTextColor(...BLUE);
  doc.text("ARISE HOME SERVICES LLC", left, y);
  y += 11;
  doc.setFontSize(15);
  doc.text(isChangeOrder ? `CHANGE ORDER #${proposal.change_orders}` : "RENOVATION PROPOSAL", left, y);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...GRAY);
  if (proposal.id) doc.text(`Proposal #${proposal.id}`, right, y - 11, { align: "right" });
  doc.text(`Date: ${proposal.quote_date || ""}`, right, y, { align: "right" });

  y += 6;
  doc.setDrawColor(...BLUE);
  doc.line(left, y, right, y);
  y += 6;

  if (isChangeOrder) {
    doc.setFontSize(10);
    doc.setTextColor(...DARK);
    const note = doc.splitTextToSize("This change order updates the previously agreed proposal. The services and total below replace the earlier version.", right - left);
    note.forEach(line => { doc.text(line, left, y); y += 5; });
    y += 2;
  }

  // ── Customer + project ──
  addSection("CUSTOMER INFORMATION");
  addField("Customer Name:", proposal.client_name);
  addField("Email:", proposal.client_email);
  addField("Phone:", proposal.client_phone);

  addSection("PROJECT INFORMATION");
  addField("Project:", proposal.project_title);
  addField("Address:", proposal.client_address);
  addField("Description:", proposal.description);

  // ── Services table ──
  addSection("RENOVATION SERVICES");
  const col = { service: left, qty: 122, unit: 128, price: 162, amount: right };

  const tableHeader = () => {
    doc.setFillColor(245, 245, 243);
    doc.rect(left, y - 5, right - left, 8, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...GRAY);
    doc.text("SERVICE", col.service + 2, y);
    doc.text("QTY", col.qty, y, { align: "right" });
    doc.text("UNIT", col.unit, y);
    doc.text("UNIT PRICE", col.price, y, { align: "right" });
    doc.text("AMOUNT", col.amount - 2, y, { align: "right" });
    y += 8;
  };
  tableHeader();

  for (const item of proposal.items || []) {
    const unitPrice = (Number(item.labor_cost) + Number(item.material_cost)) * (1 + markup / 100);
    const amount = unitPrice * Number(item.quantity);
    const nameLines = doc.splitTextToSize(item.name || "", col.qty - col.service - 22);
    const rowHeight = Math.max(1, nameLines.length) * 5 + 4;

    if (y + rowHeight > pageHeight - 22) {
      doc.addPage();
      y = 20;
      tableHeader();
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.setTextColor(...DARK);
    nameLines.forEach((line, i) => doc.text(line, col.service + 2, y + i * 5));
    if (item.category) {
      doc.setFontSize(8);
      doc.setTextColor(...GRAY);
      doc.text(item.category, col.service + 2, y + nameLines.length * 5 - 0.5);
    }
    doc.setFontSize(10);
    doc.setTextColor(...DARK);
    doc.text(String(Number(item.quantity)), col.qty, y, { align: "right" });
    doc.text(String(item.unit || ""), col.unit, y);
    doc.text(money(unitPrice), col.price, y, { align: "right" });
    doc.text(money(amount), col.amount - 2, y, { align: "right" });

    y += rowHeight + (item.category ? 2 : 0);
    doc.setDrawColor(...LIGHT);
    doc.line(left, y - 4, right, y - 4);
  }

  // ── Total ──
  ensureSpace(16);
  y += 4;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.setTextColor(...BLUE);
  doc.text("TOTAL", col.price, y, { align: "right" });
  doc.text(money(totals.total), col.amount - 2, y, { align: "right" });
  y += 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(...GRAY);
  doc.text("Prices include labor and materials.", col.amount - 2, y, { align: "right" });
  y += 8;

  // ── Acceptance ──
  addSection("ACCEPTANCE");
  doc.setFont("helvetica", "normal");
  doc.setFontSize(10);
  doc.setTextColor(...DARK);
  const accept = doc.splitTextToSize("By signing below, the customer accepts the services and total described in this document.", right - left);
  accept.forEach(line => { ensureSpace(6); doc.text(line, left, y); y += 5; });
  ensureSpace(24);
  y += 14;
  doc.setDrawColor(...DARK);
  doc.line(left, y, left + 95, y);
  doc.line(left + 110, y, right, y);
  y += 5;
  doc.setFontSize(9);
  doc.setTextColor(...GRAY);
  doc.text("Customer signature", left, y);
  doc.text("Date", left + 110, y);

  // Footer on every page
  const totalPages = doc.getNumberOfPages();
  for (let page = 1; page <= totalPages; page++) {
    doc.setPage(page);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...GRAY);
    doc.text("Arise Home Services LLC | Renovation Proposal", left, pageHeight - 12);
    doc.text(`Page ${page} of ${totalPages}`, right, pageHeight - 12, { align: "right" });
  }

  const safeName = (proposal.client_name || "Client").trim().replace(/[^a-z0-9_-]+/gi, "_");
  const suffix = isChangeOrder ? `_ChangeOrder${proposal.change_orders}` : "";
  doc.save(`Arise_Proposal_${safeName}${suffix}.pdf`);
}
