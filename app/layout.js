import './globals.css';
export const metadata = { title: 'Seron Express – Ritiro pacchi', robots: { index: false, follow: false } };
export default function RootLayout({ children }) {
  return <html lang="it"><body><main>{children}</main></body></html>;
}
