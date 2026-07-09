import { withAuth } from "next-auth/middleware";

export default withAuth({
  pages: {
    signIn: "/login",
  },
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/profile/:path*",
    "/feedback/:path*",
    "/feed/:path*",
    "/posts/:path*",
    "/groups/:path*",
  ],
};
