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

## 2. HyperFrames Craft & Real Image Rules (Zero Generated/Fake URLs)

Inspired by deterministic frame-seeked HyperFrames architecture, Ocita eliminates common imperative coding bugs:

- **Declarative Composition (`api.composeScene()`)**: Attach `"imageUrl"`, `"imageKind"` (`"logo" | "portrait" | "photo"`), and `"imageCaption"` onto any object in `scenes[]` and call `api.composeScene()` for zero-overlap split framing with calibrated `expoOut` / `power4Out` arrivals, Ken Burns zoom, and `dipCut` transitions—or mix `api.composeScene()` cleanly with custom diagrams (`api.nodes`, `api.barChart`, `api.codeBlock`).
- **Automatic Image Fallback & Video Linter (`shared/videoLinter.js`)**: If generated JS forgets `api.image`/`api.logo`/`api.avatar`, `renderVideoFrame` automatically renders a non-overlapping framed visual card from grounded scene assets. The linter also repairs missing `api.clear()`, unclosed trailing delimiters, and common API naming aliases automatically.
- **Only use real verified URLs** supplied in `REAL IMAGE ASSETS` (fetched with zero keys via GitHub org/user avatars, Wikipedia/Wikimedia, Openverse CC photos, DuckDuckGo, and live page `og:image`/logo extraction, plus optional Serper/Google CSE when keys are configured) or pasted directly by the user.
- **Never invent URLs**, guess CDN paths, or use placeholder domains like `example.com` or `via.placeholder.com`.
- Prefer crisp logos (`kind: "logo"`) in Scene 1, portraits (`kind: "portrait"`) for founders/figures, and wide action photos (`kind: "photo"`) / `api.collage` for workshops, projects, and galleries.

---

## 3. Image & Motion Primitives Reference

All graphics share the `1280×720` stage with safe margins (`x: 72..1208`, `y: 130..620`, leaving top header & bottom `captionBar` clear):

| Primitive | Best Use | Signature |
| :--- | :--- | :--- |
| `api.composeScene(override?)` | Zero-mistake HyperFrames split shot | Renders scene title, logo/avatar/collage, callout, caption & `dipCut` |
| `api.logo(url, x, y, size, opts)` | Organization mark / flag / badge | `{ radius, pad, bg, springPop, progress, alpha }` |
| `api.avatar(url, x, y, r, opts)` | Founder / scientist portrait + label | `{ name, role, ringColor, progress, alpha }` |
| `api.image(url, x, y, w, h, opts)` | Hero photo, event shot, Ken Burns frame | `{ fit: "cover"\|"contain", zoom, panX, panY, radius, badge, caption, progress, alpha }` |
| `api.collage(urlsOrObjs, x, y, w, h, opts)` | Progressive 2–4 image visual strip/grid | `{ cols, gap, radius, progress, alpha }` |
| `api.blurInText(str, x, y, opts)` | Word-by-word landing headline | `{ progress, stagger, size, weight, color, align, alpha }` |
| `api.dipCut(strength)` | Subtle 3-frame scene cut dip | `strength = 0.28` |
| `api.expoOut` / `api.power4Out` / `api.dampSpring` | Long-tail arrivals & damped springs | `expoOut(t)`, `power4Out(t)`, `dampSpring(t, 0.72)` |
| `api.camera(opts, fn)` | Gentle scene pan/zoom around focus | `{ zoom, panX, panY, focusX, focusY }` |
| `api.layer(opts, fn)` | Staggered entrance offset/opacity | `{ alpha, x, y, scale, rotate }` |

---

## 4. Layout & Anti-Overlap Checklist

- Keep hero left/right splits balanced: e.g., left visual at `x: 84, y: 175, w: 480, h: 360`, right typography/callout at `x: 600, y: 175, w: 596`.
- Leave `y >= 625` reserved for caption pills and bottom margins so text never collides with imagery.
- Keep JavaScript concise, modular, and free of blocked browser globals (`window`, `document`, `fetch`, `eval`).
