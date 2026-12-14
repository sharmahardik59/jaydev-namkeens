import os
from pathlib import Path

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
print("Configured release signing in app/build.gradle")
