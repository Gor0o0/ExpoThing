#!/bin/bash
set -eu
clang="${NDK:?}/toolchains/llvm/prebuilt/linux-x86_64/bin/clang"
bash tools/build.sh linux & a=$!
CC="$clang --target=aarch64-linux-android24" bash tools/build.sh arm64 & b=$!
CC="$clang --target=x86_64-linux-android24" bash tools/build.sh x86_64 & c=$!
wait $a;wait $b;wait $c
