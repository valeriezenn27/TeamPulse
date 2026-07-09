import type { Metadata } from "next";
import "./globals.css";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import Providers from "@/components/Providers";
import Navbar from "@/components/Navbar";
import { ORG_NAME } from "@/lib/config";

export const metadata: Metadata = {
  title: `TeamPulse | ${ORG_NAME}`,
  description: `Internal feedback and community platform for ${ORG_NAME}.`,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const session = await getServerSession(authOptions);

  return (
    <html lang="en">
      <body>
        <Providers session={session}>
          <Navbar />
          <main className={session?.user ? "pl-48 md:pl-56" : ""}>
            <div className="mx-auto max-w-4xl px-4 py-8">{children}</div>
          </main>
        </Providers>
      </body>
    </html>
  );
}
