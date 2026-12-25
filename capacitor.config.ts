import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.barriodigital.marketinmobiliario',
  appName: 'Market Inmobiliario',
  webDir: 'www',
  server: {
    url: 'https://barriodigitaltepic-ui.github.io/MARKET-INMOBILIARIO/',
    cleartext: false,
    allowNavigation: [
      'barriodigitaltepic-ui.github.io',
      '*.supabase.co'
    ]
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
