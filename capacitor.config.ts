import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.geotag.attendance',
  appName: 'GeoTag Attendance',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  server: {
    // A secure local origin is required for camera and geolocation in WebView.
    androidScheme: 'https',
  },
}

export default config
