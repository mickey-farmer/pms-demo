# Front Desk Academy

Role-based training for Tidewater PMS. Built to show what a modern enablement program can look like when the content, the product and the analytics all come from one place.

## Learner side

- **Role paths**: Front Desk Agent (certified), Housekeeping, Shift Lead. Modules are shared between paths: write once, reuse everywhere.
- **Lessons that make you do things**: knowledge checks, ordering steps, guest scenarios, folio math graded by the real PMS pricing engine, and links into the PMS to try it live.
- **Badges** for each module and path, and a **printable certificate** (80% pass mark) with a credential ID.
- Every lesson shows its **Knowledge Hub sources** and their verification status.

## Trainer side

| Page | What it shows | Metric it serves |
| --- | --- | --- |
| Team progress | Cohort across 5 properties / 4 languages, with local times | Time to competence |
| Insights | Questions ranked by % correct, with the lesson that teaches each one; flag weak ones | Content accuracy, ticket deflection |
| Content ops | AI review queue: drafts from release tickets, quiz gaps and translation. Approve only after a verification checklist; sending back needs a note | Human-verified AI content |
| Live clinics | Sessions shown in every property's time zone, flagged when outside a shift | Live delivery across time zones |

Cohort numbers and AI drafts are sample data; your own progress, quiz answers, flags and review decisions are live and stored in `localStorage` (`front-desk-academy:v1`).

## Code map

```
src/data/curriculum.ts   lessons, questions, modules, paths, badges
src/data/kb.ts           mirror of the Notion Knowledge Base (TWKB ids + links)
src/data/team.ts         sample cohort, question stats, clinics, AI drafts
src/lesson/Blocks.tsx    interactive lesson blocks
src/store.tsx            progress, quiz scoring, badge + certificate awards
src/pages/trainer/       trainer views
```
