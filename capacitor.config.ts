import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.musictouch.app',
  appName: 'MusicTouch',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: true,
  },
  android: {
    buildOptions: {
      keystorePath: undefined,
      keystoreAlias: undefined,
    },
    allowMixedContent: true,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    // Target Android 14 (API Level 34)
    minSdkVersion: 24,
    compileSdkVersion: 34,
    targetSdkVersion: 34,
  } as any,
};

export default config;
