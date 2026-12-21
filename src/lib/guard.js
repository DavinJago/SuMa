import { auth } from "@/auth";

export const SESSION_ERROR = { error: "Sesi berakhir. Silakan masuk kembali." };

export async function hasSession() {
  const session = await auth();
  return Boolean(session?.user);
}
