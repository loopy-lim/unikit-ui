const { withMainApplication } = require("expo/config-plugins");
const { mergeContents } = require("@expo/config-plugins/build/utils/generateCode");

module.exports = (config) => withMainApplication(config, (config) => {
  const application = config.modResults;
  if (application.language !== "kt") {
    throw new Error("with-pointer-events requires an Expo Kotlin MainApplication");
  }
  application.contents = mergeContents({
    src: application.contents,
    newSrc: "import com.facebook.react.config.ReactFeatureFlags",
    tag: "unikit-pointer-events-import",
    anchor: /^import com\.facebook\.react\.ReactApplication$/m,
    offset: 1,
    comment: "//",
  }).contents;
  application.contents = mergeContents({
    src: application.contents,
    newSrc: "    ReactFeatureFlags.dispatchPointerEvents = true",
    tag: "unikit-pointer-events-enable",
    anchor: /^\s*super\.onCreate\(\)\s*$/m,
    offset: 1,
    comment: "//",
  }).contents;
  return config;
});
