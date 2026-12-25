import * as React from "react";
import { Button, Image, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Image as SvgImage } from "react-native-svg";
import { File, Paths } from "expo-file-system";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { useLocalSearchParams } from "expo-router";
import {
  imageCropper,
  type ImageCropperState,
} from "@ui-sdk/core/image-cropper";
import {
  useSdkPart,
  useSdkPrimitive,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

type Source = { uri: string; width: number; height: number };

function Crop({ source }: { source: Source }) {
  const instance = useSdkPrimitive(imageCropper, {
    src: source.uri,
    maxZoom: 2,
  });
  const image = useSdkPart(instance, "image");
  const { snapshot } = useSdkPart(instance, "root");
  const { crop } = snapshot as ImageCropperState;
  const scale = Math.min(1, 240 / source.width, 180 / source.height);
  const start = React.useRef({ x: 0, y: 0, pageX: 0, pageY: 0 });
  const [status, setStatus] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const save = async () => {
    if (!crop || saving) return;
    setSaving(true);
    try {
      const context = ImageManipulator.manipulate(source.uri);
      try {
        context.crop({ originX: crop.x, originY: crop.y, width: crop.width, height: crop.height });
        const image = await context.renderAsync();
        try {
          const result = await image.saveAsync({ format: SaveFormat.PNG });
          const temporary = new File(result.uri);
          try {
            await temporary.copy(new File(Paths.cache, "unikit-51-crop.png"), { overwrite: true });
          } finally {
            await temporary.delete();
          }
          setStatus(`PNG 저장: ${result.width}x${result.height}`);
        } finally {
          image.release();
        }
      } finally {
        context.release();
      }
    } catch (error) {
      setStatus(String(error));
    } finally {
      setSaving(false);
    }
  };
  return (
    <View style={{ gap: 8 }}>
      <View
        style={{ width: source.width * scale, height: source.height * scale }}
      >
        <Image
          source={{ uri: source.uri }}
          style={{ width: "100%", height: "100%" }}
          onLoad={({ nativeEvent }) => {
            const { width, height } = nativeEvent.source;
            Object.assign(image.sdkElement, {
              naturalWidth: width,
              naturalHeight: height,
              complete: true,
            });
            image.fire("load");
          }}
          onError={() => image.fire("error")}
        />
        {crop && (
          <View
            testID="crop-selection"
            accessible
            accessibilityLabel="자르기 영역"
            style={{
              position: "absolute",
              left: crop.x * scale,
              top: crop.y * scale,
              width: crop.width * scale,
              height: crop.height * scale,
              borderColor: "white",
              borderWidth: 2,
            }}
            onStartShouldSetResponder={() => true}
            onResponderGrant={({ nativeEvent }) => {
              start.current = {
                x: crop.x,
                y: crop.y,
                pageX: nativeEvent.pageX,
                pageY: nativeEvent.pageY,
              };
            }}
            onResponderMove={({ nativeEvent }) => {
              const origin = start.current;
              instance.api.setCrop(
                {
                  ...crop,
                  x: Math.round(
                    Math.max(
                      0,
                      Math.min(
                        source.width - crop.width,
                        origin.x + (nativeEvent.pageX - origin.pageX) / scale,
                      ),
                    ),
                  ),
                  y: Math.round(
                    Math.max(
                      0,
                      Math.min(
                        source.height - crop.height,
                        origin.y + (nativeEvent.pageY - origin.pageY) / scale,
                      ),
                    ),
                  ),
                },
                { reason: "drag" },
              );
            }}
          />
        )}
      </View>
      {crop && (
        <>
          <Text>
            영역: {crop.width}x{crop.height} @ {crop.x},{crop.y}
          </Text>
          <Button title="두 배 확대" onPress={() => instance.api.setZoom(2)} />
          <Svg
            width={Math.min(crop.width, 120)}
            height={(Math.min(crop.width, 120) * crop.height) / crop.width}
            viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}
          >
            <SvgImage
              href={{ uri: source.uri }}
              width={source.width}
              height={source.height}
            />
          </Svg>
          <Button title="PNG 저장" disabled={saving} onPress={() => void save()} />
          <Text>{status}</Text>
        </>
      )}
    </View>
  );
}

export default function CropCoverage() {
  const { folder } = useLocalSearchParams<{ folder?: string }>();
  const [source, setSource] = React.useState<Source | null>(null);
  const [error, setError] = React.useState("");
  const choose = async () => {
    const pick = await File.pickFileAsync({
      mimeTypes: ["image/png"],
      initialUri: folder === "documents" ? Paths.document.uri : undefined,
    });
    if (pick.canceled) return;
    if (pick.result.size > 1024 * 1024)
      throw Error("1 MiB 이하 PNG만 선택하세요");
    const uri = `data:image/png;base64,${await pick.result.base64()}`;
    const { width, height } = await Image.getSize(uri);
    if (Math.max(width, height) > 1024)
      throw Error("가로와 세로가 1024 이하인 PNG만 선택하세요");
    setError("");
    setSource({ uri, width, height });
  };
  return (
    <SafeAreaView
      style={{ flex: 1, padding: 16, gap: 8, backgroundColor: "white" }}
    >
      <Button
        title="PNG 선택"
        onPress={() => void choose().catch((e) => setError(String(e)))}
      />
      {error && <Text>{error}</Text>}
      {source && <Crop key={source.uri} source={source} />}
    </SafeAreaView>
  );
}
