import { formatBDT, formatDate } from "@/lib/api";

export function printBrandedReceipt(
  order: any,
  storeSettings?: any,
  gatewayLabel?: string
) {
  if (typeof window === "undefined" || !order) return;

  const siteName = storeSettings?.general?.siteName || "Easy Bazar";
  const helpline =
    storeSettings?.storeInfo?.phone ||
    storeSettings?.footer?.phone ||
    "+880 1711-000000";
  const storeAddress =
    storeSettings?.storeInfo?.address ||
    storeSettings?.footer?.address ||
    "Dhanmondi, Dhaka, Bangladesh";
  const footerNote =
    storeSettings?.invoiceLabels?.footerNote ||
    "Thank you for shopping with Easy Bazar!";
  const origin = window.location.origin;

  const totalAmount = Number(order.total || 0);
  const statusLower = String(order.paymentStatus || "").toLowerCase();
  const isFullPaid = statusLower === "paid";
  const isPartial = statusLower === "partial";
  const paidNow = isFullPaid
    ? totalAmount
    : Math.min(totalAmount, Math.max(0, Number(order.paidAmount || 0)));
  const dueAmount = isFullPaid ? 0 : Math.max(0, totalAmount - paidNow);

  const badgeText = isPartial
    ? `COD • ADVANCE PAID`
    : isFullPaid
    ? `${gatewayLabel || "ONLINE"} • PAID`
    : "CASH ON DELIVERY";

  const itemsHtml = (order.items || [])
    .map(
      (it: any) => `
      <div class="item-row">
        <span class="item-name">${it.qty || 1}x ${escapeHtml(it.name || "Product")}${
        it.variant ? ` <small>(${escapeHtml(it.variant)})</small>` : ""
      }</span>
        <span class="item-price">${formatBDT(
          it.subtotal || (it.qty || 1) * (it.unitPrice || 0)
        )}</span>
      </div>
    `
    )
    .join("");

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Receipt #${escapeHtml(order.orderNumber || "")} — ${escapeHtml(siteName)}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    @page { size: auto; margin: 12mm; }
    body {
      font-family: 'Segoe UI', system-ui, -apple-system, sans-serif;
      background: #f1f5f9;
      color: #0f172a;
      display: flex;
      justify-content: center;
      padding: 20px;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .receipt {
      width: 100%;
      max-width: 420px;
      background: #ffffff;
      border-radius: 18px;
      border: 1px solid #cbd5e1;
      overflow: hidden;
      box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
    }
    .top-bar {
      background: #0E1525;
      color: #ffffff;
      padding: 14px 18px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .top-bar .label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: #cbd5e1;
    }
    .top-bar .pill {
      background: #ffffff;
      color: #0E1525;
      font-size: 11px;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: 7px;
      letter-spacing: 0.04em;
      text-transform: uppercase;
    }
    .body { padding: 18px; }
    .brand-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-bottom: 14px;
      border-bottom: 1px dashed #cbd5e1;
    }
    .brand-left { display: flex; align-items: center; gap: 10px; }
    .brand-logo {
      width: 38px;
      height: 38px;
      border-radius: 10px;
      object-fit: contain;
    }
    .brand-name { font-size: 16px; font-weight: 800; color: #0f172a; line-height: 1.2; }
    .brand-sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    .order-meta { text-align: right; }
    .order-meta .tag { font-size: 10px; color: #64748b; font-weight: 700; letter-spacing: 0.06em; }
    .order-meta .num { font-size: 14px; font-weight: 800; color: #4F46E5; }
    .order-meta .date { font-size: 10.5px; color: #64748b; margin-top: 2px; }
    .cust-box {
      margin-top: 14px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 12px 14px;
    }
    .cust-title {
      font-size: 10px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: #64748b;
      margin-bottom: 4px;
    }
    .cust-name { font-size: 13.5px; font-weight: 700; color: #0f172a; }
    .cust-info { font-size: 11.5px; color: #475569; margin-top: 2px; line-height: 1.45; }
    .items {
      margin-top: 14px;
      padding-bottom: 10px;
    }
    .item-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 10px;
      padding: 6px 0;
      font-size: 12.5px;
      border-bottom: 1px solid #f1f5f9;
    }
    .item-row:last-child { border-bottom: none; }
    .item-name { color: #1e293b; font-weight: 600; }
    .item-name small { color: #64748b; font-weight: 500; }
    .item-price { color: #0f172a; font-weight: 700; white-space: nowrap; }
    .totals-box {
      margin-top: 10px;
      border: 1.5px solid #0f172a;
      border-radius: 12px;
      padding: 12px 14px;
      background: #ffffff;
    }
    .t-row {
      display: flex;
      justify-content: space-between;
      font-size: 12px;
      color: #475569;
      padding: 3px 0;
    }
    .t-row.discount { color: #e11d48; font-weight: 600; }
    .t-row.grand {
      margin-top: 6px;
      padding-top: 8px;
      border-top: 1px solid #e2e8f0;
      font-size: 14.5px;
      font-weight: 800;
      color: #0f172a;
    }
    .paid-pill {
      display: inline-block;
      margin-left: 6px;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      background: #ecfdf5;
      color: #047857;
      border: 1px solid #a7f3d0;
      vertical-align: middle;
    }
    .due-pill {
      display: inline-block;
      margin-left: 6px;
      padding: 1px 7px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 800;
      background: #fffbeb;
      color: #b45309;
      border: 1px solid #fcd34d;
      vertical-align: middle;
    }
    .t-row.paid-row {
      color: #047857;
      font-weight: 700;
    }
    .t-row.due-row {
      margin-top: 6px;
      padding-top: 8px;
      border-top: 1.5px dashed #cbd5e1;
      font-size: 14.5px;
      font-weight: 800;
      color: #b45309;
    }
    .footer {
      margin-top: 14px;
      padding-top: 12px;
      border-top: 1px dashed #cbd5e1;
      text-align: center;
      font-size: 11px;
      color: #64748b;
      line-height: 1.5;
    }
    .footer strong { color: #0f172a; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .receipt { box-shadow: none; max-width: 100%; border: 1.5px solid #cbd5e1; }
    }
  </style>
</head>
<body>
  <div class="receipt">
    <div class="top-bar">
      <span class="label">PAYMENT RECEIPT</span>
      <span class="pill">${escapeHtml(badgeText)}</span>
    </div>
    <div class="body">
      <div class="brand-row">
        <div class="brand-left">
          <img src="${origin}/favicon.svg" alt="${escapeHtml(siteName)}" class="brand-logo" />
          <div>
            <div class="brand-name">${escapeHtml(siteName)}</div>
            <div class="brand-sub">Helpline: ${escapeHtml(helpline)}</div>
          </div>
        </div>
        <div class="order-meta">
          <div class="tag">ORDER</div>
          <div class="num">#${escapeHtml(order.orderNumber || "")}</div>
          <div class="date">${escapeHtml(formatDate(order.createdAt))}</div>
        </div>
      </div>

      <div class="cust-box">
        <div class="cust-title">Customer / Delivery To</div>
        <div class="cust-name">${escapeHtml(order.customerName || "Customer")}</div>
        <div class="cust-info">
          Mobile: ${escapeHtml(order.customerPhone || "—")}<br/>
          ${escapeHtml(order.deliveryAddress || "")}${
    order.deliveryZone ? ` (${escapeHtml(order.deliveryZone)})` : ""
  }
        </div>
      </div>

      <div class="items">${itemsHtml}</div>

      <div class="totals-box">
        <div class="t-row">
          <span>Product Price</span>
          <strong>${formatBDT(order.subtotal)}</strong>
        </div>
        <div class="t-row">
          <span>Delivery Charge</span>
          <strong>${order.deliveryCharge === 0 ? "Free" : formatBDT(order.deliveryCharge)}</strong>
        </div>
        ${
          Number(order.discount || 0) > 0
            ? `<div class="t-row discount"><span>Discount</span><span>-${formatBDT(
                order.discount
              )}</span></div>`
            : ""
        }
        <div class="t-row" style="margin-top:4px;padding-top:6px;border-top:1px solid #e2e8f0;font-weight:700;color:#0f172a;">
          <span>Total Order Bill</span>
          <strong>${formatBDT(totalAmount)}</strong>
        </div>
        <div class="t-row paid-row">
          <span>${isPartial ? `Advance Paid (${escapeHtml(gatewayLabel || "Online")})` : "Paid Amount"}${
    paidNow > 0 ? `<span class="paid-pill">PAID</span>` : ""
  }</span>
          <strong>${formatBDT(paidNow)}</strong>
        </div>
        ${
          dueAmount > 0
            ? `<div class="t-row due-row">
                <span>DUE ON DELIVERY (COD)<span class="due-pill">DUE</span></span>
                <span>${formatBDT(dueAmount)}</span>
              </div>`
            : `<div class="t-row grand">
                <span>AMOUNT DUE<span class="paid-pill">NO DUE</span></span>
                <span>৳0</span>
              </div>`
        }
      </div>

      <div class="footer">
        <div><strong>${escapeHtml(siteName)}</strong> • ${escapeHtml(storeAddress)}</div>
        <div>${escapeHtml(footerNote)}</div>
      </div>
    </div>
  </div>
  <script>
    window.onload = function() {
      setTimeout(function() { window.print(); }, 250);
    };
  </script>
</body>
</html>`;

  const w = window.open("", "_blank", "width=500,height=720");
  if (!w) {
    window.print();
    return;
  }
  w.document.open();
  w.document.write(html);
  w.document.close();
}

function escapeHtml(str: any): string {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
