# Srinidhi Dental Clinic — Copper Enamel

Mobile-first design preview, not a new or published clinic site. Copper Enamel uses the wording from the [original master commit](https://github.com/Soham947/Dental-site-test/tree/7bfd374c7bc9baf6359ef3a92c54c14d2454eaf6) and the original indexed 3D artwork from Enamel Studio, re-shaded in ivory and copper with a matching poster.

## Open

Open `index.html` directly or start a static server with `python3 -m http.server 8000 --bind 127.0.0.1`. There is no app dependency, build step, hosted font, tracking, local booking system, or patient-data collection. Booking and directions keep the original outbound Practo and Google Maps destinations.

- The optional sculpture uses real WebGL geometry: turn it, drag horizontally, or toggle Mesh. The renderer is loaded only on interaction. The mobile poster is about 29 KB, the render size is capped, and there is no animation without user input. Reduced motion, hidden/offscreen states and lost graphics contexts use the existing fallback behaviour.
- All five exact treatment panels are present as native radio-controlled views, along with native FAQ disclosures and a scrollable story collection. No JS is needed for booking, directions, menu, treatment selection, FAQs, or reading the testimonials.
- The original fee-estimator script had no corresponding controls in master. This preview does not invent treatment prices or expose the unreachable calculator.

### Before publishing

Original clinical claims, credentials, numbers, hours, prices, ratings and patient quotes were **not re-verified**. Draft spelling and placeholder copy were intentionally kept; confirm permission and accuracy with the clinic and verify clinical claims with a clinician before a production deployment. Design-only disclosures in the page are not changes to the original clinic copy.

The three original “Call”/“Call Now” labels are displayed but inactive; they cannot dial an unverified number. The former destination is retained for audit only, in `data-original-href`. The original doctors' image placeholders are local editorial nameplates, not portraits.

The three [originally referenced Unsplash files](https://github.com/Soham947/Dental-site-test/blob/7bfd374c7bc9baf6359ef3a92c54c14d2454eaf6/index.html) are locally re-encoded for the preview, not verified clinic photographs or treatment outcomes. The original map screenshot was re-encoded without cropping. Review media and testimonial permissions before launch. The preview uses `noindex,nofollow`, not an access-control setting.

### Verification

For source copy parity, with Python and lxml installed:

```sh
git show 7bfd374c7bc9baf6359ef3a92c54c14d2454eaf6:index.html > /tmp/srinidhi-master.html
python3 tools/check-copy.py /tmp/srinidhi-master.html index.html
```

The audit compares the 1,475 original body words in order, preserving punctuation, case and duplicates, together with 34 link labels/destinations, original image alt text, and metadata. It prints the explicit design additions and checks that the legacy phone links are inert. Interactive QA compared all five procedure states against the master page's own rendering script and all four original FAQ answers. Forty-one widths from 320–2560 px, keyboard and touch, disabled/lost WebGL, reduced motion and JavaScript-disabled views were checked in Chromium. These are emulated browser tests, not physical-device or production measurements.

To create a self-contained offline preview (the external Practo and Maps links still require a connection):

```sh
node tools/create-offline-preview.cjs ./Srinidhi-Copper-preview.html
```

DM Sans and Instrument Serif Italic are locally subsetted; their SIL Open Font Licenses are in `fonts/`.
