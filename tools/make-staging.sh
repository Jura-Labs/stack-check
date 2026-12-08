#!/usr/bin/env bash
# Turns a copy of the site (_site, made by the deploy step) into the staging
# site at test.check.juralabs.org (decisions/2026-12-08-technology-check-staging.md,
# W48-19): no analytics, not indexed, a visible "Test version" banner.
# Usage: tools/make-staging.sh _site
set -euo pipefail
site="${1:?site folder}"
host="test.check.juralabs.org"

echo "$host" > "$site/CNAME"
printf 'User-agent: *\nDisallow: /\n' > "$site/robots.txt"

for page in "$site/index.html" "$site/404.html"; do
  # Drop the Umami script and its comment, and analytics from the CSP.
  perl -0pi -e 's{<!-- Umami:.*?-->\n?}{}s; s{<script defer src="https://analytics\.juralabs\.org/script\.js"[^>]*></script>\n?}{}s; s{ https://analytics\.juralabs\.org}{}g; s{connect-src;}{connect-src '"'"'none'"'"';}g' "$page"
  # Not indexed; canonical stays pointing at the live site.
  grep -q 'name="robots"' "$page" || perl -0pi -e 's{<meta name="referrer"}{<meta name="robots" content="noindex,nofollow">\n<meta name="referrer"}' "$page"
  # Banner as the first thing in the body.
  perl -0pi -e 's{<body>}{<body>\n<p class="staging-banner" role="note">Test version. Not the live Technology Check: <a href="https://check.juralabs.org/">check.juralabs.org</a>.</p>}' "$page"
done

# The click events' attributes go too: with no analytics script they do nothing, and staging counts nothing.
perl -pi -e 's{ data-umami-[a-z-]+="[^"]*"}{}g' "$site"/*.html "$site"/assets/*.js

cat >> "$site/assets/styles.css" <<'CSS'
/* staging only (tools/make-staging.sh) */
.staging-banner{margin:0;padding:.5rem 1rem;background:#7a1f00;color:#fff;font-weight:600;text-align:center}
.staging-banner a{color:#fff}
CSS

# Fail loudly if analytics survived.
if grep -q 'analytics.juralabs.org' "$site/index.html" "$site/404.html"; then
  echo "analytics still present in staging build" >&2; exit 1
fi
# Fix round (privacy item 19): check the result, not only the steps. Each page's Content Security Policy lets it
# connect nowhere (connect-src 'none', or no connect-src under default-src 'none'), and names no other site at all.
for page in "$site"/*.html; do
  csp=$(perl -ne 'print $1 if /http-equiv="Content-Security-Policy" content="([^"]*)"/' "$page")
  if [ -z "$csp" ]; then echo "no Content Security Policy in $page" >&2; exit 1; fi
  if ! { echo "$csp" | grep -q "connect-src 'none'" || { ! echo "$csp" | grep -q "connect-src" && echo "$csp" | grep -q "default-src 'none'"; }; }; then
    echo "the Content Security Policy in $page lets it connect somewhere: $csp" >&2; exit 1
  fi
  if echo "$csp" | grep -Eq 'https?:|//'; then echo "the Content Security Policy in $page names another site: $csp" >&2; exit 1; fi
done
# No script from another site, in any page.
if grep -Eiq '<script[^>]*src="(https?:)?//' "$site"/*.html; then
  echo "a page in the staging build loads a script from another site" >&2; exit 1
fi
if grep -q 'data-umami-' "$site"/*.html "$site"/assets/*.js; then
  echo "analytics attributes still present in staging build" >&2; exit 1
fi
echo "staging build ready for $host"
