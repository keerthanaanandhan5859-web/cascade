from __future__ import annotations

from collections import defaultdict
from typing import Any

import networkx as nx


class CascadeEngine:
    """Deterministic dependency-failure simulator for a directed infrastructure graph.

    Edge direction is provider -> dependent. A dependent node can define one or more
    requirement groups. For each group, at least min_working upstream providers must
    remain operational. Groups are ANDed; providers within a group are ORed.
    """

    def __init__(self, nodes: list[dict[str, Any]], edges: list[dict[str, Any]]):
        self.nodes = {node["id"]: node for node in nodes}
        self.edges = edges
        self.graph = nx.DiGraph()
        self.graph.add_nodes_from(self.nodes.keys())
        self.incoming: dict[str, dict[str, list[str]]] = defaultdict(lambda: defaultdict(list))
        for edge in edges:
            source, target, group = edge["from"], edge["to"], edge["group"]
            if source not in self.nodes or target not in self.nodes:
                raise ValueError(f"Dependency edge references unknown asset: {source} -> {target}")
            self.graph.add_edge(source, target, group=group, label=edge.get("label", group))
            self.incoming[target][group].append(source)

    def _requirements_met(self, node_id: str, failed: set[str]) -> bool:
        requirements = self.nodes[node_id].get("requirements", {})
        for group, config in requirements.items():
            providers = self.incoming[node_id].get(group, [])
            min_working = int(config.get("min_working", 1))
            working = sum(1 for provider in providers if provider not in failed)
            if working < min_working:
                return False
        return True

    def simulate(self, failed_nodes: list[str], protected_nodes: list[str] | None = None) -> dict[str, Any]:
        protected = set(protected_nodes or [])
        unknown = [node for node in failed_nodes + list(protected) if node not in self.nodes]
        if unknown:
            raise ValueError(f"Unknown asset ID(s): {', '.join(sorted(set(unknown)))}")

        # A protected node resists both the selected initiating failure and propagated loss.
        failed = {node for node in failed_nodes if node not in protected}
        rounds: list[dict[str, Any]] = []
        if failed:
            rounds.append({"round": 0, "label": "Initiating failure", "failed_nodes": sorted(failed)})

        max_rounds = max(1, len(self.nodes))
        for round_number in range(1, max_rounds + 1):
            newly_failed: list[str] = []
            for node_id, node in self.nodes.items():
                if node_id in failed or node_id in protected:
                    continue
                if node.get("requirements") and not self._requirements_met(node_id, failed):
                    newly_failed.append(node_id)
            if not newly_failed:
                break
            failed.update(newly_failed)
            rounds.append({
                "round": round_number,
                "label": f"Propagation round {round_number}",
                "failed_nodes": sorted(newly_failed),
            })

        failed_assets = [self.nodes[node_id] for node_id in sorted(failed)]
        failed_by_type: dict[str, int] = defaultdict(int)
        affected_population = 0
        affected_water_zones = 0
        affected_hospitals = 0
        affected_pumps = 0
        for asset in failed_assets:
            asset_type = asset["type"]
            failed_by_type[asset_type] += 1
            if asset_type == "water_zone":
                affected_population += int(asset.get("population_served", 0))
                affected_water_zones += 1
            elif asset_type == "hospital":
                affected_hospitals += 1
            elif asset_type == "water_pump":
                affected_pumps += 1

        # Transparent prioritization proxy, not a validated measure of human harm.
        impact_score = affected_population + affected_hospitals * 5000 + affected_pumps * 1000
        statuses = {
            node_id: ("failed" if node_id in failed else "protected" if node_id in protected else "operational")
            for node_id in self.nodes
        }
        return {
            "initiating_failures": [node for node in failed_nodes if node not in protected],
            "protected_nodes": sorted(protected),
            "rounds": rounds,
            "failed_nodes": sorted(failed),
            "failed_assets": failed_assets,
            "statuses": statuses,
            "failed_count": len(failed),
            "operational_count": len(self.nodes) - len(failed),
            "affected_population_estimate": affected_population,
            "affected_water_zones": affected_water_zones,
            "affected_hospitals": affected_hospitals,
            "affected_pumps": affected_pumps,
            "failed_by_type": dict(failed_by_type),
            "impact_score": impact_score,
            "impact_score_note": "Illustrative prioritization index = estimated population in failed water zones + 5,000 per failed hospital + 1,000 per failed water pump. It is a demo weighting, not a validated health or economic impact metric.",
        }

    def rank_single_failures(self) -> list[dict[str, Any]]:
        rankings = []
        for node_id, node in self.nodes.items():
            result = self.simulate([node_id])
            rankings.append({
                "asset_id": node_id,
                "name": node["name"],
                "type": node["type"],
                "impact_score": result["impact_score"],
                "affected_population_estimate": result["affected_population_estimate"],
                "affected_hospitals": result["affected_hospitals"],
                "failed_count": result["failed_count"],
                "cascade_depth": max((r["round"] for r in result["rounds"]), default=0),
            })
        return sorted(rankings, key=lambda item: (item["impact_score"], item["failed_count"]), reverse=True)

    def optimize_budget(self, budget_lakh: float) -> dict[str, Any]:
        if budget_lakh < 0:
            raise ValueError("Budget must be zero or greater")

        candidates = [
            node for node in self.nodes.values()
            if float(node.get("hardening_cost_lakh", 0)) > 0
        ]
        scenario_ids = list(self.nodes.keys())

        def evaluate(protected: set[str]) -> tuple[int, list[dict[str, Any]]]:
            results = []
            for scenario_id in scenario_ids:
                result = self.simulate([scenario_id], sorted(protected))
                results.append({
                    "scenario_asset_id": scenario_id,
                    "impact_score": result["impact_score"],
                    "failed_count": result["failed_count"],
                    "affected_population_estimate": result["affected_population_estimate"],
                    "affected_hospitals": result["affected_hospitals"],
                })
            worst = max((item["impact_score"] for item in results), default=0)
            return worst, results

        baseline_worst, baseline_scenarios = evaluate(set())
        protected: set[str] = set()
        spent = 0.0
        decisions: list[dict[str, Any]] = []
        current_worst = baseline_worst

        # Greedy minimax optimization: choose the affordable hardening action that
        # produces the largest reduction in worst-case impact per lakh spent.
        while True:
            best: tuple[float, int, float, dict[str, Any]] | None = None
            for candidate in candidates:
                node_id = candidate["id"]
                cost = float(candidate.get("hardening_cost_lakh", 0))
                if node_id in protected or spent + cost > budget_lakh:
                    continue
                trial_worst, _ = evaluate(protected | {node_id})
                reduction = current_worst - trial_worst
                ratio = reduction / cost if cost > 0 else 0
                proposal = (ratio, reduction, -cost, candidate)
                if reduction > 0 and (best is None or proposal[:3] > best[:3]):
                    best = proposal
            if best is None:
                break
            _, reduction, _, selected = best
            node_id = selected["id"]
            cost = float(selected.get("hardening_cost_lakh", 0))
            protected.add(node_id)
            spent += cost
            new_worst, _ = evaluate(protected)
            decisions.append({
                "asset_id": node_id,
                "name": selected["name"],
                "type": selected["type"],
                "cost_lakh": cost,
                "worst_case_reduction": reduction,
                "new_worst_case_impact": new_worst,
            })
            current_worst = new_worst

        final_worst, final_scenarios = evaluate(protected)
        reduction_percent = ((baseline_worst - final_worst) / baseline_worst * 100) if baseline_worst else 0.0
        return {
            "budget_lakh": round(budget_lakh, 2),
            "spent_lakh": round(spent, 2),
            "remaining_lakh": round(budget_lakh - spent, 2),
            "selected_interventions": decisions,
            "protected_nodes": sorted(protected),
            "baseline_worst_case_impact": baseline_worst,
            "optimized_worst_case_impact": final_worst,
            "worst_case_reduction_percent": round(reduction_percent, 1),
            "baseline_scenarios": baseline_scenarios,
            "optimized_scenarios": final_scenarios,
            "optimization_method": "Greedy minimax heuristic over single-asset failure scenarios. Results depend on the illustrative intervention costs and protection model; not a certified engineering investment plan.",
        }
