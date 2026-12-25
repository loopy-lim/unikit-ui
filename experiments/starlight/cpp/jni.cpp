#include <jni.h>
#include "segment_layout.h"

extern "C" JNIEXPORT jintArray JNICALL
Java_expo_modules_unikitstarlight_SegmentGeometry_compute(JNIEnv* env, jobject, jint width, jint height, jint count, jint gap, jboolean rtl) {
  unikit::Bounds bounds{};
  if (!unikit::layout_segments(width, height, count, gap, rtl, bounds)) {
    env->ThrowNew(env->FindClass("java/lang/IllegalArgumentException"), "Invalid segment layout dimensions or count");
    return nullptr;
  }
  auto result = env->NewIntArray(count * 4);
  if (result) env->SetIntArrayRegion(result, 0, count * 4, bounds.data());
  return result;
}
