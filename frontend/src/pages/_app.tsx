import type { AppProps } from "next/app";
import Head from "next/head";

import { AuthProvider } from "@/components/AuthProvider";
import "@/app/globals.css";

export default function App({
  Component,
  pageProps,
}: AppProps) {
  return (
    <AuthProvider>

   
      <Component {...pageProps} />

    </AuthProvider>
  );
}