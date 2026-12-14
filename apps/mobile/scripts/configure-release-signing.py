import os
import shutil
from pathlib import Path

# 1. Force Kotlin 1.9.25 and Old Arch (newArchEnabled=false) in gradle.properties
props_path = Path("gradle.properties")
if props_path.exists():
    props = props_path.read_text(encoding="utf-8")
    lines = props.splitlines()
    found_kotlin = False
    found_arch = False
    new_lines = []
    for ln in lines:
        if ln.startswith("android.kotlinVersion="):
            new_lines.append("android.kotlinVersion=1.9.25")
            found_kotlin = True
        elif ln.startswith("newArchEnabled="):
            new_lines.append("newArchEnabled=false")
            found_arch = True
        else:
            new_lines.append(ln)
    if not found_kotlin:
        new_lines.append("android.kotlinVersion=1.9.25")
    if not found_arch:
        new_lines.append("newArchEnabled=false")
    props_path.write_text("\n".join(new_lines) + "\n", encoding="utf-8")

# 2. Ensure google-services.json is present in android/app/
src_gs = Path("../google-services.json")
dst_gs = Path("app/google-services.json")
if src_gs.exists() and not dst_gs.exists():
    shutil.copy2(src_gs, dst_gs)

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
    if "com.google.gms:google-services" not in rtext and "dependencies {" in rtext:
        rtext = rtext.replace(
            "dependencies {",
            "dependencies {\n        classpath('com.google.gms:google-services:4.4.2')",
            1,
        )
    if "suppressKotlinVersionCompatibilityCheck" not in rtext:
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

# 3. Configure 30-year release keystore signing and Google Services plugin in app/build.gradle
gradle_path = Path("app/build.gradle")
text = gradle_path.read_text(encoding="utf-8")

if "com.google.gms.google-services" not in text:
    text = text.replace(
        'apply plugin: "com.android.application"',
        'apply plugin: "com.android.application"\napply plugin: "com.google.gms.google-services"',
        1,
    )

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
print("Configured Kotlin 1.9.25, newArchEnabled=false, Google Services plugin, and release signing")
