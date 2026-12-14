from __future__ import annotations

from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .data import load_city_data
from .engine import CascadeEngine

city_data = load_city_data()
engine = CascadeEngine(city_data["nodes"], city_data["edges"])

app = FastAPI(
    title="CASCADE API",
    description="A scenario-based urban infrastructure resilience simulator. Bundled city data is illustrative.",
    version="1.0.0",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class SimulateRequest(BaseModel):
    failed_nodes: list[str] = Field(min_length=1, max_length=10)
    protected_nodes: list[str] = Field(default_factory=list, max_length=50)


class OptimizeRequest(BaseModel):
    budget_lakh: float = Field(ge=0, le=100000)


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {"status": "ok", "service": "CASCADE API", "version": "1.0.0"}


@app.get("/api/city")
def get_city() -> dict[str, Any]:
    return {
        "city_name": city_data["city_name"],
        "data_notice": city_data["data_notice"],
        "currency": city_data["currency"],
        "node_count": len(city_data["nodes"]),
        "edge_count": len(city_data["edges"]),
    }


@app.get("/api/assets")
def get_assets() -> list[dict[str, Any]]:
    return city_data["nodes"]


@app.get("/api/graph")
def get_graph() -> dict[str, Any]:
    return {"nodes": city_data["nodes"], "edges": city_data["edges"]}


@app.post("/api/simulate")
def simulate(request: SimulateRequest) -> dict[str, Any]:
    try:
        return engine.simulate(request.failed_nodes, request.protected_nodes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/rank")
def rank_assets() -> dict[str, Any]:
    return {"rankings": engine.rank_single_failures()}


@app.post("/api/optimize")
def optimize(request: OptimizeRequest) -> dict[str, Any]:
    try:
        return engine.optimize_budget(request.budget_lakh)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


@app.get("/api/assumptions")
def assumptions() -> dict[str, Any]:
    return {
        "data_notice": city_data["data_notice"],
        "edge_direction": "provider -> dependent",
        "dependency_logic": "Requirement groups are ANDed; multiple providers inside a group are ORed. A node fails when a required group has fewer than min_working operational providers.",
        "population_note": "Population values are illustrative estimates for the demo water zones, not verified service connections.",
        "optimizer_note": "Hardening is modelled as protection from the selected initiating failure and propagated dependency loss. Costs and results are illustrative.",
    }
