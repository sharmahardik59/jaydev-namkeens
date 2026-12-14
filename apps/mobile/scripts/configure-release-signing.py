import os
from pathlib import Path

# 1. Align Kotlin version to 1.9.25 for Compose Compiler 1.5.15 (Expo SDK 52)
props_path = Path("gradle.properties")
if props_path.exists():
    props = props_path.read_text(encoding="utf-8")
    if "android.kotlinVersion=" in props:
        lines = [
            "android.kotlinVersion=1.9.25" if ln.startswith("android.kotlinVersion=") else ln
            for ln in props.splitlines()
        ]
        props = "\n".join(lines) + "\n"
    else:
        props += "\nandroid.kotlinVersion=1.9.25\n"
    props_path.write_text(props, encoding="utf-8")

# 2. Configure 30-year release keystore signing in app/build.gradle
gradle_path = Path("app/build.gradle")
text = gradle_path.read_text(encoding="utf-8")

store_pw = os.environ["KEYSTORE_PASSWORD"]
key_alias = os.environ["KEY_ALIAS"]
key_pw = os.environ["KEY_PASSWORD"]

release_block = (
    "        release {\n"
    "            storeFile file('jaydev-namkeens-release.keystore')\n"
    f"            storePassword '{store_pw}'\n"
    f"            keyAlias '{key_alias}'\n"
    f"            keyPassword '{key_pw}'\n"
    "        }"
)

if "signingConfigs {" in text:
    before, after = text.split("signingConfigs {", 1)
    if "release {" not in after.split("buildTypes {", 1)[0]:
        text = before + "signingConfigs {\n" + release_block + "\n" + after

text = text.replace(
    "signingConfig signingConfigs.debug\n            minifyEnabled",
    "signingConfig signingConfigs.release\n            minifyEnabled",
)
gradle_path.write_text(text, encoding="utf-8")
print("Configured Kotlin 1.9.25 and release signing in Android Gradle files")
