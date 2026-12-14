# CASCADE — three-person team split

## Member 1 — City data and graph

- Curate the asset dataset and source/assumption notes.
- Define stable node IDs and provider-to-dependent edge direction.
- Add nodes, requirements and dependency edges to `backend/app/seed_city.json`.
- Validate coordinates, graph connectivity and dependency groups.
- Own `GET /api/city`, `GET /api/assets` and `GET /api/graph` integration.

## Member 2 — Simulation and optimization

- Own `backend/app/engine.py` and the engine unit tests.
- Implement cascade propagation and affected-service metrics.
- Review critical asset rankings.
- Improve budget optimization and run sensitivity tests.
- Ensure every recommendation is traceable to explicit model assumptions.

## Member 3 — Frontend and demo

- Own `frontend/src/App.tsx`, `frontend/src/index.css` and map components.
- Build the city overview, asset inspector and simulation timeline.
- Connect to the FastAPI endpoints through `frontend/src/api.ts`.
- Test responsive layout, error states and demo flow.
- Prepare the live demonstration and pitch.

## Integration contract

Agree on these before parallel coding:

1. Node IDs are stable strings (for example `S01`, `P01`, `W01`, `H01`).
2. Dependency direction is `provider -> dependent`.
3. A dependency edge has `from`, `to`, `group` and `label`.
4. Requirement groups are attached to the dependent node, with `min_working`.
5. Backend response shapes are defined in `frontend/src/types.ts` and the FastAPI routes.

## Eight-hour minimum milestone plan

- Hour 1: agree IDs, graph schema and working mock API response.
- Hours 2–3: graph/data, simulator and map built in parallel.
- Hour 4: frontend calls real graph and simulation endpoints.
- Hours 5–6: ranking and budget optimizer integrated.
- Hour 7: test known scenarios and error handling.
- Hour 8: freeze scope, rehearse the demo and prepare assumption disclosures.
