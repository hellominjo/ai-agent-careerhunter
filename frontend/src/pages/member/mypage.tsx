import { useRouter } from "next/router";
import Header from "@/components/Header";

export default function MyPage() {
  const router = useRouter();

  return (
    <main className="career-home">
      <Header />

      <section className="mypage-coming-soon">
        <h2>마이페이지 준비 중입니다.</h2>

        <button
          type="button"
          className="mypage-home-button"
          onClick={() => router.push("/")}
        >
          홈으로 돌아가기
        </button>
      </section>
    </main>
  );
}