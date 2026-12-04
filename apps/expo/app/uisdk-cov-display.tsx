import * as React from "react";
import { Button, Image, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { avatar } from "@ui-sdk/core/avatar";
import { meter } from "@ui-sdk/core/meter";
import { progress } from "@ui-sdk/core/progress";
import { separator } from "@ui-sdk/core/separator";
import {
  useSdkPart,
  useSdkPrimitive,
  type SdkPrimitiveInstance,
} from "@unikit-bridge/ui/behaviors/ui-sdk-renderer";

const goodImage =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGPwd3sKAAJiAXvBJn9xAAAAAElFTkSuQmCC";
const brokenImage = "data:image/png;base64,AAAA";

function ProfileImage({
  instance,
  uri,
}: {
  instance: SdkPrimitiveInstance;
  uri: string;
}) {
  const image = useSdkPart(instance, "image");
  React.useLayoutEffect(() => {
    image.sdkElement?.setAttribute("src", uri);
  }, [image.sdkElement, uri]);
  return (
    <Image
      source={{ uri }}
      accessible={!image.domAttrs["aria-hidden"]}
      accessibilityLabel="프로필 사진"
      style={{
        width: 32,
        height: 32,
        opacity: image.domAttrs["aria-hidden"] ? 0 : 1,
      }}
      onLoad={() => image.fire("load")}
      onError={() => image.fire("error")}
    />
  );
}

function Profile() {
  const instance = useSdkPrimitive(avatar, {});
  const root = useSdkPart(instance, "root");
  const fallback = useSdkPart(instance, "fallback");
  const [uri, setUri] = React.useState(goodImage);
  return (
    <View>
      <Text>Avatar: {String(root.snapshot.loadingStatus)}</Text>
      {fallback.showing && <Text>대체 이미지</Text>}
      <ProfileImage key={uri} instance={instance} uri={uri} />
      <Button
        title="이미지 변경"
        onPress={() => setUri(uri === goodImage ? brokenImage : goodImage)}
      />
    </View>
  );
}

function Gauge({ instance }: { instance: SdkPrimitiveInstance }) {
  const { domAttrs } = useSdkPart(instance, "root");
  const { snapshot } = useSdkPart(instance, "indicator");
  const role = domAttrs.role as "meter" | "progressbar";
  const text = domAttrs["aria-valuetext"];
  const percent = snapshot.percent;
  const current = domAttrs["aria-valuenow"];
  return (
    <View>
      <Text>
        {role}: {text ?? "indeterminate"}
      </Text>
      <View
        key={current === undefined ? "indeterminate" : "determinate"}
        accessible
        role={role}
        accessibilityLabel={role}
        accessibilityValue={{
          min: Number(domAttrs["aria-valuemin"]),
          max: Number(domAttrs["aria-valuemax"]),
          now: current === undefined ? undefined : Number(current),
          text,
        }}
        style={{ height: 12, backgroundColor: "#ddd" }}
      >
        {typeof percent === "number" && (
          <View
            style={{
              height: 12,
              width: `${percent}%`,
              backgroundColor: "#345",
            }}
          />
        )}
      </View>
    </View>
  );
}

export default function DisplayCoverage() {
  const [alternate, change] = React.useReducer((v) => !v, false);
  const meterInstance = useSdkPrimitive(meter, {
    value: alternate ? 70 : 40,
    locale: "en-US",
  });
  const progressInstance = useSdkPrimitive(progress, {
    value: alternate ? null : 30,
    locale: "en-US",
  });
  const [decorative, decorate] = React.useReducer((v) => !v, false);
  const separatorInstance = useSdkPrimitive(separator, {
    decorative,
    orientation: alternate ? "vertical" : "horizontal",
  });
  const { domAttrs } = useSdkPart(separatorInstance, "root");
  const vertical = domAttrs["data-orientation"] === "vertical";
  return (
    <SafeAreaView
      style={{ flex: 1, padding: 16, gap: 10, backgroundColor: "white" }}
    >
      <Gauge instance={meterInstance} />
      <Gauge instance={progressInstance} />
      <Text>
        {domAttrs.role}: {domAttrs["data-orientation"]}
      </Text>
      <View
        key={domAttrs.role}
        accessible={!decorative}
        accessibilityElementsHidden={decorative}
        importantForAccessibility={decorative ? "no-hide-descendants" : "yes"}
        role={domAttrs.role as "none" | "separator"}
        accessibilityLabel={decorative ? undefined : "구분선"}
        style={{
          width: vertical ? 2 : "100%",
          height: vertical ? 32 : 2,
          backgroundColor: "#345",
        }}
      />
      <Button title="값과 방향 변경" onPress={change} />
      <Button title="장식 전환" onPress={decorate} />
      <Profile />
    </SafeAreaView>
  );
}
