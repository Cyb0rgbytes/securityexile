# Threat intel

Curated threat actor profiles at `/threatintel` and `/threatintel/[slug]`, and threat hunts at `/threatintel/hunts` and `/threatintel/hunts/[slug]`. Everything lives in the repo: there is no database table and no admin screen.

## Add or update an actor

1. Add an entry to `src/lib/threatintel/actors.ts`. The first five entries are the featured ones.
2. Take facts only from the pages listed in the entry's `sources`. Attribution is the source's claim, so word it that way. Leave out what the sources don't say.
3. Use technique ids, tactics and software that MITRE ATT&CK lists for that group. When refreshing against a new release, update `ATTACK_VERSION`.
4. Add square WebP artwork to `public/assets/actors/`:
   - `<slug>-thumb.webp`: 176px, tight on the head
   - `<slug>-560.webp` and `<slug>-1100.webp`: card crop, head in the upper 60% (the name covers the rest)
   - `<slug>-wide.webp`: 1200px, waist up, for the profile header
5. Run `npm test`. It checks that ids, sources and artwork are in place.

The sitemap and filters pick up new entries by themselves.

## Hunts

The hunts come from [threat-hunting-queries](https://github.com/Cyb0rgbytes/threat-hunting-queries). Edit them there, then copy them here:

```bash
node scripts/sync-hunts.mjs ../threat-hunting-queries
```

It writes `src/lib/threatintel/hunts.json` and records the commit it copied. Don't edit that file by hand.

Each actor's `hunts` lists up to five matches, reviewed by hand. Add one only when both are true:

1. MITRE ATT&CK lists the technique for that group, and its description there supports the `why` line.
2. The hunt's queries would plausibly catch what that description says. A shared technique id isn't enough: Valid Accounts (T1078) matches a brute-force hunt, but a group that uses stolen passwords never triggers it.

## Artwork

Original characters generated with Higgsfield `z_image` in December 2026: masked, armoured figures on near-black, jade light from the left and vermilion from the right. Design them from the group's name or methods. Don't use national stereotypes, real people or another vendor's characters.
