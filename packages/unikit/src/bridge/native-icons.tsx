import { useEffect, useRef } from "react";
import { Animated, useAnimatedValue, View as RNView, type ViewStyle } from "react-native";
import { useResolveClassNames } from "uniwind";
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
} from "lucide-react-native";

import { cn } from "../lib/utils";
import {
  hasNativeTransitionClass,
  parseDurationMs,
  parseRotateDeg,
} from "./motion-registry";
import { EASE_OUT_EXPO, useReducedMotionNative } from "./native-motion";
import { resolveNativeStyle } from "./native-style";
import type { IconProps } from "./types";

function wrapNativeLucide(Icon: LucideIcon, defaultClassName = "size-4") {
  const wrapperProps = {
    className: cn("items-center justify-center", defaultClassName),
  } as Record<string, unknown>;
  const defaultSvgProps = {
    className: defaultClassName,
  } as Record<string, unknown>;

  return function NativeIcon({
    className,
    size = 16,
    color,
    strokeWidth = 2,
    style,
    "aria-hidden": ariaHidden = true,
  }: IconProps) {
    const numericSize =
      typeof size === "string" ? Number(size) || 16 : size;

    const resolvedStyles = useResolveClassNames(className ?? "");

    const resolvedColor = color ?? (resolvedStyles.color as string | undefined);
    const targetDeg = parseRotateDeg(className) ?? 0;
    const hasTransition = hasNativeTransitionClass(className);
    const durationMs = parseDurationMs(className, 200);
    const reducedMotion = useReducedMotionNative();
    const rotateVal = useAnimatedValue(targetDeg);
    const prevDegRef = useRef(targetDeg);

    useEffect(() => {
      if (prevDegRef.current === targetDeg) return;
      prevDegRef.current = targetDeg;
      if (!hasTransition || reducedMotion) {
        rotateVal.setValue(targetDeg);
        return;
      }
      Animated.timing(rotateVal, {
        toValue: targetDeg,
        duration: durationMs,
        easing: EASE_OUT_EXPO,
        useNativeDriver: true,
      }).start();
    }, [targetDeg, hasTransition, durationMs, reducedMotion, rotateVal]);

    const resolvedBaseStyle = resolveNativeStyle(style).resolvedStyle;
    const svgProps = className
      ? ({ className: cn(defaultClassName, className) } as Record<string, unknown>)
      : defaultSvgProps;

    const iconEl = (
      <Icon
        size={numericSize}
        color={resolvedColor}
        strokeWidth={strokeWidth}
        {...svgProps}
      />
    );

    if (hasTransition) {
      const rotateStr = rotateVal.interpolate({
        inputRange: [-360, 360],
        outputRange: ["-360deg", "360deg"],
      });
      return (
        <Animated.View
          aria-hidden={ariaHidden ? true : undefined}
          style={[resolvedBaseStyle, { transform: [{ rotate: rotateStr }] }] as never}
          {...wrapperProps}
        >
          {iconEl}
        </Animated.View>
      );
    }

    const mergedStyle =
      targetDeg !== 0
        ? [resolvedBaseStyle, { transform: [{ rotate: `${targetDeg}deg` }] }]
        : resolvedBaseStyle;

    return (
      <RNView
        aria-hidden={ariaHidden ? true : undefined}
        style={mergedStyle as ViewStyle}
        {...wrapperProps}
      >
        {iconEl}
      </RNView>
    );
  };
}

const CheckIcon = wrapNativeLucide(LucideCheckIcon);
const ChevronDownIcon = wrapNativeLucide(LucideChevronDownIcon);
const ChevronUpIcon = wrapNativeLucide(LucideChevronUpIcon);
const ChevronRightIcon = wrapNativeLucide(LucideChevronRightIcon);
const ChevronLeftIcon = wrapNativeLucide(LucideChevronLeftIcon);
const XIcon = wrapNativeLucide(LucideXIcon);
const SearchIcon = wrapNativeLucide(LucideSearchIcon);
const MinusIcon = wrapNativeLucide(LucideMinusIcon);
const CircleIcon = wrapNativeLucide(LucideCircleIcon);
const MoreHorizontalIcon = wrapNativeLucide(LucideMoreHorizontalIcon);
const ArrowLeftIcon = wrapNativeLucide(LucideArrowLeftIcon);
const ArrowRightIcon = wrapNativeLucide(LucideArrowRightIcon);
const ArrowUpIcon = wrapNativeLucide(LucideArrowUpIcon);
const ArrowDownIcon = wrapNativeLucide(LucideArrowDownIcon);
const InfoIcon = wrapNativeLucide(LucideInfoIcon);
const AlertCircleIcon = wrapNativeLucide(LucideAlertCircleIcon);
const CheckCircle2Icon = wrapNativeLucide(LucideCheckCircle2Icon);
const XCircleIcon = wrapNativeLucide(LucideXCircleIcon);
const Loader2Icon = wrapNativeLucide(LucideLoader2Icon);
const PanelLeftIcon = wrapNativeLucide(LucidePanelLeftIcon);
const GripVerticalIcon = wrapNativeLucide(LucideGripVerticalIcon);

const BoldIcon = wrapNativeLucide(LucideBoldIcon);
const ItalicIcon = wrapNativeLucide(LucideItalicIcon);
const StrikethroughIcon = wrapNativeLucide(LucideStrikethroughIcon);
const Heading1Icon = wrapNativeLucide(LucideHeading1Icon);
const Heading2Icon = wrapNativeLucide(LucideHeading2Icon);
const ListIcon = wrapNativeLucide(LucideListIcon);
const ListOrderedIcon = wrapNativeLucide(LucideListOrderedIcon);
const TextQuoteIcon = wrapNativeLucide(LucideTextQuoteIcon);
const CodeIcon = wrapNativeLucide(LucideCodeIcon);
const Undo2Icon = wrapNativeLucide(LucideUndo2Icon);
const Redo2Icon = wrapNativeLucide(LucideRedo2Icon);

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
