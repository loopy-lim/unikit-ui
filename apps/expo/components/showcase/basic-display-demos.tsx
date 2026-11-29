import { Stack } from "./basic-controls-demos";

import {
  Text,
  View,
} from "@unikit-bridge/ui/primitives";
import {
  Inbox,
  Star,
} from "lucide-react-native";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  AspectRatio,
  Avatar,
  AvatarFallback,
  AvatarGroup,
  AvatarGroupCount,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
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
  Pagination,
  PaginationContent,
  PaginationEllipsis,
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

export function AlertDemo() {
  return (
    <Stack>
      <Alert>
        <AlertTitle>저장 완료</AlertTitle>
        <AlertDescription>변경사항이 안전하게 저장됐어요.</AlertDescription>
      </Alert>
      <Alert variant="destructive">
        <AlertTitle>주의</AlertTitle>
        <AlertDescription>이 작업은 되돌릴 수 없어요.</AlertDescription>
      </Alert>
    </Stack>
  );
}

export function AvatarDemo() {
  return (
    <View className="flex flex-row flex-wrap items-center gap-3">
      <Avatar>
        <AvatarFallback>홍</AvatarFallback>
      </Avatar>
      <Avatar size="lg">
        <AvatarFallback>유</AvatarFallback>
      </Avatar>
      <AvatarGroup>
        <Avatar>
          <AvatarFallback>김</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>이</AvatarFallback>
        </Avatar>
        <Avatar>
          <AvatarFallback>박</AvatarFallback>
        </Avatar>
        <AvatarGroupCount>+5</AvatarGroupCount>
      </AvatarGroup>
    </View>
  );
}

export function EmptyDemo() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Inbox size={28} className="text-muted-foreground" />
        </EmptyMedia>
        <EmptyTitle>아직 항목이 없어요</EmptyTitle>
        <EmptyDescription>첫 번째 항목을 추가해 보세요.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button size="sm">항목 추가</Button>
      </EmptyContent>
    </Empty>
  );
}

export function BreadcrumbDemo() {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink onPress={() => {}}>홈</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink onPress={() => {}}>문서</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>컴포넌트</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function PaginationDemo() {
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            onPress={() => {}}
            label="이전"
            accessibilityLabel="이전 페이지로 이동"
          />
        </PaginationItem>
        <PaginationItem>
          <PaginationLink onPress={() => {}}>1</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink isActive onPress={() => {}}>
            2
          </PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationLink onPress={() => {}}>3</PaginationLink>
        </PaginationItem>
        <PaginationItem>
          <PaginationEllipsis />
        </PaginationItem>
        <PaginationItem>
          <PaginationNext
            onPress={() => {}}
            label="다음"
            accessibilityLabel="다음 페이지로 이동"
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

export function TableDemo() {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>이름</TableHead>
          <TableHead>역할</TableHead>
          <TableHead>상태</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell>홍길동</TableCell>
          <TableCell>관리자</TableCell>
          <TableCell>활성</TableCell>
        </TableRow>
        <TableRow>
          <TableCell>김철수</TableCell>
          <TableCell>편집자</TableCell>
          <TableCell>대기</TableCell>
        </TableRow>
      </TableBody>
      <TableCaption>팀 구성원 2명</TableCaption>
    </Table>
  );
}

export function AspectRatioDemo() {
  return (
    <AspectRatio ratio={2} className="w-40 overflow-hidden rounded-md">
      <View className="flex h-full w-full items-center justify-center bg-muted">
        <Text className="font-sans text-sm text-muted-foreground">2:1 비율</Text>
      </View>
    </AspectRatio>
  );
}

export function ItemDemo() {
  return (
    <Item variant="outline">
      <ItemMedia variant="icon">
        <Star size={16} className="text-muted-foreground" />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>즐겨찾는 프로젝트</ItemTitle>
        <ItemDescription>
          어디서나 같은 모습으로 열리는 UniKit UI예요.
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button variant="outline" size="sm">
          열기
        </Button>
      </ItemActions>
    </Item>
  );
}

export function FieldDemo() {
  return (
    <Field>
      <FieldContent>
        <FieldLabel nativeID="unikit-label-field-team">팀 이름</FieldLabel>
        <Input
          accessibilityLabelledBy="unikit-label-field-team"
          placeholder="예: 유니키팀"
        />
        <FieldDescription>팀 이름은 언제든 바꿀 수 있어요.</FieldDescription>
      </FieldContent>
    </Field>
  );
}

