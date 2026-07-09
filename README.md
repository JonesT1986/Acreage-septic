# AcreageSeptic — town-page enhancer

Applies two changes to every town page in one local pass, then you deploy as
usual (`vercel deploy` — not GitHub web upload, which drops nested folders).

1. **"Can't find your town? Let us know"** link (`mailto:info@acreageseptic.ca`),
   just under the search bar. Quebec pages get the French version automatically.
2. **"Soil conditions and septic permits"** section before the final CTA — two
   cards: real soil character for the province, and permit basics (regulator,
   governing rules, fee, what you need to apply). **Province-level**, so it's
   never wrong for an individual town.

Search logic, phone numbers, branding, layout, French page content, service
areas, and assets are left untouched. Everything added is wrapped in
`<!-- as:... -->` markers, so it's idempotent (safe to re-run) and fully
reversible (`--undo`).

## Run order

```bash
# 1. Dry run first — writes nothing, just reports.
node acreage-enhance.js ./public --dry-run

# 2. Read the summary. Check:
#    - "By province" counts look right (≈1,762 across the 10 provinces)
#    - no big "No province detected" list
#    - no big "Search-bar anchor NOT found" list
#    If anchors are missing on many pages, open one of your real town pages,
#    copy a distinctive snippet of your search-bar / final-CTA markup, and
#    paste it into INSERT_LINK_AFTER / INSERT_SECTION_BEFORE in the CONFIG
#    block at the top of acreage-enhance.js. Re-run --dry-run until clean.

# 3. Apply for real.
node acreage-enhance.js ./public

# 4. Deploy.
vercel deploy --prod
```

`--undo` removes everything the script added, byte-for-byte. `--verbose` lists
each page.

## What you must verify before launch

The regulatory text in `province-content.js` was checked against each
province's regulator/legislation (June 2026), but **two things deserve your
own confirmation**, consistent with the lawyer review you already flagged:

- **Permit fees.** Most provinces set these locally, so they're phrased as
  "set by <authority>" rather than a number. The two confirmed fixed values are
  **NB $150** and **NL nil** (systems < 4,546 L/day). If you want a dollar
  figure on other provinces, confirm it with that authority first.
- **Saskatchewan regulator.** Verified correction: SK private-sewage permits
  run through **public health inspectors at the Saskatchewan Health Authority**
  under *The Private Sewage Works Regulations* — **not** the Water Security
  Agency (WSA governs municipal/communal works). The Nov 1 2026 designer-cert
  and shoreland changes are already called out on the SK card.

Edit any wording directly in `province-content.js`; the injector just renders
whatever's there.

## Province coverage (regulator / governing rules)

| Prov | Regulator | Governing rules |
|------|-----------|-----------------|
| SK | Sask. Health Authority (public health inspectors) | Private Sewage Works Regulations, *Public Health Act, 1994* |
| AB | Accredited municipality / ASCA (Safety Codes Officer) | Private Sewage Disposal Systems Reg. 229/97, *Safety Codes Act* |
| BC | Authorized Person → regional Health Authority | Sewerage System Regulation 326/2004, *Public Health Act* |
| MB | Manitoba Environment & Climate Change | Onsite Wastewater Mgmt Systems Reg. 83/2003, *Environment Act* |
| ON | Principal authority (municipality / health unit / conservation authority) | Building Code Part 8, *Building Code Act* |
| QC | Municipalité | Règlement Q-2, r. 22, *Loi sur la qualité de l'environnement* |
| NB | Dept. of Public Safety (via licensed installer / Service NB) | On-site Sewage Disposal System Reg. 2009-137, *Public Health Act* |
| NS | Nova Scotia Environment & Climate Change | On-site Sewage Disposal Systems Reg. 194/2007, *Environment Act* |
| PE | Dept. of Environment, Energy and Climate Action | Sewage Disposal Systems Regulations, *Water Act* |
| NL | Service NL / Government Service Centre (Approved Designer) | Sanitation Regulations CNLR 803/96, *Health and Community Services Act* |

## Files

- `acreage-enhance.js` — the post-processor (zero dependencies, Node built-ins).
- `province-content.js` — the verified soil + permit content for all 10 provinces.
- `README.md` — this file.
