import crypto from "node:crypto";

const GRAPH_URL = "https://graph.facebook.com";

// Which settings are filled in (never returns the secret values themselves).
export function whatsappStatus() {
  const env = process.env;
  return {
    accessToken: Boolean(env.WHATSAPP_ACCESS_TOKEN),
    phoneNumberId: Boolean(env.WHATSAPP_PHONE_NUMBER_ID),
    verifyToken: Boolean(env.WHATSAPP_VERIFY_TOKEN),
    appSecret: Boolean(env.WHATSAPP_APP_SECRET),
    template: Boolean(env.WHATSAPP_TEMPLATE_NAME),
  };
}

export function isWhatsappConfigured() {
  const status = whatsappStatus();
  return status.accessToken && status.phoneNumberId;
}

// 0812-3456-7890 -> 6281234567890
export function normalizePhone(input) {
  let digits = String(input ?? "").replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  else if (digits.startsWith("8")) digits = "62" + digits;
  return digits;
}

const oneLine = (text) => String(text).replace(/\s+/g, " ").trim();

// Sends a template message when WHATSAPP_TEMPLATE_NAME is set (works any time),
// otherwise a plain text message (only works inside the 24-hour customer service window).
// `params` are the template variables {{1}}, {{2}}, ... in order.
export async function sendWhatsapp({ to, text, params = [] }) {
  if (!isWhatsappConfigured()) return { ok: false, skipped: true, error: "WhatsApp belum dikonfigurasi." };

  const templateName = process.env.WHATSAPP_TEMPLATE_NAME;
  const body = templateName
    ? {
        messaging_product: "whatsapp",
        to,
        type: "template",
        template: {
          name: templateName,
          language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || "id" },
          components: [{ type: "body", parameters: params.map((p) => ({ type: "text", text: oneLine(p) })) }],
        },
      }
    : { messaging_product: "whatsapp", recipient_type: "individual", to, type: "text", text: { body: text } };

  try {
    const version = process.env.WHATSAPP_API_VERSION || "v23.0";
    const response = await fetch(`${GRAPH_URL}/${version}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}` },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const e = data.error ?? {};
      return { ok: false, error: `${e.message ?? "Permintaan ditolak oleh WhatsApp"}${e.code ? ` (kode ${e.code})` : ""}` };
    }
    return { ok: true, messageId: data.messages?.[0]?.id ?? null };
  } catch {
    return { ok: false, error: "Tidak bisa menghubungi server WhatsApp." };
  }
}

// Meta signs every webhook call: X-Hub-Signature-256 = "sha256=" + HMAC-SHA256(app secret, raw body)
export function verifySignature(rawBody, header) {
  const secret = process.env.WHATSAPP_APP_SECRET;
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(crypto.createHmac("sha256", secret).update(rawBody).digest("hex"));
  const given = Buffer.from(header.slice(7));
  return expected.length === given.length && crypto.timingSafeEqual(expected, given);
}
