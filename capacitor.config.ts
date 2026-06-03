import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.musictouch.app',
  appName: 'Music Touch',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
