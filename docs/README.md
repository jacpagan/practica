# Practica Docs

Práctica is evolving into a private drumming measurement instrument for its owner, integrated with its existing private video archive. Measurement targets require independent validation; production deployment requires explicit authorization.

## Source Of Truth

- `AGENTS.md` (repo root): engineering commands, structure, tests, and release expectations
- `docs/practica-master-spec.md`: single Practica product and technical source of truth

## Drumming Instrument

- [Audit and delivery plan](drumming-instrument/audit.md): architecture/dependency/functionality inventory, redundancy, feasibility, experiments, costs, risks and rollback
- [Proposed PRD](drumming-instrument/prd.md): approved owner setup, live/post-practice experience, retention and truth rules
- [Architecture specification](drumming-instrument/architecture.md): native capture, existing APIs/shared Session history and measurement provenance
- [Acceptance matrix](drumming-instrument/acceptance-matrix.md): statistical protocol, minimum tracking coverage and unrun physical gates
- [Implementation and readiness](drumming-instrument/implementation-status.md): delivered foundation, software validation record and remaining physical gates
- [Local recorded-clip replay](../tools/clip-replay/README.md): private Mac experiment reusing the native tracking core, with no Apple Account or video cloud upload

## Working Docs

- `docs/local-dev-playbook.md`: cheapest safe local workflow for Django + Vite, tmux layout, and small commit loop
- `docs/habits.md`: distilled Atomic Habits operating memo for product decisions and daily skill loops
- `docs/tdd-strategy.md`: focused test strategy for the proof and progress loop
- `docs/revenue-brief.md`: business prompt for revenue growth, pricing, and buyer focus
- `docs/release-checklist.md`: step-by-step checklist for local testing, push-to-main, deploy, and production verification
- `docs/production-runbook.md`: operator-focused production checks, verification, and recovery steps

## Product Framing

Use this order of truth when talking about Practica:

1. It helps the owner measure and improve drumming practice.
2. It preserves one private, member-owned proof and measurement archive.
3. It reports objective evidence with confidence, missingness and uncertainty.
4. It keeps existing workflows and infrastructure; commercialization is outside V1.

## Naming Guidance

Preferred global language:

- `member`
- `skill`
- `proof`
- `today`
- `progress`
- `private archive`

Allowed workflow-context language:

- `reviewer`
- `teacher`
- `student`
- `review request`
- `reviewer inbox`

Avoid broad public-marketplace framing or role-heavy identity framing unless a specific workflow needs it.
