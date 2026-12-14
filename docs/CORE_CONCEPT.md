# CASCADE core concept

## Problem
City services depend on one another. Electricity can power water pumps and hospitals; water availability can affect hospital operations; road access can influence emergency-service reachability. A failure in an upstream asset may therefore create downstream service disruption.

## Product
CASCADE is a software-only, scenario-based decision-support prototype. It builds a directed infrastructure dependency graph, allows a user to disable an asset, propagates failures according to explicit dependency rules, ranks assets by simulated impact and tests budget-constrained protection actions.

## What it is not
- Not a real-time monitoring or failure-prediction system.
- Not a certified hydraulic, electrical-grid or hospital continuity model.
- Not a representation of verified Chennai utility connections.
- Not an automated system that authorizes physical infrastructure work.

## Core logic
1. Represent each infrastructure asset as a node.
2. Represent service dependencies as directed edges from provider to dependent.
3. Group incoming edges by requirement type (power, water, etc.).
4. For each requirement group, define how many providers must remain operational.
5. Remove a selected asset and propagate failures until no additional node fails.
6. Aggregate service impact using clearly disclosed demo metrics.
7. Test single-node failure scenarios to rank critical assets.
8. Evaluate protection actions under a given budget using a greedy minimax heuristic.

## Research-grade extensions
- Multi-scenario and N-k failure analysis.
- Time-dependent backup duration and restoration.
- Demand and capacity constraints.
- Uncertain dependency probabilities and Monte Carlo sensitivity analysis.
- Road accessibility and emergency travel-time effects.
- Validation with permissioned utility data and documented historical events.
