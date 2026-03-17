export default {
  expo: {
    name: "AurraLIS",
    slug: "aurralis-parent",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/icon.png",
    userInterfaceStyle: "light",
    newArchEnabled: true,
    splash: {
      image: "./assets/splash-icon.png",
      resizeMode: "contain",
      backgroundColor: "#1E3770",
    },
    ios: {
      supportsTablet: true,
      bundleIdentifier: "com.aurralis.parent",
    },
    android: {
      adaptiveIcon: {
        foregroundImage: "./assets/adaptive-icon.png",
        backgroundColor: "#FDFCF8",
      },
      edgeToEdgeEnabled: true,
      predictiveBackGestureEnabled: false,
      package: "com.aurralis.parent",
    },
    web: {
      favicon: "./assets/favicon.png",
    },
    plugins: [
      "expo-router",
      "expo-font",
      "expo-splash-screen",
      [
        "expo-notifications",
        {
          icon: "./assets/icon.png",
          color: "#4A4E69",
          defaultChannel: "default",
        },
      ],
    ],
    scheme: "aurralis",
    extra: {
      supabase: {
        url: process.env.SUPABASE_URL,
        anonKey: process.env.SUPABASE_ANON_KEY,
      },
      // EAS project UUID — from expo.dev → your project → settings
      easProjectId: process.env.EAS_PROJECT_ID,
    },
  },
};
