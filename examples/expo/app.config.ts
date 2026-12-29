import { withAndroidManifest } from "expo/config-plugins";
import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Muse",
  slug: "muse-example",
  version: "0.1.0",
  platforms: ["ios", "android"],
  userInterfaceStyle: "light",
  ios: {
    bundleIdentifier: "dev.muse.example",
    infoPlist: {
      NSAppTransportSecurity: { NSAllowsArbitraryLoads: true },
      NSLocalNetworkUsageDescription: "The played model is on your computer.",
    },
  },
  android: { package: "dev.muse.example" },
};

// The server on your computer has no certificate, and a release build asks nobody without one. An app for the store leaves this out, and `NSAllowsArbitraryLoads` too.
export default withAndroidManifest(config, (android) => {
  for (const application of android.modResults.manifest.application ?? []) {
    application.$["android:usesCleartextTraffic"] = "true";
  }

  return android;
});
