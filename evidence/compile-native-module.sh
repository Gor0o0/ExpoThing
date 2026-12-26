#!/usr/bin/env bash
# Compile exact Java transport and Kotlin Expo wrapper against SDK58, Android37 and
# the already built Expo/React native jar files. Set CACHE_ROOT to local SDK cache.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT=${CACHE_ROOT:-../..}
JDK="$ROOT/build-cache/jdk21"
CACHE="$ROOT/build-cache/gradle/caches"
mkdir -p .native-cache/classes
SLF=$(find "$CACHE/modules-2/files-2.1/org.slf4j/slf4j-api/2.0.17" -name '*.jar' | head -1)
"$JDK/bin/javac" --release 17 -cp ".native-cache/ws.jar:$SLF" -d .native-cache/classes modules/wind-lan/android/src/main/java/expo/modules/windlan/LanTransport.java
KOTLIN=$(find "$CACHE/modules-2/files-2.1/org.jetbrains.kotlin" -path '*/2.2.21/*/*.jar' | paste -sd:)
REFLECT=$(find "$CACHE/modules-2/files-2.1/org.jetbrains.kotlin/kotlin-reflect/1.6.10" -name '*.jar' | head -1)
STD=$(find "$CACHE/modules-2/files-2.1/org.jetbrains.kotlin/kotlin-stdlib/2.2.21" -name '*.jar' | head -1)
CORO=$(find "$CACHE/modules-2/files-2.1/org.jetbrains.kotlinx/kotlinx-coroutines-core-jvm/1.10.2" -name '*.jar' | head -1)
ANNOT=$(find "$CACHE/modules-2/files-2.1/org.jetbrains/annotations" -name '*.jar' | head -1)
CORE="$ROOT/apk-build-179/node_modules/expo-modules-core/android/build/intermediates/compile_library_classes_jar/release/bundleLibCompileToJarRelease/classes.jar"
RN=$(find "$CACHE/9.4.1/transforms" -path '*react-android-0.88.2-release/jars/classes.jar' | head -1)
"$JDK/bin/java" -cp "$KOTLIN:$REFLECT:$CORO:$ANNOT" org.jetbrains.kotlin.cli.jvm.K2JVMCompiler -no-stdlib -no-reflect -jvm-target 17 -classpath ".native-cache/classes:.native-cache/ws.jar:$SLF:$STD:$CORO:$ANNOT:$CORE:$RN:$ROOT/android-sdk/platforms/android-37.0/android.jar" -d .native-cache/classes modules/wind-lan/android/src/main/java/expo/modules/windlan/WindLanModule.kt
echo "PASS native Java transport and Kotlin Expo wrapper compile against SDK58/Android37"
