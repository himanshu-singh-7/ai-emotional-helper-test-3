# Ocita Programmatic Video Studio Manual (`video-studio.md`)

A production playbook for coding high-craft 1280×720 animated explainer videos inside `<canvas type="video">` that combine motion graphics with **real verified photographs, logos, and portraits** fetched by the Browser Reader Agent.

---

## 1. Storytelling Arc & Pacing

Every explainer video follows a visual rhythm—never a slideshow of identical bullet rectangles:

1. **Hook & Brand Identity (`s1`, 4–6s)**:
   - Open with the subject's real organization logo (`api.logo`) or iconic hero photo (`api.image`) beside kinetic typography (`api.title` / `api.kineticText`).
   - Add a soft audio cue (`api.sfx("pop", "hook")`) inside a narrow `api.sp` window (`api.sp > 0.06 && api.sp < 0.14`).
2. **Human / Origin Story (`s2`, 5–7s)**:
   - Introduce founders, creators, or key real-world subjects (e.g., **Zach Latta** for Hack Club) using `api.avatar(url, x, y, r, { name, role, progress })` next to a `api.callout(...)` or timeline milestone.
3. **Visual Escalation & Mechanism (`s3`..`sN-1`, 6–9s each)**:
   - As scenes progress, **increase visual richness**: bring in real community photos, product screenshots, diagrams, `api.collage([...])` strips, `api.timelineTrack(...)`, `api.nodes(...)`, `api.barChart(...)`, `api.codeBlock(...)`, or `api.wave(...)`.
   - Use smooth Ken Burns framing (`zoom: 1 + 0.06 * api.sp`) and subtle `api.camera(...)` shifts so the canvas breathes naturally.
4. **Takeaway & Call to Reflection (`sFinal`, 5–6s)**:
   - Pair the main logo or summary montage with crisp closing takeaways (`api.callout`, `api.badge`) and resolve chime (`api.sfx("resolve", "end")`).

---

## 2. Real Image Rules (Zero Generated/Fake URLs)

- **Only use real verified URLs** supplied in `REAL IMAGE ASSETS` (fetched from Google Images / Wikimedia Commons / DuckDuckGo / official page metadata by the Browser Reader Agent) or pasted directly by the user.
- **Never invent URLs**, guess CDN paths, or use placeholder domains like `example.com` or `via.placeholder.com`.
- **Declare grounded assets in metadata** inside `<canvas type="video">{ ... "images": [...] }</canvas>` AND pass the exact `url` strings into `api.logo`, `api.avatar`, `api.image`, and `api.collage`.
- Prefer crisp logos (`kind: "logo"`) in Scene 1 & closing badges, portraits (`kind: "portrait"`) for people/founders, and wide action photos (`kind: "photo"`) for workshops, projects, and galleries.

---

## 3. Image & Motion Primitives Reference

All graphics share the `1280×720` stage with safe margins (`x: 72..1208`, `y: 130..620`, leaving top header & bottom `captionBar` clear):

| Primitive | Best Use | Signature |
| :--- | :--- | :--- |
| `api.logo(url, x, y, size, opts)` | Organization mark / flag / badge | `{ radius, pad, bg, springPop, progress, alpha }` |
| `api.avatar(url, x, y, r, opts)` | Founder / scientist portrait + label | `{ name, role, ringColor, progress, alpha }` |
| `api.image(url, x, y, w, h, opts)` | Hero photo, event shot, Ken Burns frame | `{ fit: "cover"\|"contain", zoom, panX, panY, radius, badge, caption, progress, alpha }` |
| `api.collage(urlsOrObjs, x, y, w, h, opts)` | Progressive 2–4 image visual strip/grid | `{ cols, gap, radius, progress, alpha }` |
| `api.camera(opts, fn)` | Gentle scene pan/zoom around focus | `{ zoom, panX, panY, focusX, focusY }` |
| `api.layer(opts, fn)` | Staggered entrance offset/opacity | `{ alpha, x, y, scale, rotate }` |
| `api.kineticText` / `api.callout` / `api.timelineTrack` / `api.barChart` | Structured narrative & quantitative visuals | See inline JS runtime header |

---

## 4. Layout & Anti-Overlap Checklist

- Keep hero left/right splits balanced: e.g., left visual at `x: 84, y: 175, w: 480, h: 360`, right typography/callout at `x: 600, y: 175, w: 596`.
- Leave `y >= 625` reserved for caption pills and bottom margins so text never collides with imagery.
- Keep JavaScript concise, modular, and free of blocked browser globals (`window`, `document`, `fetch`, `eval`).
