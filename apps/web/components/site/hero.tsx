import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import "./family.css";
import "./landing.css";
import "./playground.css";
import { UNIKIT_PORTAL_URL } from "./site-footer";

export function HeroHeader() {
  return (
    <div className="ui-hero-top">
      <div className="ui-hero-copy">
        <a
          href={UNIKIT_PORTAL_URL}
          target="_blank"
          rel="noreferrer"
          className="ui-eyebrow site-mono site-focusable"
        >
          <span>UniKit</span>
          <span className="ui-eyebrow-sep" aria-hidden>
            /
          </span>
          <span className="ui-eyebrow-meta">React · React Native</span>
        </a>
        <h1>
          한 import로 <em>웹과 모바일 UI.</em>
        </h1>
        <p>
          62종 컴포넌트와 25종 디자인 토큰을 한 소스로 쓰고, 웹과 React Native
          각 플랫폼에 맞게 렌더링해요.
        </p>
      </div>
      <div className="ui-hero-rail">
        <div className="ui-hero-actions">
          <Link href="/components" className="ui-btn-primary site-focusable">
            컴포넌트 62종 보기 <ArrowRight size={16} aria-hidden />
          </Link>
          <Link href="/docs" className="ui-btn-secondary site-focusable">
            <BookOpen size={15} aria-hidden />
            문서·설치 가이드
          </Link>
        </div>
        <div className="ui-facts" aria-label="핵심 사양">
          <div className="ui-fact">
            <strong>62종 UI · 71 레지스트리</strong>
            <span>shadcn new-york-v4 + EditorToolbar</span>
          </div>
          <div className="ui-fact">
            <strong>npm · shadcn CLI</strong>
            <span>패키지 설치 또는 소스 복사</span>
          </div>
          <div className="ui-fact">
            <strong>토큰 25종 · 프리셋 4종</strong>
            <span>라이트·다크 런타임 전환</span>
          </div>
        </div>
      </div>
    </div>
  );
}
