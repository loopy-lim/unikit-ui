import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SiteBrand } from "./brand";

export const UNIKIT_GITHUB_URL = "https://github.com/loopy-lim/unikit-ui";
export const UNIKIT_PORTAL_URL = "https://unikit.ll3.kr/";
export const UNIKIT_ENGINE_URL = "https://unikit.ll3.kr/engine";
export const UNIKIT_ENGINE_DOCS_URL = "https://unikit.ll3.kr/docs?topic=engine";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="ui-container">
        <div className="site-footer-grid">
          <div className="site-footer-brand">
            <SiteBrand markSize={24} wordmarkClassName="text-base" />
            <p>
              React(웹)와 React Native에서 같은 API와 25종 디자인 토큰을 공유하는
              컴포넌트 라이브러리예요.
            </p>
          </div>
          <div className="site-footer-col">
            <h3>문서</h3>
            <ul>
              <li>
                <Link href="/docs" className="site-focusable">
                  시작·작업별 안내
                </Link>
              </li>
              <li>
                <Link href="/docs#install" className="site-focusable">
                  설치 (npm · shadcn CLI)
                </Link>
              </li>
              <li>
                <Link href="/docs#setup" className="site-focusable">
                  스타일·토큰 설정
                </Link>
              </li>
              <li>
                <Link href="/docs#parity" className="site-focusable">
                  호환 범위와 검증
                </Link>
              </li>
            </ul>
          </div>
          <div className="site-footer-col">
            <h3>탐색</h3>
            <ul>
              <li>
                <Link href="/components" className="site-focusable">
                  컴포넌트 62종
                </Link>
              </li>
              <li>
                <Link href="/blocks" className="site-focusable">
                  화면 블록
                </Link>
              </li>
              <li>
                <Link href="/a2ui" className="site-focusable">
                  A2UI 렌더러 데모
                </Link>
              </li>
              <li>
                <a
                  href="/r/registry.json"
                  target="_blank"
                  rel="noreferrer"
                  className="site-focusable"
                >
                  레지스트리 JSON <ArrowUpRight size={13} aria-hidden />
                </a>
              </li>
            </ul>
          </div>
          <div className="site-footer-col">
            <h3>UniKit 제품군</h3>
            <ul>
              <li>
                <a
                  href={UNIKIT_PORTAL_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="site-focusable"
                >
                  UniKit 포털 <ArrowUpRight size={13} aria-hidden />
                </a>
              </li>
              <li>
                <a
                  href={UNIKIT_ENGINE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="site-focusable"
                >
                  UniKit Engine (독립 런타임) <ArrowUpRight size={13} aria-hidden />
                </a>
              </li>
              <li>
                <a
                  href={UNIKIT_ENGINE_DOCS_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="site-focusable"
                >
                  Engine 문서 <ArrowUpRight size={13} aria-hidden />
                </a>
              </li>
              <li>
                <a
                  href={UNIKIT_GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="site-focusable"
                >
                  GitHub <ArrowUpRight size={13} aria-hidden />
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="site-footer-base">
          <span>@unikit-bridge/ui · UI 62종 · 레지스트리 71 아이템</span>
          <span>
            UniKit Engine은 기존 bare RN 앱용 macOS·Linux 비웹뷰 런타임(독립 제품)입니다.
          </span>
        </div>
      </div>
    </footer>
  );
}
