#!/usr/bin/env bash
set -euo pipefail

echo "Building Qalam web assets..."
npm run build

if [ ! -d "android" ]; then
  echo "Adding Capacitor Android platform..."
  npx cap add android
fi

echo "Applying Android template overrides..."
node scripts/setup-android.mjs

echo "Syncing Capacitor Android..."
npx cap sync android

echo "Done. You can now build the APK with:"
echo "  cd android && ./gradlew assembleDebug"
