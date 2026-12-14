# Android Release Security, ProGuard & Keystore Guide

1. **Generate 30-Year Release Keystore** (run once on your secure machine):
   ```bash
   cd apps/mobile
   bash scripts/generate-release-keystore.sh
   cp android/keystore.properties.example android/keystore.properties
   ```
   Fill in your strong passwords in `android/keystore.properties` (gitignored) and store `jaydev-namkeens-release.keystore` in an encrypted vault.
2. **Build Universal Hardened Release AAB (ProGuard/R8 + Resource Shrinking)**:
   ```bash
   cd apps/mobile/android
   ./gradlew bundleRelease
   ```
3. **Firebase & Google Sign-In SHA-1 / SHA-256**:
   Run `keytool -list -v -keystore android/app/jaydev-namkeens-release.keystore -alias jaydev-namkeens-release` and add both SHA-1 and SHA-256 fingerprints to Firebase Console → Project Settings → Android App so Firebase Google Sign-In and FCM push notifications work in release builds.
