#include "segment_layout.h"
#include <algorithm>
#include <cmath>
#include <cstdio>

int main() {
  unikit::Bounds b{};
  for (bool rtl : {false, true}) {
    for (int width : {0, 11, 300, 323}) {
      for (int count : {1, 3, unikit::max_segments}) {
        if (!unikit::layout_segments(width, 48, count, 12, rtl, b)) return 1;
        const int gap = count == 1 ? 0 : std::min(12, width / (count-1));
        const double step = (width - gap * (count-1)) / double(count);
        for (int i = 0; i < count; ++i) {
          const int column = rtl ? count-1-i : i;
          const double x = column * (step + gap);
          if (std::abs(b[4*i]-x) > 0.51 || std::abs(b[4*i+2]-x-step) > 0.51 || b[4*i+1] != 0 || b[4*i+3] != 48) {
            std::fprintf(stderr, "width=%d count=%d rtl=%d i=%d actual=[%d,%d,%d,%d] expected=[%.2f,0,%.2f,48]\n",width,count,rtl,i,b[4*i],b[4*i+1],b[4*i+2],b[4*i+3],x,x+step);
            return 2;
          }
        }
      }
    }
  }
  return !(unikit::layout_segments(0, 0, 0, 0, false, b) && !unikit::layout_segments(10, 10, 17, 0, false, b));
}
