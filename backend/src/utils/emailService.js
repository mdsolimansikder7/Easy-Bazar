import nodemailer from "nodemailer";
import { IntegrationSettings, SiteSettings } from "../models/SystemModels.js";

function formatBDT(amount) {
  const n = Number(amount || 0);
  return `৳${n.toLocaleString("en-IN")}`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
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
  <title>Invoice #${escapeHtml(order.orderNumber)} — ${escapeHtml(siteName)}</title>
</head>
<body style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:'Segoe UI',Arial,sans-serif;color:#0f172a;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:18px;border:1px solid #e2e8f0;overflow:hidden;">
    <tr>
      <td style="background:#0E1525;padding:18px 24px;color:#ffffff;">
        <table width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td>
              <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#94a3b8;text-transform:uppercase;">Order Confirmed • Invoice</div>
              <div style="font-size:20px;font-weight:800;color:#ffffff;margin-top:3px;">${escapeHtml(
                siteName
              )}</div>
            </td>
            <td align="right">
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
          Assalamu Alaikum / Hello ${escapeHtml(order.customerName || "Valued Customer")},
        </p>
        <p style="margin:0 0 18px;font-size:13px;color:#475569;line-height:1.55;">
          Thank you for your order at <strong>${escapeHtml(
            siteName
          )}</strong>! Your order <strong>#${escapeHtml(
    order.orderNumber
  )}</strong> has been received and confirmed. Your official invoice is included below.
        </p>

        <table width="100%" cellspacing="0" cellpadding="0" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:18px;">
          <tr>
            <td style="font-size:12px;color:#475569;line-height:1.6;">
              <strong style="color:#0f172a;text-transform:uppercase;font-size:10.5px;letter-spacing:0.05em;">Invoice &amp; Delivery Details</strong><br/>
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
            Track Order #${escapeHtml(order.orderNumber)} →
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

    const html = buildInvoiceHtml(order, settings, frontendBase);
    const transporter = createTransporter(smtp);

    await transporter.sendMail({
      from: `"${smtp.fromName || siteName}" <${smtp.fromEmail || smtp.user}>`,
      to: recipient,
      subject: `Order Confirmed #${order.orderNumber} — Invoice from ${siteName}`,
      html,
      attachments: [
        {
          filename: `Invoice-${order.orderNumber}.html`,
          content: html,
          contentType: "text/html; charset=utf-8",
        },
      ],
    });

    console.log(`[Email] Sent order confirmation & invoice for ${order.orderNumber} to ${recipient}`);
    return { sent: true };
  } catch (err) {
    console.error(`[Email Error] Failed sending invoice for ${order?.orderNumber}:`, err.message);
    return { sent: false, error: err.message };
  }
}
