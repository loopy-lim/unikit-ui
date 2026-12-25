import { setTheme, Text } from "nsh";
import { Button as NativeButton } from "nsh/base";
import { darkTokens, lightTokens, type UnikitThemeTokens } from "../src/theme/tokens";

export { Scroll as ScrollArea } from "nsh";
export {
  Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger,
  AlertDialog, Avatar, Calendar, Carousel, CarouselContent, CarouselItem,
  CarouselNext, CarouselPrevious, Collapsible, Combobox, Command, ContextMenu,
  Dialog, HoverCard, Menu as DropdownMenu, MenuItem as DropdownMenuItem,
  MenuItem as ContextMenuItem, Pagination, Popover, ResizablePanel, ResizablePanelGroup,
  Select, Sheet, Tab, Tabs, Table, TableBody, TableCell, TableHead, TableHeader,
  TableRow, Toggle, ToggleGroup, Tooltip,
} from "nsh/base";
export {
  Action, Alert, AspectRatio, Attachment, Badge, Body, Bubble, ButtonGroup, Card,
  Direction, Empty, Field, Hint, InputGroup, Item, Kbd, Label, Marker, Message,
  Separator, Skeleton, Spinner, TextField as Input, Textarea, control, panel, row,
} from "./Primitives";
export {
  CheckboxField as Checkbox, CodeInput as InputOTP, Meter as Progress,
  RadioChoices as RadioGroup, RangeSlider as Slider, SwitchField as Switch,
} from "./Inputs";
export { Form, NativeSelect } from "./Forms";
export { createDesktopForm as createForm } from "./DesktopForms";
export { MenuBar as Menubar, NavigationMenu } from "./DesktopNavigation";
export { Breadcrumb, MessageScroller, Sidebar } from "./Workspace";
export { Drawer } from "./Overlays";
export { Toaster, useToast } from "./DesktopFeedback";
export { Chart, type ChartPoint, EditorToolbar } from "./Studio";

function nativeTokens(tokens: UnikitThemeTokens) {
  return Object.fromEntries(Object.entries(tokens).map(([name, value]) => [
    name.slice(2), name === "--radius" ? value : `hsl(${value})`,
  ]));
}

export function applyTheme(): void {
  setTheme({ cssVars: { light: nativeTokens(lightTokens), dark: nativeTokens(darkTokens) } });
}

export function Button(props: { title: string; onPress: () => void }) {
  return (
    <NativeButton accessibilityLabel={props.title} onPress={props.onPress} class="min-h-11 items-center justify-center rounded-(--radius) bg-primary px-4 focus-visible:ring-2 focus-visible:ring-ring">
      <Text class="text-sm font-medium text-primary-foreground">{props.title}</Text>
    </NativeButton>
  );
}
