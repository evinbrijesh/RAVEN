#!/usr/bin/env bash
# Release all RAVEN PyPI packages at a single version.
# Usage: ./scripts/release.sh 1.0.2
# Pushes the version bump commit plus tag vX.Y.Z; the publish-*.yml
# workflows then build and publish raven-core, raven-test, and
# raven-shield to PyPI automatically via trusted publishing.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
VERSION="${1#v}"

if [[ ! "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
    echo "usage: $0 <major.minor.patch>   (e.g. $0 1.0.2)" >&2
    exit 1
fi

PYPROJECTS=(
    "apps/api/pyproject.toml"
    "workers/evaluator/pyproject.toml"
    "packages/raven-shield/pyproject.toml"
)

for f in "${PYPROJECTS[@]}"; do
    path="$ROOT/$f"
    sed -i "0,/^version = \".*\"$/s//version = \"$VERSION\"/" "$path"
    grep -q "^version = \"$VERSION\"" "$path" || {
        echo "failed to bump version in $f" >&2
        exit 1
    }
done

cd "$ROOT"
git add "${PYPROJECTS[@]}"
git commit -m "release v$VERSION"
git tag "v$VERSION"
git push origin main "v$VERSION"

echo "Released v$VERSION — publish workflows triggered."
echo "Track progress: https://github.com/evinbrijesh/RAVEN/actions"
