"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@unikit-bridge/ui";
import {
  UNIKIT_ENGINE_DOCS_URL,
  UNIKIT_ENGINE_URL,
  UNIKIT_GITHUB_URL,
  UNIKIT_PORTAL_URL,
} from "./site-footer";

const INSTALL_OPTIONS = {
  npm: "bun add @unikit-bridge/ui class-variance-authority clsx tailwind-merge",
  shadcn:
    "bunx shadcn@latest add https://ui.ll3.kr/r/input.json https://ui.ll3.kr/r/tabs.json https://ui.ll3.kr/r/avatar.json https://ui.ll3.kr/r/switch.json",
  theme: "bunx shadcn@latest add https://ui.ll3.kr/r/theme.json -y",
};

const TASKS = [
  {
    index: "01",
    title: "처음 설치하고 스타일 연결하기",
    description:
      "React 19(Next.js)와 Expo(React Native) 프로젝트에 패키지·레지스트리·토큰을 붙이는 순서를 작업별로 정리했어요.",
    links: [
      { href: "/docs#install", label: "설치 방법 비교" },
      { href: "/docs#setup", label: "웹·RN 설정" },
    ],
  },
  {
    index: "02",
    title: "컴포넌트 62종과 레지스트리 탐색",
    description:
      "8개 카테고리별 라이브 미리보기, 사용 코드, shadcn CLI 명령과 개별 JSON 스키마를 바로 확인할 수 있어요.",
    links: [
      { href: "/components", label: "컴포넌트 카탈로그" },
      { href: "/components/button", label: "Button부터 보기" },
    ],
  },
  {
    index: "03",
    title: "화면 블록 · A2UI 렌더러 체험",
    description:
      "AI 어시스턴트·로그인·대시보드 조합 화면과 에이전트 UI 프로토콜(A2UI v1.0) 데모를 직접 조작해 보세요.",
    links: [
      { href: "/blocks", label: "화면 블록 3종" },
      { href: "/a2ui", label: "A2UI 데모" },
    ],
  },
  {
    index: "04",
    title: "shadcn 호환 범위와 검증 기준 확인",
    description:
      "new-york-v4 기준본 61종 대비 플랫폼 대체 동작, 미지원 항목, Expo Go 실물 기기 확인 절차를 숨기지 않고 적어요.",
    links: [
      { href: "/docs#parity", label: "호환 범위 보기" },
      { href: "/docs#entries", label: "확장 진입점" },
    ],
  },
];

export function CopyButton({ text, label }: { text: string; label: string }) {
  const [status, setStatus] = useState("");
  useEffect(() => {
    if (!status) return;
    const timer = window.setTimeout(() => setStatus(""), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("복사됨");
    } catch {
      setStatus("클립보드 권한을 확인하세요.");
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="site-focusable copy-example"
      aria-label={label}
    >
      {status === "복사됨" ? <Check size={16} /> : <Copy size={16} />}
      <span role="status">{status}</span>
    </button>
  );
}

export function InstallSection() {
  return (
    <section
      id="install"
      tabIndex={-1}
      aria-labelledby="install-title"
      className="ui-band"
    >
      <div className="ui-container">
        <div className="install-layout">
          <div>
            <p className="ui-band-kicker site-mono">INSTALL</p>
            <h2 id="install-title">프로젝트에 추가하기</h2>
            <p className="ui-band-lead">
              패키지 설치로 바로 시작하거나 shadcn CLI로 컴포넌트 소스를 복사해
              직접 수정할 수 있어요. 두 경로 모두 같은 25종 토큰을 써요.
            </p>
            <div className="install-links">
              <Link className="site-focusable install-guide" href="/docs#setup">
                테마와 스타일 설정 가이드 <ArrowRight aria-hidden size={15} />
              </Link>
              <a
                className="site-focusable install-guide"
                href={`${UNIKIT_GITHUB_URL}/blob/main/docs/install.md`}
                target="_blank"
                rel="noreferrer"
              >
                GitHub install.md <ArrowUpRight aria-hidden size={15} />
              </a>
            </div>
          </div>
          <Tabs defaultValue="npm">
            <TabsList>
              <TabsTrigger value="npm">패키지 설치</TabsTrigger>
              <TabsTrigger value="shadcn">shadcn CLI</TabsTrigger>
              <TabsTrigger value="theme">토큰 추가</TabsTrigger>
            </TabsList>
            {Object.entries(INSTALL_OPTIONS).map(([id, command]) => (
              <TabsContent key={id} value={id}>
                <div className="install-command">
                  <pre className="site-mono">
                    <code>{command}</code>
                  </pre>
                  <CopyButton text={command} label="명령어 복사" />
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </div>

        <div className="install-steps">
          <div className="install-step">
            <span className="install-step-num site-mono">01</span>
            <strong>패키지 또는 레지스트리 선택</strong>
            <p>
              npm은 62종 컴포넌트·차트·에디터·모션·A2UI를 모두 포함해요. 소스를
              직접 소유하려면 shadcn CLI를 쓰세요.
            </p>
          </div>
          <div className="install-step">
            <span className="install-step-num site-mono">02</span>
            <strong>플랫폼 스타일·아이콘 연결</strong>
            <p>
              웹은 Tailwind v4에 <code>@custom-variant web</code>과{" "}
              <code>@source</code>를, Expo는 <code>uniwind</code>와{" "}
              <code>react-strict-dom</code>을 연결해요.
            </p>
          </div>
          <div className="install-step">
            <span className="install-step-num site-mono">03</span>
            <strong>25종 토큰과 프리셋 적용</strong>
            <p>
              <code>theme.json</code>으로 25종 토큰을 주입하고{" "}
              <code>UnikitThemeProvider</code>로 라이트·다크와 4종 프리셋을 전환해요.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

export function TaskGuideSection() {
  return (
    <section
      id="tasks"
      aria-labelledby="tasks-title"
      className="ui-band ui-band-tinted"
    >
      <div className="ui-container">
        <p className="ui-band-kicker site-mono">DOCUMENTATION</p>
        <h2 id="tasks-title">지금 하려는 작업으로 바로 가기</h2>
        <p className="ui-band-lead">
          설치부터 컴포넌트 선택, 호환 범위 확인까지 목적에 맞는 문서와 다음 행동으로
          바로 이동하세요.
        </p>
        <div className="task-grid">
          {TASKS.map((task) => (
            <div key={task.index} className="task-cell">
              <span className="task-index site-mono">{task.index}</span>
              <h3>{task.title}</h3>
              <p>{task.description}</p>
              <div className="task-actions">
                {task.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="task-action site-focusable"
                  >
                    {link.label} <ArrowRight size={14} aria-hidden />
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function FamilySection() {
  return (
    <section id="family" aria-labelledby="family-title" className="ui-band">
      <div className="ui-container">
        <p className="ui-band-kicker site-mono">UNIKIT FAMILY</p>
        <h2 id="family-title">UniKit UI와 UniKit Engine은 독립된 제품이에요</h2>
        <p className="ui-band-lead">
          같은 UniKit 제품군이지만 맡는 계층과 대상 환경이 달라요. 필요한 목적에 맞춰
          각 문서를 확인하세요.
        </p>
        <div className="family-split">
          <div className="family-card">
            <span className="family-card-tag site-mono">
              이 사이트 · UI 라이브러리
            </span>
            <h3>UniKit UI (@unikit-bridge/ui)</h3>
            <p>
              React(웹)와 React Native(iOS·Android) 앱에서 같은 컴포넌트 API와 25종
              디자인 토큰을 공유하기 위한 UI 라이브러리예요.
            </p>
            <div className="task-actions">
              <Link href="/docs" className="task-action site-focusable">
                UI 문서 보기 <ArrowRight size={14} aria-hidden />
              </Link>
              <a
                href={UNIKIT_PORTAL_URL}
                target="_blank"
                rel="noreferrer"
                className="task-action site-focusable"
              >
                UniKit 포털 <ArrowUpRight size={14} aria-hidden />
              </a>
            </div>
          </div>
          <div className="family-card">
            <span className="family-card-tag site-mono">
              독립 제품 · 데스크톱 런타임
            </span>
            <h3>UniKit Engine</h3>
            <p>
              기존 bare React Native 앱을 macOS와 Linux에서 WebView 없이 실행해요.
            </p>
            <p className="family-card-note">
              UniKit UI를 설치해도 Engine은 설치되지 않아요. 앱에서 쓰는 네이티브 모듈과
              컴포넌트가 데스크톱에서도 동작하는지 확인하세요.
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
        </div>
      </div>
    </section>
  );
}
