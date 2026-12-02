#pragma once

#include <array>

namespace unikit {
constexpr int max_segments = 16;
using Bounds = std::array<int, max_segments * 4>;
bool layout_segments(int width, int height, int count, int gap, bool rtl, Bounds& bounds);
}
