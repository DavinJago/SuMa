import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getMonthKg } from "@/services/dashboard";
import { isWhatsappConfigured } from "@/lib/whatsapp";
import ShellFrame from "./ShellFrame";

// Wraps every admin page: login check, sidebar, top bar.
export default async function Shell({ title, children }) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const monthKg = await getMonthKg();

  return (
    <ShellFrame title={title} userName="Bu Ima" monthKg={monthKg} waConnected={isWhatsappConfigured()}>
      {children}
    </ShellFrame>
  );
}
