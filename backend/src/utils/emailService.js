import nodemailer from "nodemailer";
import PDFDocument from "pdfkit";
import { IntegrationSettings, SiteSettings } from "../models/SystemModels.js";
import { LOGO_PNG_BUFFER } from "./logoPng.js";

function formatBDT(amount) {
  const n = Number(amount || 0);
  return `৳${n.toLocaleString("en-IN")}`;
}

function formatPdfTk(amount) {
  const n = Number(amount || 0);
  return `Tk ${n.toLocaleString("en-IN")}`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function toAsciiSafe(str, fallback = "") {
  const clean = String(str ?? "").replace(/[^\x20-\x7E]/g, " ").replace(/\s+/g, " ").trim();
  return clean || fallback;
}

async function getSmtpConfig() {
  const integrations = await IntegrationSettings.findOne({ key: "singleton" }).lean();
  const cfg = integrations?.email || {};

  const enabled = cfg.enabled !== undefined ? !!cfg.enabled : true;
  const host = String(cfg.host || process.env.SMTP_HOST || "smtp.gmail.com").trim();
  const port = Number(cfg.port || process.env.SMTP_PORT || 465);
  const user = String(cfg.user || cfg.username || process.env.SMTP_USER || "").trim();
  const rawPass = String(cfg.pass || cfg.password || process.env.SMTP_PASS || "").trim();
  const pass = host.includes("gmail.com") ? rawPass.replace(/\s+/g, "") : rawPass;
  const fromName = String(cfg.fromName || process.env.SMTP_FROM_NAME || "Easy Bazar").trim();
  const fromEmail = String(
    host.includes("gmail.com")
      ? user
      : cfg.fromEmail || user || process.env.SMTP_FROM_EMAIL || ""
  ).trim();

  return { enabled, host, port, user, pass, fromName, fromEmail };
}

function createTransporter(smtp) {
  return nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.port === 465,
    auth: {
      user: smtp.user,
      pass: smtp.pass,
    },
    connectionTimeout: 6000,
    greetingTimeout: 6000,
    socketTimeout: 8000,
  });
}

export async function verifySmtpConnection() {
  const smtp = await getSmtpConfig();
  if (!smtp.host || !smtp.user || !smtp.pass) {
    throw new Error(
      "Please enter SMTP Server, SMTP Username (Gmail), and SMTP App Password, then click Save first."
    );
  }
  const transporter = createTransporter(smtp);
  await transporter.verify();
  return { ok: true, host: smtp.host, user: smtp.user };
}

/**
 * Generates a real 1-page branded PDF Invoice Buffer (opens natively in Gmail PDF viewer & avoids .html spam flags).
 */
export function buildInvoicePdfBuffer(order, settings) {
  return new Promise((resolve, reject) => {
    try {
      const doc = new PDFDocument({ size: "A5", margin: 28 });
      const chunks = [];
      doc.on("data", (c) => chunks.push(c));
      doc.on("end", () => resolve(Buffer.concat(chunks)));
      doc.on("error", reject);

      const siteName = toAsciiSafe(settings?.general?.siteName, "Easy Bazar");
      const helpline = toAsciiSafe(
        settings?.storeInfo?.phone || settings?.footer?.phone,
        "+880 1711-000000"
      );
      const storeAddress = toAsciiSafe(
        settings?.storeInfo?.address || settings?.footer?.address,
        "Dhanmondi, Dhaka, Bangladesh"
      );

      const totalAmount = Number(order.total || 0);
      const statusLower = String(order.paymentStatus || "").toLowerCase();
      const isFullPaid = statusLower === "paid";
      const isPartial = statusLower === "partial";
      const paidNow = isFullPaid
        ? totalAmount
        : Math.min(totalAmount, Math.max(0, Number(order.paidAmount || 0)));
      const dueAmount = isFullPaid ? 0 : Math.max(0, totalAmount - paidNow);

      const badgeText = isPartial
        ? "COD - ADVANCE PAID"
        : isFullPaid
        ? "ONLINE - PAID"
        : "CASH ON DELIVERY";

      const orderDate = new Date(order.createdAt || Date.now()).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });

      const pageW = doc.page.width;
      const contentW = pageW - 56;
      const left = 28;
      let y = 24;

      // Outer Card Border
      doc.roundedRect(left, y, contentW, doc.page.height - 48, 12).strokeColor("#CBD5E1").lineWidth(1).stroke();

      // Top Dark Header Bar
      doc.save();
      doc.roundedRect(left, y, contentW, 44, 12).fill("#0E1525");
      doc.rect(left, y + 30, contentW, 14).fill("#0E1525");
      doc.fillColor("#CBD5E1").font("Helvetica-Bold").fontSize(8.5).text("OFFICIAL INVOICE / RECEIPT", left + 16, y + 17);

      // White status pill on right
      const pillW = 112;
      doc.roundedRect(left + contentW - pillW - 14, y + 11, pillW, 22, 5).fill("#FFFFFF");
      doc
        .fillColor("#0E1525")
        .font("Helvetica-Bold")
        .fontSize(7.5)
        .text(badgeText, left + contentW - pillW - 14, y + 18, { width: pillW, align: "center" });
      doc.restore();

      y += 58;

      // Brand Row + Real Easy Bazar Logo + Order Number
      doc.image(LOGO_PNG_BUFFER, left + 16, y, { width: 30, height: 30 });

      doc.fillColor("#0F172A").font("Helvetica-Bold").fontSize(13).text(siteName, left + 54, y + 1);
      doc.fillColor("#64748B").font("Helvetica").fontSize(8.5).text(`Helpline: ${helpline}`, left + 54, y + 17);

      doc
        .fillColor("#64748B")
        .font("Helvetica-Bold")
        .fontSize(7.5)
        .text("ORDER", left + contentW - 130, y, { width: 114, align: "right" });
      doc
        .fillColor("#4F46E5")
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(`#${toAsciiSafe(order.orderNumber, "EB")}`, left + contentW - 130, y + 10, {
          width: 114,
          align: "right",
        });
      doc
        .fillColor("#64748B")
        .font("Helvetica")
        .fontSize(8)
        .text(orderDate, left + contentW - 130, y + 23, { width: 114, align: "right" });

      y += 42;
      doc.moveTo(left + 16, y).lineTo(left + contentW - 16, y).strokeColor("#E2E8F0").lineWidth(0.8).stroke();
      y += 12;

      // Customer / Delivery To Box
      doc.roundedRect(left + 16, y, contentW - 32, 62, 8).fillAndStroke("#F8FAFC", "#E2E8F0");
      doc
        .fillColor("#64748B")
        .font("Helvetica-Bold")
        .fontSize(7.5)
        .text("CUSTOMER / DELIVERY TO", left + 26, y + 9);
      doc
        .fillColor("#0F172A")
        .font("Helvetica-Bold")
        .fontSize(10)
        .text(toAsciiSafe(order.customerName, "Valued Customer"), left + 26, y + 21);
      doc
        .fillColor("#475569")
        .font("Helvetica")
        .fontSize(8.5)
        .text(
          `Mobile: ${toAsciiSafe(order.customerPhone, "-")}${
            order.customerEmail ? `  |  ${toAsciiSafe(order.customerEmail)}` : ""
          }`,
          left + 26,
          y + 35
        );
      doc
        .fillColor("#475569")
        .font("Helvetica")
        .fontSize(8.5)
        .text(
          `${toAsciiSafe(order.deliveryAddress, "Bangladesh")} (${toAsciiSafe(
            order.deliveryZone,
            ""
          )})`,
          left + 26,
          y + 47,
          { width: contentW - 52, lineBreak: false, ellipsis: true }
        );

      y += 74;

      // Items List Header
      doc.fillColor("#64748B").font("Helvetica-Bold").fontSize(8).text("ORDERED ITEMS", left + 16, y);
      doc
        .fillColor("#64748B")
        .font("Helvetica-Bold")
        .fontSize(8)
        .text("AMOUNT", left + contentW - 106, y, { width: 90, align: "right" });
      y += 14;
      doc.moveTo(left + 16, y).lineTo(left + contentW - 16, y).strokeColor("#E2E8F0").lineWidth(0.8).stroke();
      y += 8;

      const items = (order.items || []).slice(0, 8);
      for (const it of items) {
        const lineName = `${Number(it.qty || 1)}x ${toAsciiSafe(it.name, "Product")}${
          it.variant ? ` (${toAsciiSafe(it.variant)})` : ""
        }`;
        const lineAmt = formatPdfTk(it.subtotal || Number(it.qty || 1) * Number(it.unitPrice || 0));
        doc
          .fillColor("#1E293B")
          .font("Helvetica-Bold")
          .fontSize(9)
          .text(lineName, left + 16, y, { width: contentW - 120, lineBreak: false, ellipsis: true });
        doc
          .fillColor("#0F172A")
          .font("Helvetica-Bold")
          .fontSize(9)
          .text(lineAmt, left + contentW - 106, y, { width: 90, align: "right" });
        y += 17;
      }

      y += 6;

      // Totals Summary Box
      const hasDiscount = Number(order.discount || 0) > 0;
      const boxH = hasDiscount ? 108 : 94;
      doc.roundedRect(left + 16, y, contentW - 32, boxH, 9).lineWidth(1.2).strokeColor("#0F172A").stroke();

      let ty = y + 10;
      const drawRow = (label, val, color = "#475569", bold = false, size = 9) => {
        doc
          .fillColor(color)
          .font(bold ? "Helvetica-Bold" : "Helvetica")
          .fontSize(size)
          .text(label, left + 26, ty);
        doc
          .fillColor(color)
          .font("Helvetica-Bold")
          .fontSize(size)
          .text(val, left + contentW - 126, ty, { width: 100, align: "right" });
        ty += 15;
      };

      drawRow("Product Price", formatPdfTk(order.subtotal));
      drawRow(
        "Delivery Charge",
        Number(order.deliveryCharge || 0) === 0 ? "FREE" : formatPdfTk(order.deliveryCharge)
      );
      if (hasDiscount) {
        drawRow("Discount", `-${formatPdfTk(order.discount)}`, "#E11D48", true);
      }

      doc.moveTo(left + 26, ty - 2).lineTo(left + contentW - 26, ty - 2).strokeColor("#E2E8F0").lineWidth(0.8).stroke();
      ty += 3;
      drawRow("Total Order Bill", formatPdfTk(totalAmount), "#0F172A", true, 9.5);
      drawRow("Paid Amount", formatPdfTk(paidNow), "#047857", true, 9);

      doc.moveTo(left + 26, ty - 1).lineTo(left + contentW - 26, ty - 1).strokeColor("#CBD5E1").lineWidth(0.8).stroke();
      ty += 4;
      if (dueAmount > 0) {
        drawRow("DUE ON DELIVERY (COD)", formatPdfTk(dueAmount), "#B45309", true, 10.5);
      } else {
        drawRow("AMOUNT DUE", "Tk 0 (NO DUE)", "#047857", true, 10);
      }

      // Footer
      const fy = doc.page.height - 54;
      doc
        .fillColor("#64748B")
        .font("Helvetica")
        .fontSize(8)
        .text(`${siteName}  •  ${storeAddress}`, left + 16, fy, {
          width: contentW - 32,
          align: "center",
        });
      doc
        .fillColor("#94A3B8")
        .font("Helvetica")
        .fontSize(7.5)
        .text("Thank you for shopping with Easy Bazar!", left + 16, fy + 12, {
          width: contentW - 32,
          align: "center",
        });

      doc.end();
    } catch (err) {
      reject(err);
    }
  });
}

export function buildInvoiceHtml(order, settings, frontendBase) {
  const siteName = settings?.general?.siteName || "Easy Bazar";
  const helpline =
    settings?.storeInfo?.phone || settings?.footer?.phone || "+880 1711-000000";
  const storeAddress =
    settings?.storeInfo?.address || settings?.footer?.address || "Dhanmondi, Dhaka, Bangladesh";
  const footerNote =
    settings?.invoiceLabels?.footerNote || "Thank you for shopping with Easy Bazar!";

  const totalAmount = Number(order.total || 0);
  const statusLower = String(order.paymentStatus || "").toLowerCase();
  const isFullPaid = statusLower === "paid";
  const isPartial = statusLower === "partial";
  const paidNow = isFullPaid
    ? totalAmount
    : Math.min(totalAmount, Math.max(0, Number(order.paidAmount || 0)));
  const dueAmount = isFullPaid ? 0 : Math.max(0, totalAmount - paidNow);

  const badgeText = isPartial
    ? "COD • ADVANCE PAID"
    : isFullPaid
    ? "ONLINE • PAID"
    : "CASH ON DELIVERY";

  const orderDate = new Date(order.createdAt || Date.now()).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  const trackUrl = `${frontendBase}/track/order?orderNo=${encodeURIComponent(order.orderNumber)}`;

  const itemsRows = (order.items || [])
    .map(
      (it) => `
      <tr>
        <td style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:13px;color:#1e293b;font-weight:600;">
          ${Number(it.qty || 1)}x ${escapeHtml(it.name || "Product")}
          ${
            it.variant
              ? `<span style="color:#64748b;font-weight:400;font-size:12px;"> (${escapeHtml(
                  it.variant
                )})</span>`
              : ""
          }
        </td>
        <td align="right" style="padding:10px 0;border-bottom:1px solid #f1f5f9;font-size:13px;color:#0f172a;font-weight:700;white-space:nowrap;">
          ${formatBDT(it.subtotal || Number(it.qty || 1) * Number(it.unitPrice || 0))}
        </td>
      </tr>`
    )
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Order Confirmed #${escapeHtml(order.orderNumber)} — ${escapeHtml(siteName)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;border:1px solid #e2e8f0;overflow:hidden;">
    <tr>
      <td style="background:#0E1525;padding:18px 24px;color:#ffffff;">
        <table width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td width="48" valign="middle" style="padding-right:12px;">
              <img src="cid:eblogo" alt="${escapeHtml(siteName)}" width="42" height="42" style="display:block;border-radius:10px;border:0;" />
            </td>
            <td valign="middle">
              <div style="font-size:10.5px;font-weight:700;letter-spacing:0.08em;color:#94a3b8;text-transform:uppercase;">Order Confirmed • Invoice</div>
              <div style="font-size:19px;font-weight:800;color:#ffffff;margin-top:2px;">${escapeHtml(
                siteName
              )}</div>
            </td>
            <td align="right" valign="middle">
              <span style="display:inline-block;background:#ffffff;color:#0E1525;font-size:11px;font-weight:800;padding:5px 11px;border-radius:8px;letter-spacing:0.04em;">
                ${escapeHtml(badgeText)}
              </span>
            </td>
          </tr>
        </table>
      </td>
    </tr>

    <tr>
      <td style="padding:24px;">
        <p style="margin:0 0 6px;font-size:15px;font-weight:700;color:#0f172a;">
          Hello ${escapeHtml(order.customerName || "Valued Customer")},
        </p>
        <p style="margin:0 0 18px;font-size:13px;color:#475569;line-height:1.55;">
          Thank you for shopping at <strong>${escapeHtml(
            siteName
          )}</strong>! Your order <strong>#${escapeHtml(
    order.orderNumber
  )}</strong> is confirmed. We have also attached your official <strong>PDF Invoice</strong> to this email.
        </p>

        <table width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:18px;">
          <tr>
            <td style="font-size:12px;color:#475569;line-height:1.6;">
              <strong style="color:#0f172a;text-transform:uppercase;font-size:10.5px;letter-spacing:0.05em;">Delivery Details</strong><br/>
              <strong>Order ID:</strong> <span style="color:#4F46E5;font-weight:700;">#${escapeHtml(
                order.orderNumber
              )}</span> &nbsp;•&nbsp; <strong>Date:</strong> ${escapeHtml(orderDate)}<br/>
              <strong>Customer:</strong> ${escapeHtml(order.customerName)} (${escapeHtml(
    order.customerPhone
  )})<br/>
              <strong>Address:</strong> ${escapeHtml(order.deliveryAddress)} (${escapeHtml(
    order.deliveryZone || ""
  )})<br/>
              <strong>Payment Method:</strong> ${escapeHtml(order.paymentMethod || "COD")}
            </td>
          </tr>
        </table>

        <table width="100%" cellspacing="0" cellpadding="0" style="margin-bottom:16px;">
          <thead>
            <tr>
              <th align="left" style="padding-bottom:8px;border-bottom:2px solid #e2e8f0;font-size:11px;color:#64748b;text-transform:uppercase;">Item</th>
              <th align="right" style="padding-bottom:8px;border-bottom:2px solid #e2e8f0;font-size:11px;color:#64748b;text-transform:uppercase;">Amount</th>
            </tr>
          </thead>
          <tbody>
            ${itemsRows}
          </tbody>
        </table>

        <table width="100%" cellspacing="0" cellpadding="0" style="border:1.5px solid #0f172a;border-radius:12px;padding:14px;background:#ffffff;">
          <tr>
            <td style="padding:3px 0;font-size:12.5px;color:#475569;">Product Price</td>
            <td align="right" style="padding:3px 0;font-size:12.5px;font-weight:700;color:#0f172a;">${formatBDT(
              order.subtotal
            )}</td>
          </tr>
          <tr>
            <td style="padding:3px 0;font-size:12.5px;color:#475569;">Delivery Charge</td>
            <td align="right" style="padding:3px 0;font-size:12.5px;font-weight:700;color:#0f172a;">${
              Number(order.deliveryCharge || 0) === 0 ? "FREE" : formatBDT(order.deliveryCharge)
            }</td>
          </tr>
          ${
            Number(order.discount || 0) > 0
              ? `<tr>
                  <td style="padding:3px 0;font-size:12.5px;color:#e11d48;font-weight:600;">Discount</td>
                  <td align="right" style="padding:3px 0;font-size:12.5px;color:#e11d48;font-weight:700;">-${formatBDT(
                    order.discount
                  )}</td>
                </tr>`
              : ""
          }
          <tr>
            <td style="padding:8px 0 3px;border-top:1px solid #e2e8f0;font-size:13px;font-weight:700;color:#0f172a;">Total Order Bill</td>
            <td align="right" style="padding:8px 0 3px;border-top:1px solid #e2e8f0;font-size:13px;font-weight:800;color:#0f172a;">${formatBDT(
              totalAmount
            )}</td>
          </tr>
          <tr>
            <td style="padding:3px 0;font-size:12.5px;font-weight:700;color:#047857;">Paid Amount</td>
            <td align="right" style="padding:3px 0;font-size:12.5px;font-weight:800;color:#047857;">${formatBDT(
              paidNow
            )}</td>
          </tr>
          <tr>
            <td style="padding:8px 0 0;border-top:1px dashed #cbd5e1;font-size:14px;font-weight:800;color:${
              dueAmount > 0 ? "#b45309" : "#047857"
            };">
              ${dueAmount > 0 ? "DUE ON DELIVERY (COD)" : "AMOUNT DUE"}
            </td>
            <td align="right" style="padding:8px 0 0;border-top:1px dashed #cbd5e1;font-size:15px;font-weight:800;color:${
              dueAmount > 0 ? "#b45309" : "#047857"
            };">
              ${dueAmount > 0 ? formatBDT(dueAmount) : "৳0 (NO DUE)"}
            </td>
          </tr>
        </table>

        <div style="text-align:center;margin:22px 0 8px;">
          <a href="${trackUrl}" style="display:inline-block;background:#4F46E5;color:#ffffff;text-decoration:none;font-size:13px;font-weight:700;padding:11px 24px;border-radius:10px;">
            Track Order #${escapeHtml(order.orderNumber)}
          </a>
        </div>
      </td>
    </tr>

    <tr>
      <td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:14px 24px;text-align:center;font-size:11.5px;color:#64748b;line-height:1.5;">
        <strong style="color:#0f172a;">${escapeHtml(siteName)}</strong> • ${escapeHtml(
    storeAddress
  )}<br/>
        Helpline: ${escapeHtml(helpline)} • ${escapeHtml(footerNote)}
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendOrderConfirmationEmail(order) {
  try {
    const recipient = String(order?.customerEmail || "").trim().toLowerCase();
    if (!recipient || !recipient.includes("@")) {
      return { skipped: true, reason: "No customer email provided" };
    }

    const smtp = await getSmtpConfig();
    if (!smtp.enabled || !smtp.host || !smtp.user || !smtp.pass) {
      return { skipped: true, reason: "SMTP email integration not configured" };
    }

    const settings = await SiteSettings.findOne({ key: "singleton" }).lean();
    const siteName = settings?.general?.siteName || "Easy Bazar";
    const frontendBase = (process.env.FRONTEND_URL || "http://localhost:3000")
      .split(",")[0]
      .trim()
      .replace(/\/$/, "");

    const [html, pdfBuffer] = await Promise.all([
      Promise.resolve(buildInvoiceHtml(order, settings, frontendBase)),
      buildInvoicePdfBuffer(order, settings),
    ]);

    const totalAmount = Number(order.total || 0);
    const statusLower = String(order.paymentStatus || "").toLowerCase();
    const isFullPaid = statusLower === "paid";
    const paidNow = isFullPaid ? totalAmount : Number(order.paidAmount || 0);
    const dueAmount = isFullPaid ? 0 : Math.max(0, totalAmount - paidNow);

    const textSummary = [
      `Hello ${order.customerName || "Customer"},`,
      `Thank you for your order at ${siteName}!`,
      `Order ID: #${order.orderNumber}`,
      `Total Bill: Tk ${totalAmount} | Paid: Tk ${paidNow} | Due on Delivery: Tk ${dueAmount}`,
      `Track your order: ${frontendBase}/track/order?orderNo=${encodeURIComponent(order.orderNumber)}`,
    ].join("\n");

    const transporter = createTransporter(smtp);

    await transporter.sendMail({
      from: `"${smtp.fromName || siteName}" <${smtp.fromEmail || smtp.user}>`,
      replyTo: smtp.fromEmail || smtp.user,
      to: recipient,
      subject: `Order Confirmed #${order.orderNumber} - ${siteName}`,
      text: textSummary,
      html,
      attachments: [
        {
          filename: "logo.png",
          content: LOGO_PNG_BUFFER,
          cid: "eblogo",
          contentDisposition: "inline",
          contentType: "image/png",
        },
        {
          filename: `Invoice-${order.orderNumber}.pdf`,
          content: pdfBuffer,
          contentType: "application/pdf",
        },
      ],
    });

    console.log(`[Email] Sent order confirmation & PDF invoice for ${order.orderNumber} to ${recipient}`);
    return { sent: true };
  } catch (err) {
    console.error(`[Email Error] Failed sending invoice for ${order?.orderNumber}:`, err.message);
    return { sent: false, error: err.message };
  }
}
