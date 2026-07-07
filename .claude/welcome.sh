#!/usr/bin/env bash
# Prints the faustotasca usage summary at session start (SessionStart hook).
# Output is JSON with a systemMessage field, displayed to the user in the UI.

read -r -d '' MESSAGE <<'EOF'
faustotasca — Biographical site for artist Fausto Bellino Tasca

WHAT IT IS
An Eleventy static site presenting the life and work of Fausto Bellino Tasca,
grandfather of Sandra Tasca. It replaces an early-2000s version Sandra built in
Apple's iWeb, rebuilt in Eleventy with Sass-compiled styles. Content lives in
Markdown/Nunjucks under src/.

WORKFLOW
1. Serve locally with live reload: npm start (runs Eleventy --serve plus Sass --watch)
2. Edit content in src/ (index.md, pages/) and styles in sass/
3. Production build: npm run build (compiles Sass then Eleventy into _site/)
EOF

jq -nc --arg m "$MESSAGE" '{systemMessage: $m}'
