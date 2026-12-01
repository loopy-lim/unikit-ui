import {
  useRef,
  ReactNode,
} from "react";
import {
  Text,
  View,
  BridgeTextInputRef,
} from "@unikit-bridge/ui/primitives";
import {
  Plus,
} from "lucide-react-native";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Checkbox,
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
  Input,
  Label,
  RadioGroup,
  RadioGroupItem,
  Switch,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Toggle,
  ToggleGroup,
  ToggleGroupItem,
} from "@unikit-bridge/ui";
import { useIconColors } from "../../lib/token-colors";

export function Stack({ children }: { children: ReactNode }) {
  return <View className="flex flex-col gap-4">{children}</View>;
}

// ---------------------------------------------------------------------------
// 기초 티어
// ---------------------------------------------------------------------------

export function ButtonDemoVariants() {
  return (
    <View className="flex flex-row flex-wrap items-center justify-center gap-2 max-w-70">
      <Button variant="default" size="default">
        기본
      </Button>
      <Button variant="secondary" size="default">
        보조
      </Button>
      <Button variant="destructive" size="default">
        삭제
      </Button>
      <Button variant="outline" size="default">
        외곽선
      </Button>
      <Button variant="ghost" size="default">
        고스트
      </Button>
      <Button variant="link" size="default">
        링크
      </Button>
    </View>
  );
}

export function ButtonDemoSizes() {
  const icons = useIconColors();
  return (
    <View className="flex flex-row flex-wrap items-center justify-center gap-3">
      <Button variant="default" size="sm">
        작게
      </Button>
      <Button variant="default" size="default">
        보통
      </Button>
      <Button variant="default" size="lg">
        크게
      </Button>
      <Button variant="default" size="icon" accessibilityLabel="추가">
        <Plus size={16} color={icons.onPrimary} />
      </Button>
    </View>
  );
}

export function ButtonDemoDisabled() {
  return (
    <View className="flex flex-row flex-wrap items-center justify-center gap-3">
      <Button variant="default" size="default" disabled>
        비활성
      </Button>
    </View>
  );
}

export function CardDemo() {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>알림 설정</CardTitle>
        <CardDescription>새로운 활동 알림을 받습니다.</CardDescription>
      </CardHeader>
      <CardContent>
        <Text className="font-sans text-sm text-foreground">
          프로젝트 변경 사항과 피드백을 실시간으로 알려드려요.
        </Text>
      </CardContent>
      <CardFooter className="flex-row items-center justify-between">
        <Text className="font-sans text-xs text-muted-foreground">언제든 변경 가능</Text>
        <Button variant="outline" size="sm">
          관리
        </Button>
      </CardFooter>
    </Card>
  );
}

/** Input · Label — nativeID ↔ accessibilityLabelledBy 연결 + 클릭 포커스 */
export function InputLabelDemo() {
  const nameInputRef = useRef<BridgeTextInputRef>(null);
  const emailInputRef = useRef<BridgeTextInputRef>(null);
  const disabledInputRef = useRef<BridgeTextInputRef>(null);
  return (
    <Stack>
      <View className="flex flex-col gap-2">
        <Label
          nativeID="unikit-label-name"
          onPress={() => nameInputRef.current?.focus()}
        >
          이름
        </Label>
        <Input
          ref={nameInputRef}
          accessibilityLabelledBy="unikit-label-name"
          placeholder="홍길동"
        />
      </View>
      <View className="flex flex-col gap-2">
        <Label
          nativeID="unikit-label-email"
          onPress={() => emailInputRef.current?.focus()}
        >
          이메일
        </Label>
        <Input
          ref={emailInputRef}
          accessibilityLabelledBy="unikit-label-email"
          placeholder="example@unikit.dev"
        />
      </View>
      <View className="flex flex-col gap-2">
        <Label
          nativeID="unikit-label-disabled"
          onPress={() => disabledInputRef.current?.focus()}
        >
          비활성 입력창
        </Label>
        <Input
          ref={disabledInputRef}
          accessibilityLabelledBy="unikit-label-disabled"
          placeholder="비활성 상태예요"
          disabled
        />
      </View>
    </Stack>
  );
}

export function CheckboxDemo() {
  return (
    <View className="flex flex-col gap-2">
      <View className="flex flex-row items-center gap-2">
        <Checkbox defaultChecked accessibilityLabel="이메일로 받기" />
        <Text className="font-sans text-sm text-foreground">
          이메일로 받기 (기본 선택)
        </Text>
      </View>
      <View className="flex flex-row items-center gap-2">
        <Checkbox indeterminate accessibilityLabel="일부만 선택됨" />
        <Text className="font-sans text-sm text-foreground">
          일부만 선택됨 (중간 상태)
        </Text>
      </View>
    </View>
  );
}

export function RadioGroupDemo() {
  return (
    <RadioGroup defaultValue="email" accessibilityLabel="알림 받을 방법">
      <View className="flex flex-row flex-wrap gap-6">
        <View className="flex flex-row items-center gap-2">
          <RadioGroupItem value="email" />
          <Text className="font-sans text-sm text-foreground">이메일</Text>
        </View>
        <View className="flex flex-row items-center gap-2">
          <RadioGroupItem value="sms" />
          <Text className="font-sans text-sm text-foreground">문자</Text>
        </View>
        <View className="flex flex-row items-center gap-2">
          <RadioGroupItem value="push" />
          <Text className="font-sans text-sm text-foreground">푸시</Text>
        </View>
      </View>
    </RadioGroup>
  );
}

export function SwitchDemo() {
  return (
    <View className="flex flex-row items-center gap-3">
      <Switch defaultChecked accessibilityLabel="알림 켜기" />
      <Text className="font-sans text-sm text-foreground">알림 켜기</Text>
      <Switch size="sm" accessibilityLabel="작은 스위치" />
      <Text className="font-sans text-sm text-muted-foreground">작게</Text>
    </View>
  );
}

export function ToggleDemo() {
  return (
    <Stack>
      <View className="flex flex-row flex-wrap items-center gap-3">
        <Toggle defaultPressed accessibilityLabel="즐겨찾기">
          즐겨찾기
        </Toggle>
        <ToggleGroup type="single" defaultValue="list">
          <ToggleGroupItem value="list">목록</ToggleGroupItem>
          <ToggleGroupItem value="gallery">갤러리</ToggleGroupItem>
          <ToggleGroupItem value="map">지도</ToggleGroupItem>
        </ToggleGroup>
      </View>
    </Stack>
  );
}

export function TabsDemo() {
  return (
    <Tabs defaultValue="account" className="w-full">
      <TabsList variant="line">
        <TabsTrigger value="account">계정</TabsTrigger>
        <TabsTrigger value="profile">프로필</TabsTrigger>
        <TabsTrigger value="security">보안</TabsTrigger>
      </TabsList>
      <TabsContent value="account">
        <Text className="font-sans text-sm text-foreground">
          계정 탭 내용이에요.
        </Text>
      </TabsContent>
      <TabsContent value="profile">
        <Text className="font-sans text-sm text-foreground">
          프로필 탭 내용이에요.
        </Text>
      </TabsContent>
      <TabsContent value="security">
        <Text className="font-sans text-sm text-foreground">
          보안 탭 내용이에요.
        </Text>
      </TabsContent>
    </Tabs>
  );
}

export function AccordionDemo() {
  return (
    <Accordion defaultValue="what">
      <AccordionItem value="what">
        <AccordionTrigger>UniKit UI가 뭔가요?</AccordionTrigger>
        <AccordionContent>
          <Text className="font-sans text-sm text-muted-foreground">
            한 벌 소스로 React(웹)와 React Native 양쪽에 같은 모습을 내는
            컴포넌트 모음이에요.
          </Text>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="how">
        <AccordionTrigger>어떻게 쓰나요?</AccordionTrigger>
        <AccordionContent>
          <Text className="font-sans text-sm text-muted-foreground">
            npm으로 설치하거나 shadcn CLI로 소스를 복사해 쓸 수 있어요.
          </Text>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export function CollapsibleDemo() {
  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger>자세히 보기</CollapsibleTrigger>
      <CollapsibleContent className="mt-2">
        <Text className="font-sans text-sm text-muted-foreground">
          접기를 접었다 펼 수 있어요.
        </Text>
      </CollapsibleContent>
    </Collapsible>
  );
}
