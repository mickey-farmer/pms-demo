# Hotel Suite: PMS + Learning

A two-part portfolio project showing how a hotel system and the learning program behind it can be built together, with AI as a working partner and a human owning the judgment calls.

| App | What it is | Status |
| --- | --- | --- |
| [`pms/`](./pms) | **Tidewater PMS**, a front-desk property management system for the fictional *Sage Harbor Inn* | ✅ v1 |
| [`lms/`](./lms) | **Front Desk Academy**, role-based training built from the same knowledge base as the PMS | ✅ v1 |

The internal docs (SOPs, policies, escalation paths, macros) live in a Notion knowledge base that is structured so **people and AI tools** can both read it: one source of truth, tagged by role, product area and verification status.

**Live demo:** https://mickey-farmer.github.io/pms-demo/ (landing page → [PMS](https://mickey-farmer.github.io/pms-demo/pms/) · [Academy](https://mickey-farmer.github.io/pms-demo/lms/))

## Deploy

Every push to `main` builds both apps and publishes them to GitHub Pages (`.github/workflows/pages.yml`). `scripts/assemble.sh` puts the landing page from `site/` at the root, with the apps under `/pms/` and `/lms/`.

## Run it

The two apps are npm workspaces, so one install at the root covers both.

```bash
npm install
npm run dev:pms   # http://localhost:5173
npm run dev:lms   # http://localhost:5174
npm run build     # static builds in pms/dist and lms/dist
```

Run both at once and they link to each other: the PMS dashboard opens the Academy, and Academy lessons open the PMS sandbox. When deployed side by side (`/pms/` and `/lms/`) they find each other through relative links, or set `VITE_PMS_URL` / `VITE_LMS_URL`.

No backend: data lives in `localStorage`. The PMS has **Reset demo data**, the Academy has **Reset my progress**.

## How the pieces connect

```
Notion Knowledge Hub (TWKB-1…16)  ──cited by──▶  Academy lessons  ──practice in──▶  Tidewater PMS
        ▲                                             │
        └──── release tickets & quiz data ── AI drafts ──▶ human review queue
```

- The Academy **imports the PMS pricing engine** (`@pms/lib/pricing`), so folio exercises are graded by the same code that bills guests. Change a tax rate once and both apps agree.
- Every lesson cites the KB articles it came from, so a release that changes an article (e.g. PMS-111) shows exactly which lessons need review.

## Working with AI

This project was built pair-programming with Claude. The split we used:

- **AI drafted**: scaffolding, components, seed data, first passes of the docs.
- **Human owned**: the product scope, business rules (rates, taxes, deposit and cancellation policy), visual direction, and review/acceptance of every screen.
- **Verified, not trusted**: each flow was clicked through in a real browser (automated with Playwright) before it was called done, and every doc page carries a *Verification* status so readers know whether a human has signed it off.
