// Replace the top line in _app.tsx with this:
import '../styles/globals.css'; 
import type { AppProps } from 'next/app';

export default function App({ Component, pageProps }: AppProps) {
  return <Component {...pageProps} />;
}