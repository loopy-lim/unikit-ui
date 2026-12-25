const { withAppBuildGradle } = require("expo/config-plugins");
const { mergeContents } = require("@expo/config-plugins/build/utils/generateCode");

const inputs = `tasks.withType(com.facebook.react.tasks.BundleHermesCTask).configureEach {
    inputs.files(rootProject.fileTree("../../../packages/unikit") { include "src/**", "package.json" })
        .withPropertyName("unikitSources").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.files(rootProject.fileTree("../../../fixtures/parity"))
        .withPropertyName("unikitFixtures").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.files(rootProject.fileTree("..") { include "*.css" })
        .withPropertyName("appStyles").withPathSensitivity(PathSensitivity.RELATIVE)
    inputs.file(rootProject.file("../../../bun.lock")).withPropertyName("workspaceLock")
}`;

module.exports = config => withAppBuildGradle(config, config => {
  const gradle = config.modResults;
  if (gradle.language !== "groovy") throw new Error("UniKit Android bundle inputs require Groovy build.gradle");
  gradle.contents = mergeContents({ src: gradle.contents, newSrc: inputs, tag: "unikit-bundle-inputs",
    anchor: /^react \{/m, offset: 0, comment: "//" }).contents;
  return config;
});
