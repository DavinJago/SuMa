import "./globals.css";
import sumaIcon from "../public/SuMa.png";

export const metadata = {
  title: "SuMa · Bank Sampah Digital",
  description: "Dashboard admin untuk memantau nasabah, transaksi sampah, dan saldo bank sampah.",
  icons: {
    icon: sumaIcon.src,
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
