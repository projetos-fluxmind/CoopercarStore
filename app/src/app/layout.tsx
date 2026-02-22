import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pneus & Cia — Sistema de Gestão Multi-Lojas",
  description: "Sistema de gestão de estoque e vendas para rede de pneus e acessórios automotivos",
};

import { ToastProvider } from "@/components/Toast";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
