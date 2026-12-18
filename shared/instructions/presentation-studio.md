# Ocita Editorial Presentation Manual (`presentation-studio.md`)

Design standards for generating magazine-grade, visually grounded `<canvas type="presentation">` slide decks that pair concise human prose with **real verified photographs, logos, and portraits** from Google / Wikimedia / web pages.

---

## 1. Visual Variety & Progressive Image Rhythm

Never produce five identical bullet slides in a row. Alternate slide structures and weave real visual assets throughout the deck so imagery enriches—not clutters—each point:

1. **Cover (`"title"`)**:
   - Include the subject's verified **logo** (`imageKind: "logo"`) or flagship wide photo (`imageUrl`) alongside a crisp serif headline and short framing subtitle.
2. **Origin / People / Proof (`"split"`)**:
   - Place a real portrait (`imageKind: "portrait"`, e.g. Zach Latta or a historical figure) or product/community photo on one side with caption/attribution and 2–4 concise takeaways on the other.
3. **Structured Breakdown (`"metrics"`, `"compare"`, `"timeline"`, `"editorial"`, `"quote"`)**:
   - Anchor numbers (`metrics`), trade-offs (`compare`), or milestones (`timeline`) cleanly; optionally attach a supporting portrait or badge logo when it sharpens context.
4. **Visual Showcase / Escalation (`"gallery"`)**:
   - Dedicated multi-image layout (`gallery: [{ url, caption, alt }, ...]`, 2 to 4 photos) highlighting community events, workshops, architecture, or milestones as the visual story expands.

---

## 2. Slide Schema with Real Grounded Images

```json
{
  "title": "Deck Title",
  "subtitle": "Concise context",
  "theme": "midnight",
  "slides": [
    {
      "layout": "title",
      "kicker": "Topic overview",
      "title": "Headline",
      "subtitle": "One crisp framing sentence",
      "imageUrl": "https://...verified-logo-or-hero...",
      "imageKind": "logo",
      "imageAlt": "Short descriptive alt",
      "imageCaption": "Source or context caption",
      "highlight": "Single clear thesis statement",
      "bullets": ["Scope 1", "Scope 2"],
      "speakerNotes": "Natural talking cue."
    },
    {
      "layout": "gallery",
      "title": "Moments in Action",
      "subtitle": "Real workshops, hardware builds, and student teams.",
      "gallery": [
        { "url": "https://...img3...", "alt": "Student hackathon", "caption": "In-person coding jam" },
        { "url": "https://...img4...", "alt": "Hardware project", "caption": "Teen builders shipping real hardware" }
      ],
      "bullets": ["Takeaway connecting the photos"],
      "speakerNotes": "Point out what makes the community tangible."
    }
  ]
}
```

---

## 3. Copywriting & Grounding Guardrails

- **Real URLs only**: Every `imageUrl` and `gallery[].url` MUST come verbatim from `REAL IMAGE ASSETS` supplied by the Browser Reader Agent or links shared by the student. Never fabricate URLs.
- **Keep text sharp**: 14 words max per bullet, no corporate filler, no forced buzzwords, no ALL-CAPS clutter.
- **Valid JSON**: Always double-quote keys, escape inner quotes, omit trailing commas, and close `</canvas>` cleanly.
