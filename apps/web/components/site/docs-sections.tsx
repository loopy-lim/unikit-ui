"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";
import {
  UNIKIT_ENGINE_DOCS_URL,
  UNIKIT_ENGINE_URL,
  UNIKIT_GITHUB_URL,
} from "./site-footer";

export type Pm = "bun" | "npm" | "pnpm";

export const SECTION_LINKS = [
  { href: "#start", label: "작업별 빠른 선택" },
  { href: "#install", label: "설치 (npm · CLI)" },
  { href: "#setup", label: "스타일·토큰 설정" },
  { href: "#entries", label: "패키지 진입점 · MCP" },
  { href: "#parity", label: "호환 범위와 검증" },
  { href: "#engine", label: "UniKit Engine 구분" },
] as const;

const ENTRY_ROWS = [
  {
    entry: "@unikit-bridge/ui/core",
    role: "기본 UI 61종(react-hook-form 미의존)",
    notes: "대부분의 웹·RN 화면에서 권장하는 기본 진입점이에요.",
  },
  {
    entry: "@unikit-bridge/ui/form",
    role: "Form 컴포넌트 묶음",
    notes: "react-hook-form을 설치한 앱에서 선택적으로 가져와요.",
  },
  {
    entry: "@unikit-bridge/ui/chart",
    role: "선언형 차트 · 프리미티브",
    notes: "네이티브는 react-native-svg peer가 필요해요.",
  },
  {
    entry: "@unikit-bridge/ui/editor",
    role: "MarkdownEditor 엔진 (npm 전용)",
    notes: "웹은 @tiptap/* 직접 구동, RN은 번들 WebView(react-native-webview).",
  },
  {
    entry: "@unikit-bridge/ui/motion",
    role: "Reanimated 4 CSS 모션 런타임",
    notes: "unikit-motion-css CLI와 함께 써요. 미설치 시 RN Animated 폴백.",
  },
  {
    entry: "@unikit-bridge/ui/behaviors",
    role: "오버레이·메뉴 훅 및 UI SDK 브리지",
    notes: "하위 /behaviors/ui-sdk* 및 /overlay-position 포함(@ui-sdk/core 선택).",
  },
  {
    entry: "@unikit-bridge/ui/a2ui",
    role: "A2UI v1.0 렌더러 (+ /a2ui/optional)",
    notes: "에이전트 메시지를 62종 컴포넌트로 렌더해요. /a2ui 데모 참고.",
  },
] as const;

const REPO_DOCS = [
  {
    title: "docs/README.md",
    href: `${UNIKIT_GITHUB_URL}/blob/main/docs/README.md`,
    summary: "사람용 문서 전체 진입표와 작업별 안내",
  },
  {
    title: "docs/install.md (한국어) · install.en.md",
    href: `${UNIKIT_GITHUB_URL}/blob/main/docs/install.md`,
    summary: "npm·shadcn CLI·Tailwind v4·Expo uniwind 상세 절차",
  },
  {
    title: "docs/components.md",
    href: `${UNIKIT_GITHUB_URL}/blob/main/docs/components.md`,
    summary: "62종 Props·변형·접근성 규칙 및 이중 지정 설명",
  },
  {
    title: "docs/parity.md",
    href: `${UNIKIT_GITHUB_URL}/blob/main/docs/parity.md`,
    summary: "shadcn new-york-v4 61종 대비 대체·미지원·검증 근거",
  },
  {
    title: "docs/expo-go.md · docs/spacing.md",
    href: `${UNIKIT_GITHUB_URL}/blob/main/docs/expo-go.md`,
    summary: "스마트폰 실물 기기 확인 절차와 4/8px 간격 시스템",
  },
] as const;

export function addCmd(pm: Pm, pkgs: string) {
  if (pm === "npm") return `npm install ${pkgs}`;
  if (pm === "pnpm") return `pnpm add ${pkgs}`;
  return `bun add ${pkgs}`;
}

export function dlxCmd(pm: Pm, args: string) {
  if (pm === "npm") return `npx ${args}`;
  if (pm === "pnpm") return `pnpm dlx ${args}`;
  return `bunx ${args}`;
}

export function DocsCode({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="docs-code-card">
      <div className="docs-code-head site-mono">
        <span>{label}</span>
        <button
          type="button"
          onClick={onCopy}
          className="docs-copy-btn site-focusable"
          aria-label={`${label} 복사`}
        >
          {copied ? (
            <Check size={14} aria-hidden />
          ) : (
            <Copy size={14} aria-hidden />
          )}
          <span>{copied ? "복사됨" : "복사"}</span>
        </button>
      </div>
      <pre className="site-mono">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export function DocsReferenceSections() {
  return (
    <>
      <section id="entries">
        <h2 className="docs-section-title">패키지 진입점과 MCP 서버</h2>
        <p className="docs-section-lead">
          <code>@unikit-bridge/ui</code>는 선택 의존성을 분리하기 위해 용도별
          서브진입점을 제공해요.
        </p>
        <div className="docs-table-wrap">
          <table className="docs-table">
            <thead>
              <tr>
                <th>진입점</th>
                <th>용도</th>
                <th>비고</th>
              </tr>
            </thead>
            <tbody>
              {ENTRY_ROWS.map((row) => (
                <tr key={row.entry}>
                  <td>
                    <code>{row.entry}</code>
                  </td>
                  <td>{row.role}</td>
                  <td>{row.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ marginTop: "1rem" }}>
          <DocsCode
            label="AI 에이전트용 UniKit MCP 서버 연결"
            code="claude mcp add unikit-bridge -- npx -y @unikit-bridge/mcp"
          />
        </div>
      </section>

      <section id="parity">
        <h2 className="docs-section-title">호환 범위와 저장소 문서</h2>
        <p className="docs-section-lead">
          UniKit UI는 저장소에 고정한 shadcn/ui <code>new-york-v4</code> 61종과
          자체 <code>EditorToolbar</code>(총 62종 UI, 레지스트리 71 아이템)를
          기준으로 관리해요. 원본의 모든 DOM 옵션을 그대로 보장하지 않으므로 아래
          문서에서 플랫폼별 대체 동작과 검증 범위를 먼저 확인하세요.
        </p>
        <div className="docs-table-wrap">
          <table className="docs-table">
            <thead>
              <tr>
                <th>문서</th>
                <th>내용</th>
              </tr>
            </thead>
            <tbody>
              {REPO_DOCS.map((doc) => (
                <tr key={doc.title}>
                  <td>
                    <a
                      href={doc.href}
                      target="_blank"
                      rel="noreferrer"
                      className="task-action site-focusable"
                      style={{ minHeight: "auto" }}
                    >
                      {doc.title} <ArrowUpRight size={13} aria-hidden />
                    </a>
                  </td>
                  <td>{doc.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="engine">
        <h2 className="docs-section-title">UniKit 제품군 · UniKit Engine 안내</h2>
        <p className="docs-section-lead">
          웹·모바일 UI 라이브러리인 UniKit UI와 별개로, 기존 bare React Native
          앱의 데스크톱 실행 환경을 찾고 있다면 독립 제품인 UniKit Engine을
          확인하세요.
        </p>
        <div className="docs-engine-callout">
          <h3>React Native 앱을 데스크톱에서 실행하기</h3>
          <p>
            UniKit Engine은 기존 bare React Native 앱을 macOS와 Linux에서
            WebView 없이 실행하는 <strong>별도 런타임</strong>이에요. 웹과 모바일에서
            확인한 컴포넌트도 Engine에서 직접 실행해 입력과 화면 표시를 확인하세요.
          </p>
          <div className="task-actions">
            <a
              href={UNIKIT_ENGINE_URL}
              target="_blank"
              rel="noreferrer"
              className="task-action site-focusable"
            >
              UniKit Engine 소개 <ArrowUpRight size={14} aria-hidden />
            </a>
            <a
              href={UNIKIT_ENGINE_DOCS_URL}
              target="_blank"
              rel="noreferrer"
              className="task-action site-focusable"
            >
              Engine 문서 보기 <ArrowUpRight size={14} aria-hidden />
            </a>
          </div>
        </div>

        <div className="docs-next-grid" aria-label="다음 행동">
          <Link href="/components" className="docs-next-card site-focusable">
            <strong>
              컴포넌트 62종 보기 <ArrowRight size={14} aria-hidden />
            </strong>
            <span>라이브 미리보기, 코드, 개별 레지스트리 설치 명령</span>
          </Link>
          <Link href="/blocks" className="docs-next-card site-focusable">
            <strong>
              화면 블록 3종 체험 <ArrowRight size={14} aria-hidden />
            </strong>
            <span>AI 어시스턴트·로그인·대시보드 전체 화면 예제</span>
          </Link>
          <Link href="/a2ui" className="docs-next-card site-focusable">
            <strong>
              A2UI 렌더러 데모 <ArrowRight size={14} aria-hidden />
            </strong>
            <span>에이전트 메시지 기반 동적 UI 렌더링 확인</span>
          </Link>
        </div>
      </section>
    </>
  );
}
