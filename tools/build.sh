#!/bin/bash
set -eu
cd "$(dirname "$0")/../native"
mkdir -p ../project/bin
cc=${CC:-gcc}
$cc -I. -Iquickjs -D_GNU_SOURCE -DCONFIG_VERSION='"2025-09-13"' -O2 -DNDEBUG -fPIC -shared -fvisibility=hidden -ffunction-sections -fdata-sections -Wl,--gc-sections -Wl,-z,max-page-size=16384 -o "../project/bin/libwind.${1:-linux}.so" bridge.c quickjs/{quickjs,dtoa,libregexp,libunicode,cutils}.c -lm -ldl -s
