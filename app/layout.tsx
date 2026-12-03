import "./globals.css";

export const metadata = {
  title: "냉장고 파먹기",
  description: "가진 재료로 만들 수 있는 레시피 추천",
};

// 모든 페이지를 감싸는 틀 (page.tsx 내용이 {children} 자리에 들어감)
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-gray-50">{children}</body>
    </html>
  );
}
