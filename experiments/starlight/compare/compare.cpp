#include "segment_layout.h"
#include <yoga/Yoga.h>
#include <chrono>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <cstdlib>

namespace {
constexpr int count = 3, height = 52, gap = 8, iterations = 20000;

bool yoga_row(int width, int height, int count, int gap, bool rtl, unikit::Bounds& bounds) {
  auto root = YGNodeNew();
  YGNodeStyleSetFlexDirection(root, YGFlexDirectionRow);
  YGNodeStyleSetWidth(root, width);
  YGNodeStyleSetHeight(root, height);
  YGNodeStyleSetGap(root, YGGutterColumn, gap);
  for (int i = 0; i < count; ++i) {
    auto child = YGNodeNew();
    YGNodeInsertChild(root, child, i);
    YGNodeStyleSetFlexBasis(child, 0);
    YGNodeStyleSetFlexGrow(child, 1);
    YGNodeStyleSetHeightPercent(child, 100);
  }
  YGNodeCalculateLayout(root, width, height, rtl ? YGDirectionRTL : YGDirectionLTR);
  for (int i = 0; i < count; ++i) {
    auto child = YGNodeGetChild(root, i);
    float x = YGNodeLayoutGetLeft(child), y = YGNodeLayoutGetTop(child);
    bounds[4*i] = std::lround(x);
    bounds[4*i+1] = std::lround(y);
    bounds[4*i+2] = std::lround(x + YGNodeLayoutGetWidth(child));
    bounds[4*i+3] = std::lround(y + YGNodeLayoutGetHeight(child));
  }
  YGNodeFreeRecursive(root);
  return true;
}

using Engine = decltype(&yoga_row);
std::uint64_t run(Engine engine) {
  std::uint64_t checksum = 0;
  for (int i = 0; i < iterations; ++i) {
    unikit::Bounds result{};
    if (!engine(240+i%161, height, count, gap, i%2, result)) std::abort();
    for (int j = 0; j < count*4; ++j) checksum += (j+1) * result[j];
  }
  return checksum;
}
}

int main() {
  for (int w = 240; w <= 400; ++w) for (bool rtl : {false, true}) {
    unikit::Bounds a{}, b{};
    yoga_row(w, height, count, gap, rtl, a);
    if (!unikit::layout_segments(w, height, count, gap, rtl, b) || a != b) {
      std::fprintf(stderr, "Geometry mismatch at width %d, rtl %d\n", w, rtl);
      return 1;
    }
  }
  std::puts("round,engine,iterations,microseconds,checksum");
  const auto expected = run(yoga_row);
  for (int round = -1; round < 7; ++round) {
    for (int turn = 0; turn < 2; ++turn) {
      bool starlight = ((round+1+turn) % 2) == 0;
      auto start = std::chrono::steady_clock::now();
      auto checksum = run(starlight ? unikit::layout_segments : yoga_row);
      auto elapsed = std::chrono::duration_cast<std::chrono::microseconds>(std::chrono::steady_clock::now()-start).count();
      if (checksum != expected) return 2;
      if (round >= 0) std::printf("%d,%s,%d,%lld,%llu\n", round, starlight ? "starlight" : "yoga", iterations, static_cast<long long>(elapsed), static_cast<unsigned long long>(checksum));
    }
  }
}
