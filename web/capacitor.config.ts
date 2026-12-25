import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.kalviontech.campusnoa',
  appName: 'CampusNoa',
  webDir: 'public',
  server: {
    url: 'https://campusnoa-schoolv1.netlify.app/login',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    backgroundColor: '#F2F2F7',
  },
};

export default config;
