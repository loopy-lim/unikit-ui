import {
  AspectRatio,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  ButtonGroup,
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  Input,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
  Kbd,
  KbdGroup,
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@unikit-bridge/ui";
import {
  Text,
  View,
} from "@unikit-bridge/ui/primitives";
import {
  Inbox,
  Star,
} from "lucide-react";
import {
  ShowcaseDemo,
} from "./types";

export const emptyDemo: ShowcaseDemo = {
  Demo: function EmptyDemo() {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox className="size-6 text-muted-foreground" />
          </EmptyMedia>
          <EmptyTitle>항목이 없어요</EmptyTitle>
          <EmptyDescription>첫 항목을 추가해 보세요.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button size="sm">추가</Button>
        </EmptyContent>
      </Empty>
    );
  },
  code: `import { Empty, EmptyTitle, EmptyDescription } from "@unikit-bridge/ui";

<Empty><EmptyTitle>비어 있어요</EmptyTitle></Empty>`,
};

export const breadcrumbDemo: ShowcaseDemo = {
  Demo: function BreadcrumbDemo() {
    return (
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink onPress={() => {}}>홈</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage>컴포넌트</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
    );
  },
  code: `import { Breadcrumb, BreadcrumbList, BreadcrumbPage } from "@unikit-bridge/ui";

<Breadcrumb><BreadcrumbList>...</BreadcrumbList></Breadcrumb>`,
};

export const paginationDemo: ShowcaseDemo = {
  Demo: function PaginationDemo() {
    return (
      <Pagination>
        <PaginationContent>
          <PaginationItem>
            <PaginationPrevious onPress={() => {}} label="이전" />
          </PaginationItem>
          <PaginationItem>
            <PaginationLink isActive onPress={() => {}}>
              2
            </PaginationLink>
          </PaginationItem>
          <PaginationItem>
            <PaginationNext onPress={() => {}} label="다음" />
          </PaginationItem>
        </PaginationContent>
      </Pagination>
    );
  },
  code: `import { Pagination, PaginationContent, PaginationLink } from "@unikit-bridge/ui";

<Pagination><PaginationContent>...</PaginationContent></Pagination>`,
};

export const tableDemo: ShowcaseDemo = {
  Demo: function TableDemo() {
    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>이름</TableHead>
            <TableHead>역할</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>홍길동</TableCell>
            <TableCell>관리자</TableCell>
          </TableRow>
        </TableBody>
        <TableCaption>팀 1명</TableCaption>
      </Table>
    );
  },
  code: `import { Table, TableHeader, TableBody, TableRow, TableCell } from "@unikit-bridge/ui";

<Table><TableBody><TableRow><TableCell>셀</TableCell></TableRow></TableBody></Table>`,
};

export const kbdDemo: ShowcaseDemo = {
  Demo: function KbdDemo() {
    return (
      <KbdGroup>
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </KbdGroup>
    );
  },
  code: `import { Kbd, KbdGroup } from "@unikit-bridge/ui";

<KbdGroup><Kbd>⌘</Kbd><Kbd>K</Kbd></KbdGroup>`,
};

export const aspectRatioDemo: ShowcaseDemo = {
  Demo: function AspectRatioDemo() {
    return (
      <AspectRatio ratio={2} className="w-40 overflow-hidden rounded-md">
        <View className="flex h-full w-full items-center justify-center bg-muted">
          <Text className="font-sans text-sm text-muted-foreground">2:1</Text>
        </View>
      </AspectRatio>
    );
  },
  code: `import { AspectRatio } from "@unikit-bridge/ui";

<AspectRatio ratio={16 / 9}>...</AspectRatio>`,
};

export const itemDemo: ShowcaseDemo = {
  Demo: function ItemDemo() {
    return (
      <Item variant="outline">
        <ItemMedia variant="icon">
          <Star className="size-4 text-muted-foreground" />
        </ItemMedia>
        <ItemContent>
          <ItemTitle>즐겨찾기</ItemTitle>
          <ItemDescription>UniKit UI 프로젝트</ItemDescription>
        </ItemContent>
        <ItemActions>
          <Button variant="outline" size="sm">
            열기
          </Button>
        </ItemActions>
      </Item>
    );
  },
  code: `import { Item, ItemTitle, ItemContent } from "@unikit-bridge/ui";

<Item><ItemContent><ItemTitle>항목</ItemTitle></ItemContent></Item>`,
};

export const buttonGroupDemo: ShowcaseDemo = {
  Demo: function ButtonGroupDemo() {
    return (
      <ButtonGroup>
        <Button variant="outline">편집</Button>
        <Button variant="outline">복제</Button>
        <Button variant="outline">삭제</Button>
      </ButtonGroup>
    );
  },
  code: `import { ButtonGroup, Button } from "@unikit-bridge/ui";

<ButtonGroup><Button variant="outline">편집</Button></ButtonGroup>`,
};

export const fieldDemo: ShowcaseDemo = {
  Demo: function FieldDemo() {
    return (
      <Field>
        <FieldContent>
          <FieldLabel nativeID="demo-field">팀 이름</FieldLabel>
          <Input accessibilityLabelledBy="demo-field" placeholder="유니키팀" />
          <FieldDescription>언제든 바꿀 수 있어요.</FieldDescription>
        </FieldContent>
      </Field>
    );
  },
  code: `import { Field, FieldLabel, FieldDescription } from "@unikit-bridge/ui";

<Field><FieldLabel>라벨</FieldLabel></Field>`,
};

