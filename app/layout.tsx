import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Exam Seat Plan Generator",
  description: "Upload attendance sheets and generate room-wise seat plans.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        {children}
      </body>
    </html>
  );
}
