import {
  AlertCircleIcon as LucideAlertCircleIcon,
  ArrowDownIcon as LucideArrowDownIcon,
  ArrowLeftIcon as LucideArrowLeftIcon,
  ArrowRightIcon as LucideArrowRightIcon,
  ArrowUpIcon as LucideArrowUpIcon,
  BoldIcon as LucideBoldIcon,
  CheckCircle2Icon as LucideCheckCircle2Icon,
  CheckIcon as LucideCheckIcon,
  ChevronDownIcon as LucideChevronDownIcon,
  ChevronLeftIcon as LucideChevronLeftIcon,
  ChevronRightIcon as LucideChevronRightIcon,
  ChevronUpIcon as LucideChevronUpIcon,
  CircleIcon as LucideCircleIcon,
  CodeIcon as LucideCodeIcon,
  GripVerticalIcon as LucideGripVerticalIcon,
  Heading1Icon as LucideHeading1Icon,
  Heading2Icon as LucideHeading2Icon,
  InfoIcon as LucideInfoIcon,
  ItalicIcon as LucideItalicIcon,
  ListIcon as LucideListIcon,
  ListOrderedIcon as LucideListOrderedIcon,
  Loader2Icon as LucideLoader2Icon,
  MinusIcon as LucideMinusIcon,
  MoreHorizontalIcon as LucideMoreHorizontalIcon,
  PanelLeftIcon as LucidePanelLeftIcon,
  Redo2Icon as LucideRedo2Icon,
  SearchIcon as LucideSearchIcon,
  StrikethroughIcon as LucideStrikethroughIcon,
  TextQuoteIcon as LucideTextQuoteIcon,
  Undo2Icon as LucideUndo2Icon,
  XCircleIcon as LucideXCircleIcon,
  XIcon as LucideXIcon,
  type LucideIcon,
} from "lucide-react";

import { cn } from "../lib/utils";
import type { IconProps } from "./types";

function wrapWebLucide(Icon: LucideIcon, defaultClassName = "size-4") {
  return function WebIcon({
    className,
    size,
    color,
    strokeWidth = 2,
    style,
    "aria-hidden": ariaHidden = true,
  }: IconProps) {
    return (
      <Icon
        className={className ? cn(defaultClassName, className) : defaultClassName}
        {...(size != null ? { size } : {})}
        color={color}
        strokeWidth={strokeWidth}
        aria-hidden={ariaHidden ? true : undefined}
        style={style as React.CSSProperties | undefined}
      />
    );
  };
}

const CheckIcon = wrapWebLucide(LucideCheckIcon);
const ChevronDownIcon = wrapWebLucide(LucideChevronDownIcon);
const ChevronUpIcon = wrapWebLucide(LucideChevronUpIcon);
const ChevronRightIcon = wrapWebLucide(LucideChevronRightIcon);
const ChevronLeftIcon = wrapWebLucide(LucideChevronLeftIcon);
const XIcon = wrapWebLucide(LucideXIcon);
const SearchIcon = wrapWebLucide(LucideSearchIcon);
const MinusIcon = wrapWebLucide(LucideMinusIcon);
const CircleIcon = wrapWebLucide(LucideCircleIcon);
const MoreHorizontalIcon = wrapWebLucide(LucideMoreHorizontalIcon);
const ArrowLeftIcon = wrapWebLucide(LucideArrowLeftIcon);
const ArrowRightIcon = wrapWebLucide(LucideArrowRightIcon);
const ArrowUpIcon = wrapWebLucide(LucideArrowUpIcon);
const ArrowDownIcon = wrapWebLucide(LucideArrowDownIcon);
const InfoIcon = wrapWebLucide(LucideInfoIcon);
const AlertCircleIcon = wrapWebLucide(LucideAlertCircleIcon);
const CheckCircle2Icon = wrapWebLucide(LucideCheckCircle2Icon);
const XCircleIcon = wrapWebLucide(LucideXCircleIcon);
const Loader2Icon = wrapWebLucide(LucideLoader2Icon);
const PanelLeftIcon = wrapWebLucide(LucidePanelLeftIcon);
const GripVerticalIcon = wrapWebLucide(LucideGripVerticalIcon);

const BoldIcon = wrapWebLucide(LucideBoldIcon);
const ItalicIcon = wrapWebLucide(LucideItalicIcon);
const StrikethroughIcon = wrapWebLucide(LucideStrikethroughIcon);
const Heading1Icon = wrapWebLucide(LucideHeading1Icon);
const Heading2Icon = wrapWebLucide(LucideHeading2Icon);
const ListIcon = wrapWebLucide(LucideListIcon);
const ListOrderedIcon = wrapWebLucide(LucideListOrderedIcon);
const TextQuoteIcon = wrapWebLucide(LucideTextQuoteIcon);
const CodeIcon = wrapWebLucide(LucideCodeIcon);
const Undo2Icon = wrapWebLucide(LucideUndo2Icon);
const Redo2Icon = wrapWebLucide(LucideRedo2Icon);

export {
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  XIcon,
  SearchIcon,
  MinusIcon,
  CircleIcon,
  MoreHorizontalIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  ArrowUpIcon,
  ArrowDownIcon,
  InfoIcon,
  AlertCircleIcon,
  CheckCircle2Icon,
  XCircleIcon,
  Loader2Icon,
  PanelLeftIcon,
  GripVerticalIcon,
  BoldIcon,
  ItalicIcon,
  StrikethroughIcon,
  Heading1Icon,
  Heading2Icon,
  ListIcon,
  ListOrderedIcon,
  TextQuoteIcon,
  CodeIcon,
  Undo2Icon,
  Redo2Icon,
};
