#!/usr/bin/env bash
# Publishes a built copy of the package to the "release" branch, so that other projects
# can install it straight from git: pnpm refuses to run build scripts of git dependencies.
set -euo pipefail

cd "$(dirname "$0")/.."
branch=release
version=$(node -p "require('./package.json').version")

if [ -n "$(git status --porcelain)" ]; then
  echo "release: working tree is not clean" >&2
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
git -C "$worktree" add --force dist
git -C "$worktree" commit --quiet -m "release: v$version"
git push --force-with-lease origin "$branch"
echo "release: pushed $branch at $(git -C "$worktree" rev-parse --short HEAD) (v$version)"
