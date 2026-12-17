# Srinidhi Dental Clinic — Porcelain Atelier

A fresh, mobile-first design proposal. It carries forward selected patient-facing information from [the original master copy](https://github.com/Soham947/Dental-site-test/tree/7bfd374c7bc9baf6359ef3a92c54c14d2454eaf6) and an orange-red palette, not the earlier source layout, navigation, widgets, stock photos, or halo illustration. It puts the clinic address, appointment links and an indicative fee alongside a new 3D study, then presents treatment categories and a simple dentist directory.

## Open and use

Open `index.html` or run `python3 -m http.server 8000 --bind 127.0.0.1` from this directory. No dependency install or build step is needed. There is no analytics, tracking, local booking form, or data collection.

- **Side view** switches the six original, indexed ceramic crown meshes to a second angle on the sculpted terracotta plinth. Press it again to return. The pictured scene is the same rendered geometry, not patient imagery. No WebGL code loads until you press the control. It draws only during a short transition (or on an actual resize), observes visibility, and falls back to the matching still for unavailable or lost WebGL. Reduced motion uses single-frame changes.
- No JavaScript is needed for the booking links, directions, reading about care or dentist profiles.
- The [clinic's Practo listing](https://www.practo.com/pune/clinic/dr-srinidhi-s-dental-clinic-karvenagar) lists the address, specialties, hours and indicative ₹500 consultation. Listings and schedules can change: check with the clinic before publication. No phone is included; the old placeholder number was not carried forward. The copy does not repeat experience counts, pain or recovery guarantees, unverifiable results, or testimonial claims.

## QA and portable preview

The site was checked in Chromium across 35 widths from 320–2560 CSS pixels with keyboard and touch controls, reduced motion, disabled JavaScript, absent WebGL, and lost/restored WebGL contexts. Automated WCAG 2.x A/AA scans on 320, 390 and 1440 px reported no violations. A cold 390 px mobile emulation served about 92 KB before model interaction. These are laboratory browser checks, not physical-device or field measurements.

Generate an offline preview from the project root:

```sh
node tools/create-offline-preview.cjs ./Srinidhi-Atelier-preview.html
```

The preview bundles the page, fonts, poster, and mesh code in one HTML file. Practo and Google Maps still require a connection. DM Sans and Instrument Serif use the local SIL Open Font Licenses in `fonts/`.
