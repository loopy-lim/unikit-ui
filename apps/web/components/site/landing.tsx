"use client";

import Link from "next/link";
import { useState } from "react";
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
  shadcn: "bunx shadcn@latest add https://ui.ll3.kr/r/button.json -y",
};

function InstallCommand({ command }: { command: string }) {
  const [status, setStatus] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(command);
      setStatus("복사됨");
    } catch {
      setStatus("명령어를 직접 선택해 복사하세요.");
    }
  }
  return (
    <div className="install-command">
      <pre className="site-mono">
        <code>{command}</code>
      </pre>
      <button type="button" onClick={copy} className="site-focusable" aria-label="명령어 복사">
        {status === "복사됨" ? <Check size={17} /> : <Copy size={17} />}
      </button>
      <span role="status">{status}</span>
    </div>
  );
}

function InstallSection() {
  return (
    <section id="install">
      <div className="install-layout">
        <div>
          <h2>프로젝트에 추가하기</h2>
          <p>패키지를 설치하거나 shadcn CLI로 버튼 소스만 가져오세요.</p>
        </div>
        <Tabs defaultValue="npm">
          <TabsList>
            <TabsTrigger value="npm">패키지 설치</TabsTrigger>
            <TabsTrigger value="shadcn">shadcn CLI</TabsTrigger>
          </TabsList>
          {Object.entries(installOptions).map(([id, command]) => (
            <TabsContent key={id} value={id}>
              <InstallCommand command={command} />
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  );
}

function TeamCode({
  team,
  notifications,
  tab,
}: {
  team: string;
  notifications: boolean;
  tab: string;
}) {
  return (
    <div className="play-source site-mono">
      <div className="play-file">
        <CodeXml size={18} aria-hidden />
        TeamSettings.tsx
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
          <Link href="/components/switch">
            스위치 속성 보기 <ArrowRight aria-hidden size={16} />
          </Link>
          <Link href="/blocks/dashboard">
            대시보드 예제 <ArrowRight aria-hidden size={16} />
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
