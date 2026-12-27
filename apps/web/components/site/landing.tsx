"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Bell, BellOff, Check, CodeXml, Copy, Moon, Sun } from "lucide-react";
import {
  Avatar,
  AvatarFallback,
  AvatarGroup,
  Button,
  Field,
  FieldContent,
  FieldLabel,
  Input,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  useUnikitTheme,
} from "@unikit-bridge/ui";
import { FamilyHeader } from "./family-header";
import { SiteBrand } from "./brand";
import { Hero } from "./hero";
import { ThemeCustomizer } from "./site-theme";
import { CommandSearchTrigger } from "../showcase/command-search";

const github = "https://github.com/loopy-lim/unikit-ui";

function SiteNav() {
  const { colorScheme, toggleColorScheme } = useUnikitTheme();
  return (
    <FamilyHeader
      brand={<SiteBrand />}
      links={[
        { href: "#preview", label: "라이브 데모" },
        { href: "#install", label: "설치" },
        { href: "/components", label: "컴포넌트" },
        { href: "/blocks", label: "화면 블록" },
      ]}
      github={github}
      mobileTools={<ThemeCustomizer />}
    >
      <CommandSearchTrigger />
      <div className="desktop-tool">
        <ThemeCustomizer />
      </div>
      <Button
        variant="ghost"
        size="icon"
        onPress={toggleColorScheme}
        accessibilityLabel="색 테마 전환"
        className="site-focusable"
      >
        {colorScheme === "light" ? <Moon size={17} aria-hidden /> : <Sun size={17} aria-hidden />}
      </Button>
    </FamilyHeader>
  );
}

const installOptions = {
  npm: "bun add @unikit-bridge/ui class-variance-authority clsx tailwind-merge",
  shadcn: "bunx shadcn@latest add https://ui.ll3.kr/r/input.json https://ui.ll3.kr/r/tabs.json https://ui.ll3.kr/r/avatar.json https://ui.ll3.kr/r/switch.json",
};

function CopyButton({ text, label }: { text: string; label: string }) {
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
    <button type="button" onClick={copy} className="site-focusable copy-example" aria-label={label}>
      {status === "복사됨" ? <Check size={17} /> : <Copy size={17} />}
      <span role="status">{status}</span>
    </button>
  );
}

function InstallSection() {
  return (
    <section id="install" tabIndex={-1} aria-labelledby="install-title">
      <div className="install-layout">
        <div>
          <h2 id="install-title">프로젝트에 추가하기</h2>
          <p>패키지 설치 후 복사한 TeamSettings.tsx를 추가하세요. 개별 컴포넌트 소스는 shadcn CLI로 가져올 수 있어요.</p>
          <a className="site-focusable install-guide" href="https://github.com/loopy-lim/unikit-ui/blob/main/docs/install.md">
            테마와 스타일 설정 <ArrowRight aria-hidden size={16} />
          </a>
        </div>
        <Tabs defaultValue="npm">
          <TabsList>
            <TabsTrigger value="npm">패키지 설치</TabsTrigger>
            <TabsTrigger value="shadcn">shadcn CLI</TabsTrigger>
          </TabsList>
          {Object.entries(installOptions).map(([id, command]) => (
            <TabsContent key={id} value={id}>
              <div className="install-command">
                <pre className="site-mono"><code>{command}</code></pre>
                <CopyButton text={command} label="명령어 복사" />
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}

type TeamSettings = { team: string; notifications: boolean; tab: string };

function teamSource({ team, notifications, tab }: TeamSettings) {
  return `"use client";

import { useState } from "react";
import {
  Avatar, AvatarFallback, AvatarGroup, Input, Switch,
  Tabs, TabsContent, TabsList, TabsTrigger,
} from "@unikit-bridge/ui/core";
import { Text, View } from "@unikit-bridge/ui/primitives";

export default function TeamSettings() {
  const [team, setTeam] = useState(${JSON.stringify(team)});
  const [tab, setTab] = useState(${JSON.stringify(tab)});
  const [notifications, setNotifications] = useState(${notifications});
  return (
    <View className="gap-4 p-4">
      <Text className="text-xl font-semibold">{team.trim() || "이름 없는 팀"}</Text>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList variant="line">
          <TabsTrigger value="team">기본 정보</TabsTrigger>
          <TabsTrigger value="members">멤버</TabsTrigger>
        </TabsList>
        <TabsContent value="team">
          <Input accessibilityLabel="팀 이름" maxLength={20} value={team} onChangeText={setTeam} />
        </TabsContent>
        <TabsContent value="members">
          <AvatarGroup>
            {["김", "이", "박"].map(name => (
              <Avatar key={name}><AvatarFallback>{name}</AvatarFallback></Avatar>
            ))}
          </AvatarGroup>
        </TabsContent>
      </Tabs>
      <View className="flex-row items-center justify-between">
        <Text>초대 알림 받기</Text>
        <Switch accessibilityLabel="초대 알림 받기" checked={notifications} onCheckedChange={setNotifications} />
      </View>
    </View>
  );
}`;
}

function TeamCode({ team, notifications, tab }: TeamSettings) {
  const source = teamSource({ team, notifications, tab });
  return (
    <div className="play-source site-mono">
      <div className="play-file">
        <CodeXml size={18} aria-hidden />
        TeamSettings.tsx
        <CopyButton key={source} text={source} label="TeamSettings.tsx 전체 코드 복사" />
      </div>
      <pre>
        <code>
          {"<"}
          <span className="token-tag">Tabs</span>
          {" value="}
          <span className="token-value">{JSON.stringify(tab)}</span>
          {">\n"}
          {tab === "team" ? (
            <>
              {"  <"}
              <span className="token-tag">Input</span>
              {"\n    value={"}
              <span className="token-value">{JSON.stringify(team)}</span>
              {"}\n    onChangeText={setTeam}\n  />"}
            </>
          ) : (
            <>
              {"  <"}
              <span className="token-tag">AvatarGroup</span>
              {">\n    {members.map(renderAvatar)}\n  </"}
              <span className="token-tag">AvatarGroup</span>
              {">"}
            </>
          )}
          {"\n</"}
          <span className="token-tag">Tabs</span>
          {">\n\n<"}
          <span className="token-tag">Switch</span>
          {" checked={"}
          <span className="token-value">{String(notifications)}</span>
          {"}\n  onCheckedChange={setNotifications} />"}
        </code>
      </pre>
    </div>
  );
}

function TeaserSection({
  notifications,
  onChange,
}: {
  notifications: boolean;
  onChange: (checked: boolean) => void;
}) {
  const [team, setTeam] = useState("UniKit Studio");
  const [tab, setTab] = useState("team");
  const Icon = notifications ? Bell : BellOff;
  return (
    <section id="preview" className="family-demo">
      <div>
        <h2>팀 설정을 직접 바꿔 보세요</h2>
        <p>팀 이름과 알림 설정이 코드에 바로 반영됩니다.</p>
        <div className="playground team-preview">
          <TeamCode team={team} notifications={notifications} tab={tab} />
          <div className="play-canvas">
            <div className="team-sheet">
              <div className="team-heading">
                <img src="/brand/mark-u.svg" alt="" width="32" height="32" />
                <strong>{team.trim() || "이름 없는 팀"}</strong>
              </div>
              <Tabs value={tab} onValueChange={setTab}>
                <TabsList variant="line">
                  <TabsTrigger value="team">기본 정보</TabsTrigger>
                  <TabsTrigger value="members">멤버</TabsTrigger>
                </TabsList>
                <TabsContent value="team" className="team-detail">
                  <Field>
                    <FieldContent>
                      <FieldLabel nativeID="landing-team">팀 이름</FieldLabel>
                      <Input
                        accessibilityLabelledBy="landing-team"
                        maxLength={20}
                        value={team}
                        onChangeText={setTeam}
                        placeholder="팀 이름 입력"
                      />
                    </FieldContent>
                  </Field>
                </TabsContent>
                <TabsContent value="members" className="team-detail">
                  <div className="flex items-center gap-3 text-sm">
                    <AvatarGroup>
                      {["김", "이", "박"].map((name) => (
                        <Avatar key={name}>
                          <AvatarFallback>{name}</AvatarFallback>
                        </Avatar>
                      ))}
                    </AvatarGroup>
                    멤버 3명
                  </div>
                </TabsContent>
              </Tabs>
              <div className="team-alert">
                <Icon aria-hidden size={17} />
                초대 알림 받기
                <Switch
                  checked={notifications}
                  onCheckedChange={onChange}
                  accessibilityLabel="초대 알림 받기"
                />
              </div>
            </div>
          </div>
        </div>
        <div className="team-links">
          <a href="#install" className="site-focusable play-next">
            프로젝트에 추가하기 <ArrowRight aria-hidden size={16} />
          </a>
          <Link href="/components/switch">
            스위치 속성 보기 <ArrowRight aria-hidden size={16} />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  const [notifications, setNotifications] = useState(true);
  return (
    <div className="ui-home">
      <SiteNav />
      <main id="main-content" tabIndex={-1}>
        <Hero enabled={notifications} onToggle={() => setNotifications((value) => !value)} />
        <TeaserSection notifications={notifications} onChange={setNotifications} />
        <InstallSection />
      </main>
      <footer className="border-t border-border/60 py-10">
        <div className="mx-auto max-w-7xl px-4 text-center text-xs text-muted-foreground sm:px-6 lg:px-8">
          <a href="https://unikit.ll3.kr/" className="site-focusable">
            UniKit
          </a>{" "}
          ·{" "}
          <a href="/components" className="site-focusable">
            컴포넌트 API
          </a>{" "}
          ·{" "}
          <a href={github} className="site-focusable">
            GitHub
          </a>
        </div>
      </footer>
    </div>
  );
}
