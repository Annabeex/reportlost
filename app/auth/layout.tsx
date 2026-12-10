// app/auth/layout.tsx — pages techniques de connexion : jamais dans Google.
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Confirming your email",
  robots: { index: false, follow: false },
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return children;
}
