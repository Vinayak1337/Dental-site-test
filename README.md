# Srinidhi Dental Clinic · Karve Nagar, Pune

Enamel Studio, warm edition. The original Enamel Studio layout, visible copy and interactions are unchanged. The cool blue palette is replaced with warm cream, brick red and copper. Both responsive posters show the same geometry, shading and starting pose as the live warm scene. Open `index.html` directly, or serve this folder through any static web server. There’s no package install, build step, analytics, patient intake or local booking system.

## Why the page starts with a question

A new patient may know where it hurts, but not what treatment to request. The page answers three questions in order:

1. **Can I come in for this?** Six everyday concerns lead to the relevant dentist or next step. The page doesn’t diagnose symptoms.
2. **What happens on my first visit?** A short guide and four copyable questions help patients discuss a pause, alternatives, costs and follow-up.
3. **How do I arrange a visit?** The main action goes straight to the clinic’s Practo listing. The location section also provides a landmark, address and Google Maps search. Neither clicking a link nor copying the questions books an appointment.

## A small, optional 3D scene

The poster is a render of the same sculpture, not a clinical photograph or a treatment result. A narrower screen gets a 630 × 540 WebP instead of the 1190 × 1020 version. Neither the booking path nor first paint waits for a 3D library, external model or GPU context.

- Drag horizontally or tap **Turn**. A keyboard user can press Enter or either horizontal arrow while Turn has focus. **Mesh** switches the wire overlay on or off. Vertical touch movement remains page scrolling.
- Only an intentional gesture loads `js/enamel.js`. It generates an indexed tooth from paired spline outlines, a loop and three beads (21,744 triangles in total). WebGL shades the enamel and glass with procedural reflections.
- There is no idle motion. The renderer coalesces input, draws a short turn only on request, stops offscreen and when the tab is hidden, and skips turn animation with reduced motion. The canvas is capped at 2× device scale, at most 800 px wide on small displays or 1190 px otherwise.
- With JavaScript off, the poster and patient information still work. If WebGL creation fails or the context is lost, the poster stays in place. A restored context can be used on the next interaction.

DM Sans and Instrument Serif Italic are local subsets for this English copy. Both SIL Open Font Licenses are included in `fonts/`. If localising the text, review glyph coverage first.

## Before publishing

- The [Practo listing](https://www.practo.com/pune/clinic/dr-srinidhi-s-dental-clinic-karvenagar) identifies the dentists, specialties, consultation fee, clinic days and location. [KiviHealth](https://kivihealth.com/iam/gauri.srinidhi.7126) also lists the practice. These are public listings, not direct confirmation from the clinic. Verify the team, fee, opening days, map destination and appointment links with the clinic before launch. The consultation fee is indicative, not a treatment estimate.
- The original site used conflicting contact numbers. No direct telephone or WhatsApp link is included. Only add one after the clinic confirms it. Exact hours, patient stories and before/after claims are intentionally omitted.
- Ask a clinician to approve the copy. General references: [what happens at a dental appointment](https://www.nhs.uk/nhs-services/dentists/what-happens-when-you-visit-the-dentist/) and [knocked-out teeth](https://www.nhs.uk/conditions/knocked-out-tooth/). The site does not advertise emergency availability.

## Checking a change

1. For HTTP testing, run `python3 -m http.server 8000 --bind 127.0.0.1` from this folder and open `http://127.0.0.1:8000/`. You can also open `index.html` directly. If Node is available, run `node --check js/main.js` and `node --check js/enamel.js`.
2. Check narrow and wide screens for clipped text and overflow. Tab to the mobile menu, open it, close with Escape, and follow a section link. Expand each concern and check its destination.
3. Copy the four first-visit questions. If clipboard access is denied, the same text should be selected for manual copying. With JavaScript disabled the menu, concerns, questions, profiles, map and booking links must remain available.
4. With an empty cache, confirm that no request for `enamel.js` occurs until a horizontal drag, Turn or Mesh. Check the static image, normal mode, wire view and drag on touch and desktop. Try reduced motion and a disabled or lost WebGL context. Confirm there is no idle animation.

### Mobile lab check

The first direction and the original cool Enamel Studio were served under identical conditions: local gzip for text, Chromium with a 390 px-wide mobile viewport, cache disabled, 4× CPU throttling, 1.6 Mbps down and 150 ms latency. Median of three cold runs per direction, without touching the scene:

| Metric | First direction | Original cool Enamel Studio |
| --- | ---: | ---: |
| Resource Timing transfer size including headers | 385,561 B | 82,881 B |
| Load event | 2.28 s | 0.83 s |
| Largest contentful paint | 0.74 s | 0.85 s |
| Cumulative layout shift | 0 | 0 |

The first direction also fetched its near-viewport illustration during load. The largest measured element changed from the headline to the poster. These are browser-emulation checks, not physical-device or field measurements; real networks and GPUs will vary.
