#!/usr/bin/env bash
set -euo pipefail

# Generates a 30-year (10,950 days) RSA-4096 PKCS12 Android Release Keystore
KEYSTORE_PATH="android/app/jaydev-namkeens-release.keystore"
KEY_ALIAS="jaydev-namkeens-release"

echo "Generating 30-year RSA-4096 release keystore at ${KEYSTORE_PATH}..."
keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore "${KEYSTORE_PATH}" \
  -alias "${KEY_ALIAS}" \
  -keyalg RSA \
  -keysize 4096 \
  -validity 10950 \
  -dname "CN=Jaydev Namkeens, OU=Wholesale Operations, O=Jaydev Namkeens, L=Sihunj Chowkdi, ST=Gujarat, C=IN"

cat << 'EOF' > android/keystore.properties.example
storeFile=jaydev-namkeens-release.keystore
storePassword=REPLACE_WITH_STRONG_STORE_PASSWORD
keyAlias=jaydev-namkeens-release
keyPassword=REPLACE_WITH_STRONG_KEY_PASSWORD
EOF

echo "Done! Copy android/keystore.properties.example -> android/keystore.properties (gitignored) and back up ${KEYSTORE_PATH} securely."
