AcreageSeptic French full build V15

Run from the main website folder:
node tools/build-french-site-v15.mjs

What V15 fixes:
- Rebuilds /fr from the real English pages while keeping the original site layout.
- Removes V12, V13, V14 and V15 managed blocks before rebuilding so old CTA blocks do not duplicate.
- Fixes the contractor CTA so all get-on-the-list actions open an email draft to info@acreageseptic.ca instead of going to a page that can 404.
- Translates the French search bar placeholder, search button text, common navigation text, homepage guide copy, service-card wording and workflow text.
- Generates French SVG replacements for common English text graphics under /assets/fr-generated/.
- Replaces matching image cards on French pages when img alt/src/title identifies the graphic.
- Keeps town and place names unchanged.
- Keeps info@acreageseptic.ca and the contractor email CTA.
- Writes data/french-remaining-english-report.csv and data/french-image-review-report.csv.

After running, preview with:
vercel dev

Check:
/fr/
/fr/quebec/
/fr/septic-installers/

Click the contractor CTA. It should open an email draft, not a web page.

If data/french-remaining-english-report.csv has more than the header, send the rows back for cleanup.
