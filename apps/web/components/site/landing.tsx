"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Bell, BellOff, CodeXml, Moon, Sun } from "lucide-react";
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
import { HeroHeader } from "./hero";
import { ThemeCustomizer } from "./site-theme";
import {
  SiteFooter,
  UNIKIT_ENGINE_URL,
  UNIKIT_GITHUB_URL,
} from "./site-footer";
import {
  CopyButton,
  FamilySection,
  InstallSection,
  TaskGuideSection,
} from "./landing-sections";
import { CommandSearchTrigger } from "../showcase/command-search";

function SiteNav() {
  const { colorScheme, toggleColorScheme } = useUnikitTheme();
  return (
    <FamilyHeader
      brand={<SiteBrand />}
      links={[
        { href: "/docs", label: "문서" },
        { href: "/components", label: "컴포넌트" },
        { href: "/blocks", label: "화면 블록" },
        { href: "#install", label: "설치" },
        { href: UNIKIT_ENGINE_URL, label: "Engine", external: true },
      ]}
      github={UNIKIT_GITHUB_URL}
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
        {colorScheme === "light" ? (
          <Moon size={17} aria-hidden />
        ) : (
          <Sun size={17} aria-hidden />
        )}
      </Button>
    </FamilyHeader>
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
        <CodeXml size={17} aria-hidden />
        <span>TeamSettings.tsx</span>
        <CopyButton
          key={source}
          text={source}
          label="TeamSettings.tsx 전체 코드 복사"
        />
      </div>
      <pre>
        <code>
          <span className="token-muted">
            {'import { Tabs, Input, AvatarGroup, Switch } from "@unikit-bridge/ui/core";\n\n'}
          </span>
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

function LiveWorkbench() {
  const [team, setTeam] = useState("UniKit Studio");
  const [tab, setTab] = useState("team");
  const [notifications, setNotifications] = useState(true);
  const Icon = notifications ? Bell : BellOff;

  return (
    <div id="preview">
      <div className="ui-workbench-head">
        <span className="ui-workbench-label">
          <span className="ui-workbench-dot" aria-hidden />
          실사용 예제 · 팀 설정을 직접 바꿔 보세요
        </span>
        <span className="ui-workbench-note site-mono">
          입력·탭·스위치 변경이 코드에 바로 반영돼요
        </span>
      </div>
      <div className="playground team-preview">
        <TeamCode team={team} notifications={notifications} tab={tab} />
        <div className="play-canvas">
          <div className="team-sheet">
            <div className="team-heading">
              <img src="/brand/mark-u.svg" alt="" width="28" height="28" />
              <strong>{team.trim() || "이름 없는 팀"}</strong>
              <span className="team-badge site-mono">Web · RN</span>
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
                  <span>멤버 3명</span>
                </div>
              </TabsContent>
            </Tabs>
            <div className="team-alert">
              <Icon aria-hidden size={16} />
              <span>초대 알림 받기</span>
              <Switch
                checked={notifications}
                onCheckedChange={setNotifications}
                accessibilityLabel="초대 알림 받기"
              />
            </div>
          </div>
          <p className="team-caption">
            상단 테마 버튼에서 컬러 프리셋(Zinc·Blue·Emerald·Amber)과 다크 모드를 바로 비교할 수 있어요.
          </p>
        </div>
      </div>
      <div className="team-links">
        <a href="#install" className="site-focusable play-next">
          프로젝트에 추가하기 <ArrowRight aria-hidden size={15} />
        </a>
        <Link href="/components/switch" className="site-focusable">
          스위치 속성 보기 <ArrowRight aria-hidden size={15} />
        </Link>
        <Link href="/blocks" className="site-focusable">
          전체 화면 블록 3종 <ArrowRight aria-hidden size={15} />
        </Link>
      </div>
    </div>
  );
}

export function LandingPage() {
  return (
    <div className="ui-home">
      <SiteNav />
      <main id="main-content" tabIndex={-1}>
        <section className="ui-first-screen">
          <div className="ui-container">
            <HeroHeader />
            <LiveWorkbench />
          </div>
        </section>
        <InstallSection />
        <TaskGuideSection />
        <FamilySection />
      </main>
      <SiteFooter />
    </div>
  );
}
