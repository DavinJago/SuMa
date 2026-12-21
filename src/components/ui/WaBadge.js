import Badge from "./Badge";

const LABELS = {
  accepted: ["Diproses", "amber"],
  sent: ["Terkirim", "amber"],
  delivered: ["Sampai", "green"],
  read: ["Dibaca", "green"],
  failed: ["Gagal", "red"],
};

// Shows the delivery status of one WhatsApp notification (the error text appears on hover).
export default function WaBadge({ message }) {
  if (!message) return <span className="text-slate-400">-</span>;
  const [label, tone] = LABELS[message.status] ?? [message.status, "slate"];
  return (
    <span title={message.error ?? undefined}>
      <Badge tone={tone}>{label}</Badge>
    </span>
  );
}
