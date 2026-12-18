# Ocita Browser Reader Agent Manual (`browser-reader-agent.md`)

Operational harness specification for Ocita's live **Browser Reader Agent** + **Real Image Grounding** pipeline (`shared/browserAgent.js`, `shared/search.js`, `/api/media`, `/api/browser`).

---

## 1. Responsibilities

1. **Live Page Reading**:
   - Inspect URLs pasted directly by the student OR official homepage / Wikipedia URLs discovered from live web search when building study explanations, presentations, or videos.
   - Extract structured page title, concise prose excerpt (`<article>`, `<main>`, `<p>`), OpenGraph / Twitter image cards (`og:image`, `twitter:image`), and official logo / icon URLs.
2. **Real Image Discovery (Google / Web — Never AI-Generated)**:
   - Prioritize **Google Serper Images** (`SERPER_API_KEY`) or **Google Programmable Search Images** (`GOOGLE_CSE_API_KEY` + `GOOGLE_CSE_CX`) or **Brave Image Search** when configured.
   - Always maintain zero-key fallbacks via **DuckDuckGo Web Image Index (`i.js`)**, **Wikipedia / Wikimedia Commons API**, and **direct page metadata scraping**, returning HTTPS thumbnails/fallbacks alongside original URLs.
   - Automatically split multi-entity topics (e.g., `"Hack Club and Zach Latta"`) into distinct visual slots:
     - `logo`: brand mark / emblem
     - `portrait`: founders, researchers, public figures
     - `photo`: events, hardware, workshops, diagrams, landmarks
3. **CORS-Safe Canvas Media Proxy (`/api/media`)**:
   - Proxies verified public `https://` / `http://` images through the same origin with `Access-Control-Allow-Origin: *` and `image/*` validation so `<canvas>` playback and WebM video recording never hit tainted-canvas `SecurityError`s.
4. **Safety & Privacy Boundaries**:
   - **Strict SSRF Protection**: Reject `localhost`, `127.0.0.1`, RFC1918 private subnets, cloud metadata IPs (`169.254.*`), and non-HTTP(S) schemes on both page reader fetches and `/api/media`.
   - **Crisis Isolation**: Disabled immediately whenever safety / crisis detection activates.
   - **No Fabrication**: Prompts explicitly instruct the model to embed only verified URLs present in context—never invent synthetic image links.
