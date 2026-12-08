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

      <Head>
        <title>Career Hunter | AI 헤드헌터</title>

        <meta
          name="description"
          content="당신에게 맞는 기회, 먼저 찾아드립니다."
        />

        <link
          rel="icon"
          type="image/svg+xml"
          href="/icon.svg"
        />

        <link
          rel="shortcut icon"
          href="/icon.svg"
        />
      </Head>

      <Component {...pageProps} />

    </AuthProvider>
  );
}