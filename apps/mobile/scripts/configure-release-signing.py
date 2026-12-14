import os
from pathlib import Path

# 1. Force Kotlin 1.9.25 in gradle.properties and root build.gradle for Compose Compiler 1.5.15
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

root_gradle = Path("build.gradle")
if root_gradle.exists():
    rtext = root_gradle.read_text(encoding="utf-8")
    rtext = rtext.replace("1.9.24", "1.9.25")
    rtext = rtext.replace(
        "classpath('org.jetbrains.kotlin:kotlin-gradle-plugin')",
        "classpath('org.jetbrains.kotlin:kotlin-gradle-plugin:1.9.25')",
    )
    rtext = rtext.replace(
        'classpath("org.jetbrains.kotlin:kotlin-gradle-plugin")',
        'classpath("org.jetbrains.kotlin:kotlin-gradle-plugin:1.9.25")',
    )
    rtext += (
        "\nsubprojects {\n"
        "    tasks.withType(org.jetbrains.kotlin.gradle.tasks.KotlinCompile).configureEach {\n"
        "        kotlinOptions {\n"
        "            freeCompilerArgs += ['-P', 'plugin:androidx.compose.compiler.plugins.kotlin:suppressKotlinVersionCompatibilityCheck=1.9.24']\n"
        "        }\n"
        "    }\n"
        "}\n"
    )
    root_gradle.write_text(rtext, encoding="utf-8")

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
print("Configured Kotlin 1.9.25 + Compose compatibility and release signing in Android Gradle files")
