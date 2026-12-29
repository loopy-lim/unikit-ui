import type { Metadata } from "next";
import { DocsHub } from "../../components/site/docs-hub";

export const metadata: Metadata = {
  title: "문서 · UniKit UI",
  description:
    "UniKit UI 설치(npm·shadcn CLI), Tailwind v4·Expo uniwind 설정, 패키지 진입점, 호환 범위와 UniKit Engine 안내",
};

export default function DocsPage() {
  return <DocsHub />;
}
