#!/usr/bin/env bash
# Publishes a built copy of the package to the "release" branch, so that other projects
# can install it straight from git: pnpm refuses to run build scripts of git dependencies.
set -euo pipefail

cd "$(dirname "$0")/.."
branch=release
version=$(node -p "require('./package.json').version")

if [ "$(git rev-parse --abbrev-ref HEAD)" != "main" ]; then
  echo "release: switch to main first" >&2
  exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo "release: working tree is not clean" >&2
  exit 1
fi
git fetch --quiet origin
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  echo "release: main differs from origin/main, push or pull first" >&2
  exit 1
fi

pnpm verify

worktree=$(mktemp -d)
cleanup() {
  git worktree remove --force "$worktree" >/dev/null 2>&1 || true
  rm -rf "$worktree"
}
trap cleanup EXIT

git worktree add --quiet --force -B "$branch" "$worktree" HEAD
cp -R dist "$worktree/dist"
find "$worktree/dist" -name '*.map' -delete
git -C "$worktree" add --force dist
git -C "$worktree" commit --quiet -m "release: v$version"
git push --force-with-lease origin "$branch"
echo "release: pushed $branch at $(git -C "$worktree" rev-parse --short HEAD) (v$version)"
