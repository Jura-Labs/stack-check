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

cat >> "$site/assets/styles.css" <<'CSS'
/* staging only (tools/make-staging.sh) */
.staging-banner{margin:0;padding:.5rem 1rem;background:#7a1f00;color:#fff;font-weight:600;text-align:center}
.staging-banner a{color:#fff}
CSS

# Fail loudly if analytics survived.
if grep -q 'analytics.juralabs.org' "$site/index.html" "$site/404.html"; then
  echo "analytics still present in staging build" >&2; exit 1
fi
echo "staging build ready for $host"
