import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'it.gt4specii.nuzlocke',
  appName: 'GT4 Nuzlocke',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
  },
};

export default config;
