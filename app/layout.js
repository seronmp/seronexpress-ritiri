import './globals.css';
export const metadata = { title: 'Seron Express – Paketabholung', robots: { index: false, follow: false } };
export default function RootLayout({ children }) {
  return <html lang="de"><body><main>{children}</main></body></html>;
}
