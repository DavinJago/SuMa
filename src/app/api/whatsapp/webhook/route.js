import { prisma } from "@/lib/prisma";
import { verifySignature } from "@/lib/whatsapp";

// Meta calls this URL (1) once to verify it and (2) every time a message status changes.

// Step 1: verification handshake. Meta sends the verify token you typed in the dashboard.
export async function GET(request) {
  const params = new URL(request.url).searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;

  if (expected && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === expected) {
    return new Response(params.get("hub.challenge"), { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("Forbidden", { status: 403 });
}

// Statuses only move forward: accepted -> sent -> delivered -> read (they can arrive out of order).
const RANK = { accepted: 0, sent: 1, delivered: 2, read: 3 };

async function applyStatus(status) {
  if (!status?.id || !status.status) return;
  const row = await prisma.whatsappMessage.findUnique({ where: { waMessageId: status.id } });
  if (!row) return;

  if (status.status === "failed") {
    const e = status.errors?.[0];
    const error = e ? `${e.title ?? e.message ?? "Gagal dikirim"} (kode ${e.code})` : "Gagal dikirim";
    await prisma.whatsappMessage.update({ where: { id: row.id }, data: { status: "failed", error } });
  } else if ((RANK[status.status] ?? -1) > (RANK[row.status] ?? -1)) {
    await prisma.whatsappMessage.update({ where: { id: row.id }, data: { status: status.status } });
  }
}

// Step 2: status updates. The body is signed with your App Secret, so we check the signature first.
export async function POST(request) {
  const rawBody = await request.text();
  if (!verifySignature(rawBody, request.headers.get("x-hub-signature-256"))) {
    return new Response("Invalid signature", { status: 401 });
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      for (const status of change.value?.statuses ?? []) await applyStatus(status);
    }
  }
  return new Response("OK", { status: 200 });
}
