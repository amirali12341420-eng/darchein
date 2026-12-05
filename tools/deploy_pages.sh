#!/bin/zsh
# Build the game and publish it to GitHub Pages: https://amirali12341420-eng.github.io/darchein/
# The repository holds only the built game. Needs `gh` signed in (gh auth login).
# Run from the project folder: zsh tools/deploy_pages.sh
set -e
cd "$(dirname "$0")/.."
npx vite build --base ./
work=$(mktemp -d)
gh repo clone amirali12341420-eng/darchein "$work" -- --quiet
find "$work" -mindepth 1 -maxdepth 1 ! -name .git -exec rm -rf {} +
cp -R dist/. "$work"/
touch "$work/.nojekyll"
cd "$work"
git add -A
if git diff --cached --quiet; then
  echo "Nothing changed."
else
  git commit -q -m "Update game build"
  git push -q
  echo "Pushed; GitHub Pages updates in about a minute."
fi
rm -rf "$work"
