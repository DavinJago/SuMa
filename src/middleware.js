import NextAuth from "next-auth";
import authConfig from "./auth.config";

// Every page needs a login, except the login page, Auth.js itself and the WhatsApp webhook
// (Meta calls the webhook, so it is protected by a signature instead).
export default NextAuth(authConfig).auth;

export const config = {
  matcher: ["/((?!api/auth|api/whatsapp|_next/static|_next/image|favicon.ico).*)"],
};
