# CASCADE — Critical Infrastructure Cascade & Resilience Simulator

CASCADE is a software-only, scenario-based prototype for exploring how failures in one infrastructure asset can affect dependent city services. It models a directed dependency graph, propagates failures, ranks single points of failure, and uses a greedy budget optimizer to test illustrative resilience investments.

> **Important demo-data notice:** The bundled network is synthetic and Chennai-inspired only in its map placement. Asset names, coordinates, service populations, intervention costs and dependency connections are illustrative. They are **not** verified Chennai utility assets, actual electricity feeder connections, pipeline connections or municipal records. CASCADE is not a live control system and does not predict when real infrastructure will fail.

## What is included

- **Backend:** FastAPI + NetworkX. Provides graph, simulation, critical-asset ranking and budget-optimization APIs.
- **Frontend:** React + TypeScript + Vite + Leaflet. Provides an interactive map, asset inspector, failure timeline, ranking table and optimizer view.
- **Bundled data:** A small synthetic multi-layer example with power, water and hospital dependencies.
- **Tests:** Unit tests for failure propagation and protection behaviour.

## Architecture

```text
Synthetic / imported city asset data
              |
              v
        City graph loader
              |
       provider -> dependent
              |
              v
      Dependency rule engine
              |
        Cascade simulator
          /         \
         v           v
  Asset ranking   Budget optimizer
          \         /
              v
          FastAPI
              |
       React + Leaflet UI
```

Dependency logic:

- Edge direction is **provider → dependent**.
- A node may have one or more requirement groups, such as `power` and `water`.
- Requirement groups are combined with AND logic: every group must be satisfied.
- Providers within one group are alternatives (OR logic). The group remains available when at least `min_working` providers are operational.
- A node fails when any required group falls below its minimum working-provider count.

The demo optimizer uses a **greedy minimax heuristic** across single-asset failure scenarios. It models a selected hardening intervention as protecting that asset from initiating and propagated failure. This is a deliberately simple prototype abstraction, not a detailed engineering model of generators, storage duration, switching equipment or repair times.

## Requirements

- Python 3.10 or newer (Python 3.11/3.12 recommended)
- Node.js 20 or newer
- npm
- Internet connection for OpenStreetMap map tiles and Google Fonts (the app itself uses bundled data and does not need an external AI key)

## Run on Windows

Open two terminals.

### Terminal 1 — Backend

```powershell
cd CASCADE\source\backend
py -m venv .venv
.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

If PowerShell blocks virtual-environment activation, use this command for the current terminal:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.venv\Scripts\Activate.ps1
```

Backend endpoints:

- API health: http://127.0.0.1:8000/api/health
- Interactive API docs: http://127.0.0.1:8000/docs
- City graph: http://127.0.0.1:8000/api/graph

### Terminal 2 — Frontend

```powershell
cd CASCADE\source\frontend
npm install
npm run dev
```

Open the URL printed by Vite, normally http://localhost:5173.

## Run on macOS / Linux

### Backend

```bash
cd CASCADE/source/backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd CASCADE/source/frontend
npm install
npm run dev
```

## How to use the prototype

1. Start both backend and frontend.
2. Select an infrastructure node by clicking a marker on the map or an item in the critical asset ranking.
3. Click **Simulate asset failure**.
4. Review the propagation rounds, affected assets and estimated population in failed water zones.
5. Enter a budget in ₹ lakh and click **Optimize budget**.
6. Review the suggested protection actions and compare baseline versus optimized worst-case impact index.
7. Click **Reset scenario** to clear the active result.

## API reference

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Backend health |
| GET | `/api/city` | City metadata and data notice |
| GET | `/api/assets` | Infrastructure assets |
| GET | `/api/graph` | Nodes and dependency edges |
| POST | `/api/simulate` | Run one or more initiating failures |
| GET | `/api/rank` | Rank assets by single-failure impact |
| POST | `/api/optimize` | Greedy budget-constrained resilience optimization |
| GET | `/api/assumptions` | Model and data assumptions |

Example simulation request:

```json
{
  "failed_nodes": ["S01"],
  "protected_nodes": []
}
```

Example budget request:

```json
{
  "budget_lakh": 10
}
```

## Run backend tests

From `source/backend` with the virtual environment activated:

```bash
python -m unittest discover -s tests -v
```

## Changing or expanding the city data

Edit `backend/app/seed_city.json`.

Each node must have:

- `id`: unique stable ID
- `name`: display name
- `type`: `substation`, `water_pump`, `water_zone` or `hospital` (the UI has colours for these types)
- `lat`, `lon`: map coordinates
- `population_served`: only used for service-zone exposure in this demo
- `hardening_cost_lakh`: illustrative investment cost used by the optimizer
- `requirements`: optional dependency groups and minimum working providers

Each edge must have:

- `from`: provider node ID
- `to`: dependent node ID
- `group`: dependency group on the dependent node (for example `power` or `water`)
- `label`: display description

For example, if a hospital requires both electricity and water, it should have at least one incoming `power` edge and one incoming `water` edge, and define both requirements. To model redundancy, add multiple providers in the same group and set `min_working` accordingly.

Do not infer real utility dependencies from nearest distance and present them as facts. Record whether each relationship is verified, inferred or synthetic, and test multiple plausible dependency scenarios before making strong claims.

## Production / real-city next steps

1. Obtain permissioned, authoritative utility asset and connectivity data from relevant agencies.
2. Add source, timestamp, confidence and verification status to every asset and edge.
3. Replace the static JSON loader with PostgreSQL/PostGIS and versioned graph snapshots.
4. Model operational details such as backup duration, storage capacity, switching, repair time, partial service and demand.
5. Calibrate population exposure with authoritative service-area and population data; avoid double counting across services.
6. Add sensitivity analysis and historical case-study validation.
7. Add role-based access, audit logging, authentication, rate limits, monitoring and backups.
8. Treat recommendations as decision support; infrastructure changes require qualified engineering and agency approval.

## Deployment notes

For a hackathon demo, run the backend and frontend locally on one laptop. The map tiles need internet access. For a hosted demo, deploy the FastAPI backend to a container-capable host and the Vite frontend to a static host. Set `VITE_API_URL` at frontend build time to the deployed backend API base URL (including `/api`). Update CORS origins in `backend/app/main.py` to the exact frontend domain before public deployment.

## Project limitations

- The bundled network is synthetic; map markers do not identify actual municipal assets.
- The graph does not model road routing or ambulance travel time in this MVP.
- A failed water zone's population is an illustrative exposure estimate, not measured customer impact.
- The impact index is transparent but uses demo weights: affected population + 5,000 per failed hospital + 1,000 per failed pump.
- The optimizer assumes hardening protects an asset completely in the scenario model. Real interventions have finite reliability, costs and operating constraints.
- There is no live sensor feed, hardware, camera input or real-time failure prediction.

## Suggested team split

- **Member 1 — Data & graph:** curate assets, dependencies, data lineage and city graph.
- **Member 2 — Simulation & optimization:** failure propagation, impact metrics, ranking, optimization and tests.
- **Member 3 — Frontend & demo:** map, asset selection, scenario animation, dashboards and presentation.

## License

Choose a license before publishing this project publicly. OpenStreetMap data and tiles are subject to OpenStreetMap's attribution and usage policies. Do not bundle third-party data without checking its license and attribution requirements.
