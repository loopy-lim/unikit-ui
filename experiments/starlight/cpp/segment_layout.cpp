#include "segment_layout.h"
#include "core/include/starlight_standalone/starlight.h"
#include <algorithm>
#include <cmath>
#include <memory>

namespace unikit {
bool layout_segments(int width, int height, int count, int gap, bool rtl, Bounds& bounds) {
  if (width < 0 || height < 0 || count < 0 || count > max_segments || gap < 0) return false;
  if (count == 0) return true;
  std::unique_ptr<StarlightNode, decltype(&SLNodeFreeRecursive)> root(SLNodeNew(), SLNodeFreeRecursive);
  SLNodeStyleSetDisplay(root.get(), SLDisplayFlex);
  SLNodeStyleSetFlexDirection(root.get(), SLFlexDirectionRow);
  SLNodeStyleSetWidth(root.get(), width);
  SLNodeStyleSetHeight(root.get(), height);
  SLNodeStyleSetGap(root.get(), SLGapColumn, count == 1 ? 0 : std::min(gap, width / (count - 1)));
  for (int i = 0; i < count; ++i) {
    auto child = SLNodeNew();
    SLNodeInsertChild(root.get(), child, -1);
    SLNodeStyleSetFlexBasis(child, 0);
    SLNodeStyleSetFlexGrow(child, 1);
    SLNodeStyleSetHeightPercent(child, 100);
  }
  SLNodeCalculateLayout(root.get(), width, height, rtl ? SLDirectionRTL : SLDirectionLTR);
  for (int i = 0; i < count; ++i) {
    auto child = SLNodeGetChild(root.get(), i);
    float x = SLNodeLayoutGetLeft(child), y = SLNodeLayoutGetTop(child);
    bounds[4*i] = std::lround(x);
    bounds[4*i+1] = std::lround(y);
    bounds[4*i+2] = std::lround(x + SLNodeLayoutGetWidth(child));
    bounds[4*i+3] = std::lround(y + SLNodeLayoutGetHeight(child));
  }
  return true;
}
}
