const { withMainActivity } = require("expo/config-plugins");
const { mergeContents } = require("@expo/config-plugins/build/utils/generateCode");

const requestDisplayMode = `    val activeDisplay = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) display else windowManager.defaultDisplay
    activeDisplay?.let { screen ->
      val current = screen.mode
      val preferred = screen.supportedModes
        .filter { it.physicalWidth == current.physicalWidth && it.physicalHeight == current.physicalHeight && it.refreshRate <= 120.01f }
        .maxByOrNull { it.refreshRate }
      if (preferred != null) {
        window.attributes = window.attributes.apply { preferredDisplayModeId = preferred.modeId }
      }
    }`;

module.exports = (config) => withMainActivity(config, (config) => {
  const activity = config.modResults;
  if (activity.language !== "kt") {
    throw new Error("with-preferred-refresh-rate requires an Expo Kotlin MainActivity");
  }
  activity.contents = mergeContents({
    src: activity.contents,
    newSrc: requestDisplayMode,
    tag: "unikit-preferred-refresh-rate",
    anchor: /^\s*super\.onCreate\(null\)\s*$/m,
    offset: 1,
    comment: "//",
  }).contents;
  return config;
});
