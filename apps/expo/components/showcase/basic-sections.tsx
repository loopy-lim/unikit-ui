import {
  Text,
  View,
} from "@unikit-bridge/ui/primitives";
import {
  Accordion,
  Alert,
  AspectRatio,
  Avatar,
  Badge,
  Breadcrumb,
  Button,
  ButtonGroup,
  Card,
  Checkbox,
  Collapsible,
  Empty,
  Field,
  Input,
  Item,
  Kbd,
  KbdGroup,
  Label,
  Pagination,
  Progress,
  RadioGroup,
  Separator,
  Skeleton,
  Switch,
  Table,
  Tabs,
  Textarea,
  Toggle,
  ToggleGroup,
} from "@unikit-bridge/ui";
import {
  CatalogEntry,
} from "./catalog";
import {
  AccordionDemo,
  ButtonDemoDisabled,
  ButtonDemoSizes,
  ButtonDemoVariants,
  CardDemo,
  CheckboxDemo,
  CollapsibleDemo,
  InputLabelDemo,
  RadioGroupDemo,
  Stack,
  SwitchDemo,
  TabsDemo,
  ToggleDemo,
  ToggleGroupDemo,
} from "./basic-controls-demos";
import {
  AlertDemo,
  AspectRatioDemo,
  AvatarDemo,
  BreadcrumbDemo,
  EmptyDemo,
  FieldDemo,
  ItemDemo,
  PaginationDemo,
  TableDemo,
} from "./basic-display-demos";

export const BASIC_ENTRIES: CatalogEntry[] = [
  {
    slug: "button",
    title: "Button",
    subtitle: "버튼",
    category: "기초",
    description: "여섯 가지 스타일과 네 가지 크기예요.",
    slides: [
      { name: "변형 6종", element: <ButtonDemoVariants /> },
      { name: "크기 4종", element: <ButtonDemoSizes /> },
      { name: "비활성", element: <ButtonDemoDisabled /> },
    ],
  },
  {
    slug: "card",
    title: "Card",
    subtitle: "카드",
    category: "기초",
    description: "제목, 설명, 내용, 하단을 조합해 정보를 담아요.",
    slides: [{ name: "구성", element: <CardDemo /> }],
  },
  {
    slug: "badge",
    title: "Badge",
    subtitle: "배지",
    category: "기초",
    description: "네 가지 스타일의 배지예요.",
    slides: [
      {
        name: "변형 4종",
        element: (
          <View className="flex flex-row flex-wrap gap-2">
            <Badge variant="default">기본</Badge>
            <Badge variant="secondary">보조</Badge>
            <Badge variant="destructive">삭제</Badge>
            <Badge variant="outline">외곽선</Badge>
          </View>
        ),
      },
    ],
  },
  {
    slug: "alert",
    title: "Alert",
    subtitle: "알림 상자",
    category: "기초",
    description: "정보와 주의를 알려요.",
    slides: [{ name: "변형 2종", element: <AlertDemo /> }],
  },
  {
    slug: "progress",
    title: "Progress",
    subtitle: "진행률",
    category: "기초",
    description: "작업이 얼마나 진행됐는지 보여요.",
    slides: [
      {
        name: "72%",
        element: (
          <Progress value={72} accessibilityLabel="저장 공간 사용률" />
        ),
      },
    ],
  },
  {
    slug: "separator",
    title: "Separator",
    subtitle: "구분선",
    category: "기초",
    description: "내용 사이를 나눠요.",
    slides: [
      {
        name: "기본",
        // 단독 h-px는 빈 카드 한가운데 떠 보여서, 위·아래 문맥을 둔다.
        element: (
          <View className="w-full gap-3">
            <Text className="font-sans text-sm text-foreground">위쪽 내용</Text>
            <Separator />
            <Text className="font-sans text-sm text-foreground">아래쪽 내용</Text>
          </View>
        ),
      },
    ],
  },
  {
    slug: "skeleton",
    title: "Skeleton",
    subtitle: "스켈레톤",
    category: "기초",
    description: "로딩 중 자리를 맥동으로 알려요(네이티브 RN Animated).",
    slides: [
      {
        name: "카드형",
        element: (
          <View className="flex flex-row items-center gap-4">
            <Skeleton className="size-10 rounded-full" />
            <View className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-2/3" />
              <Skeleton className="h-4 w-1/3" />
            </View>
          </View>
        ),
      },
    ],
  },
  {
    slug: "avatar",
    title: "Avatar",
    subtitle: "아바타",
    category: "기초",
    description: "프로필 자리와 겹침 그룹이에요.",
    slides: [{ name: "단일과 그룹", element: <AvatarDemo /> }],
  },
  {
    slug: "empty",
    title: "Empty",
    subtitle: "빈 상태",
    category: "기초",
    description: "데이터가 없을 때 보여요.",
    slides: [{ name: "기본", element: <EmptyDemo /> }],
  },
  {
    slug: "input",
    title: "Input",
    subtitle: "입력창",
    category: "폼",
    description: "텍스트 입력과 비활성 입력을 비교해요.",
    slides: [{ name: "입력 상태", element: <InputLabelDemo /> }],
  },
  {
    slug: "label",
    title: "Label",
    subtitle: "레이블",
    category: "폼",
    description: "입력의 목적을 알려 주는 레이블을 입력창과 함께 써요.",
    slides: [{ name: "레이블 연결", element: <InputLabelDemo /> }],
  },
  {
    slug: "checkbox",
    title: "Checkbox",
    subtitle: "체크박스",
    category: "폼",
    description: "기본 선택과 중간 상태를 보여요.",
    slides: [{ name: "상태 2종", element: <CheckboxDemo /> }],
  },
  {
    slug: "radio-group",
    title: "RadioGroup",
    subtitle: "라디오 그룹",
    category: "폼",
    description: "여럿 중 하나를 골라요.",
    slides: [{ name: "단일 선택", element: <RadioGroupDemo /> }],
  },
  {
    slug: "switch",
    title: "Switch",
    subtitle: "스위치",
    category: "폼",
    description: "켜고 끄는 전환이에요.",
    slides: [{ name: "크기 2종", element: <SwitchDemo /> }],
  },
  {
    slug: "toggle",
    title: "Toggle",
    subtitle: "토글",
    category: "폼",
    description: "눌린 상태를 유지하는 버튼이에요.",
    slides: [{ name: "즐겨찾기", element: <ToggleDemo /> }],
  },
  {
    slug: "toggle-group",
    title: "ToggleGroup",
    subtitle: "토글 그룹",
    category: "폼",
    description: "현재 보기 방식을 하나 고르는 버튼 그룹이에요.",
    slides: [{ name: "보기 방식", element: <ToggleGroupDemo /> }],
  },
  {
    slug: "textarea",
    title: "Textarea",
    subtitle: "여러 줄 입력",
    category: "폼",
    description: "긴 문장을 입력해요.",
    slides: [
      {
        name: "기본",
        element: <Textarea placeholder="여러 줄 메모를 입력해 보세요." />,
      },
    ],
  },
  {
    slug: "tabs",
    title: "Tabs",
    subtitle: "탭",
    category: "여닫이",
    description: "탭으로 내용을 전환해요.",
    slides: [{ name: "라인 변형", element: <TabsDemo /> }],
  },
  {
    slug: "accordion",
    title: "Accordion",
    subtitle: "아코디언",
    category: "여닫이",
    description: "접혀 있는 항목을 펼쳐요.",
    slides: [{ name: "기본", element: <AccordionDemo /> }],
  },
  {
    slug: "collapsible",
    title: "Collapsible",
    subtitle: "접기",
    category: "여닫이",
    description: "간단한 접기 블록이에요.",
    slides: [{ name: "기본", element: <CollapsibleDemo /> }],
  },
  {
    slug: "breadcrumb",
    title: "Breadcrumb",
    subtitle: "이동 경로",
    category: "데이터",
    description: "현재 위치의 경로를 보여요.",
    slides: [{ name: "기본", element: <BreadcrumbDemo /> }],
  },
  {
    slug: "pagination",
    title: "Pagination",
    subtitle: "페이지 이동",
    category: "데이터",
    description: "목록 페이지를 오가요.",
    slides: [{ name: "기본", element: <PaginationDemo /> }],
  },
  {
    slug: "table",
    title: "Table",
    subtitle: "표",
    category: "데이터",
    description: "행과 열로 데이터를 담아요.",
    slides: [{ name: "기본", element: <TableDemo /> }],
  },
  {
    slug: "kbd",
    title: "Kbd",
    subtitle: "키보드 키",
    category: "데이터",
    description: "키보드 입력을 표시해요.",
    slides: [
      {
        name: "그룹",
        element: (
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>K</Kbd>
          </KbdGroup>
        ),
      },
    ],
  },
  {
    slug: "aspect-ratio",
    title: "AspectRatio",
    subtitle: "비율 컨테이너",
    category: "데이터",
    description: "정해진 비율로 자리를 잡아요.",
    slides: [{ name: "2:1", element: <AspectRatioDemo /> }],
  },
  {
    slug: "item",
    title: "Item",
    subtitle: "목록 항목",
    category: "데이터",
    description: "미디어와 내용, 동작을 한 줄에 담아요.",
    slides: [{ name: "outline 변형", element: <ItemDemo /> }],
  },
  {
    slug: "button-group",
    title: "ButtonGroup",
    subtitle: "버튼 그룹",
    category: "데이터",
    description: "관련 버튼을 붙여 묶어요.",
    slides: [
      {
        name: "기본",
        element: (
          <ButtonGroup>
            <Button variant="outline">편집</Button>
            <Button variant="outline">복제</Button>
            <Button variant="outline">삭제</Button>
          </ButtonGroup>
        ),
      },
    ],
  },
  {
    slug: "field",
    title: "Field",
    subtitle: "필드",
    category: "폼",
    description: "레이블과 입력, 설명을 한 덩어리로 묶어요.",
    slides: [{ name: "기본", element: <FieldDemo /> }],
  },
];

