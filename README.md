# Hotel Suite: PMS + Learning

A two-part portfolio project showing how a hotel system and the learning program behind it can be built together, with AI as a working partner and a human owning the judgment calls.

| App | What it is | Status |
| --- | --- | --- |
| [`pms/`](./pms) | **Tidewater PMS**, a front-desk property management system for the fictional *Sage Harbor Inn* | ✅ v1 |
| `lms/` | **Front Desk Academy**, role-based training built from the same knowledge base as the PMS | 🔜 next |

The internal docs (SOPs, policies, escalation paths, macros) live in a Notion knowledge base that is structured so **people and AI tools** can both read it: one source of truth, tagged by role, product area and verification status.

## Run it

```bash
cd pms
npm install
npm run dev      # http://localhost:5173
npm run build    # static build in pms/dist (deployable to GitHub Pages / Netlify)
```

No backend: data is generated around today's date and kept in `localStorage`. Use **Reset demo data** in the sidebar to start fresh.

## Working with AI

This project was built pair-programming with Claude. The split we used:

- **AI drafted**: scaffolding, components, seed data, first passes of the docs.
- **Human owned**: the product scope, business rules (rates, taxes, deposit and cancellation policy), visual direction, and review/acceptance of every screen.
- **Verified, not trusted**: each flow was clicked through in a real browser (automated with Playwright) before it was called done, and every doc page carries a *Verification* status so readers know whether a human has signed it off.
