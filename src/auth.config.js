// Edge-safe part of the Auth.js config (used by the middleware, no database here).
export default {
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const loggedIn = Boolean(auth?.user);
      if (nextUrl.pathname === "/login") {
        return loggedIn ? Response.redirect(new URL("/dashboard", nextUrl)) : true;
      }
      return loggedIn;
    },
  },
};
