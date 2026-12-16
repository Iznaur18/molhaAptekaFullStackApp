#!/usr/bin/env bash
# Compat shim → scripts/isolated-build.sh (B2.7C.1)
set -euo pipefail
exec bash "$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)/scripts/isolated-build.sh" "$@"
