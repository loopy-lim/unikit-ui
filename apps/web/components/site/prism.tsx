import Image from "next/image";
import { ArrowRight, ArrowUpRight, Terminal } from "lucide-react";
import { PathArt } from "./path-art";
import { prismMotion } from "./prism-motion";
import "./prism.css";

const paths = [
  ["/components/button", "버튼", "크기와 스타일을 직접 바꿔 보세요."],
  ["/blocks", "화면 블록", "로그인과 대시보드 예제를 살펴보세요."],
  ["https://unikit.ll3.kr/docs?topic=api", "컴포넌트 API", "속성과 이벤트를 검색하세요."],
];

export function PrismHero() {
  return (
    <section className="prism-intro">
      <div className="prism-stage">
        <div>
          <div className="prism-links">
            <a href="https://github.com/loopy-lim/unikit-ui" className="site-mono">
              <Terminal size={17} aria-hidden />
              UniKit UI <ArrowUpRight size={14} aria-hidden />
            </a>
            <a href="https://unikit.ll3.kr/">UniKit Starter ↗</a>
          </div>
          <h1>
            웹과 모바일에
            <br />
            같은 컴포넌트.
          </h1>
          <p>
            React와 React Native에서 버튼과 입력란을 함께 쓰세요. 테마와 속성은 공유하고, 화면은 각 플랫폼에
            맞게 그립니다.
          </p>
          <div className="prism-actions">
            <a href="/components">
              컴포넌트 보기 <ArrowRight size={18} aria-hidden />
            </a>
            <a href="#install">설치 방법</a>
          </div>
        </div>
        <a className="prism-stack" href="#preview" aria-label="컴포넌트 직접 조작하기" {...prismMotion}>
          <span className="prism-object">
            <Image src="/prism/prism-base.webp" width={1200} height={1050} alt="" loading="eager" />
            <Image src="/prism/prism-core.webp" width={1200} height={1050} alt="" loading="eager" />
            <Image src="/prism/prism-core.webp" width={1200} height={1050} alt="" loading="eager" />
            <Image src="/prism/symbol.webp" width={300} height={300} alt="" loading="eager" />
          </span>
        </a>
      </div>
      <nav className="prism-paths" aria-label="주요 기능">
        {paths.map(([href, title, text], index) => (
          <a href={href} key={href}>
            <strong>
              {title}
              <ArrowUpRight size={16} aria-hidden />
            </strong>
            <span>{text}</span>
            <PathArt index={index} />
          </a>
        ))}
      </nav>
    </section>
  );
}
