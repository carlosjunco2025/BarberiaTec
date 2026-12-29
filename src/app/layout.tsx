import Signals from "@/components/platform/Signals";
import { Register } from "@/components/Install";
import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  icons: { apple: "/bt-192.png", icon: "/bt-192.png" },
  applicationName: "BarberiaTec",
  openGraph: {
    title: "BarberiaTec · Agenda digital para barberías en Perú",
    description:
      "Reservas, caja y comisiones en una sola plataforma. Prueba 14 días sin tarjeta.",
    locale: "es_PE",
    type: "website",
  },
  title: "BarberiaTec · Reservas y gestión de barberías",
  description:
    "Agenda, ventas y comisiones para barberías. Crea tu página de reservas y prueba BarberiaTec durante 14 días.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Register />
        <Signals />
        {children}
      </body>
    </html>
  );
}
