export type AssetType = 'substation' | 'water_pump' | 'water_zone' | 'hospital';
export type AssetStatus = 'operational' | 'failed' | 'protected';

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  lat: number;
  lon: number;
  population_served: number;
  hardening_cost_lakh: number;
  criticality: 'high' | 'medium' | 'low';
  source: string;
  requirements?: Record<string, { min_working: number }>;
}

export interface DependencyEdge {
  from: string;
  to: string;
  group: string;
  label: string;
}

export interface CityGraph {
  nodes: Asset[];
  edges: DependencyEdge[];
}

export interface CascadeRound {
  round: number;
  label: string;
  failed_nodes: string[];
}

export interface SimulationResult {
  initiating_failures: string[];
  protected_nodes: string[];
  rounds: CascadeRound[];
  failed_nodes: string[];
  failed_assets: Asset[];
  statuses: Record<string, AssetStatus>;
  failed_count: number;
  operational_count: number;
  affected_population_estimate: number;
  affected_water_zones: number;
  affected_hospitals: number;
  affected_pumps: number;
  failed_by_type: Record<string, number>;
  impact_score: number;
  impact_score_note: string;
}

export interface AssetRanking {
  asset_id: string;
  name: string;
  type: AssetType;
  impact_score: number;
  affected_population_estimate: number;
  affected_hospitals: number;
  failed_count: number;
  cascade_depth: number;
}

export interface OptimizationResult {
  budget_lakh: number;
  spent_lakh: number;
  remaining_lakh: number;
  selected_interventions: Array<{
    asset_id: string;
    name: string;
    type: AssetType;
    cost_lakh: number;
    worst_case_reduction: number;
    new_worst_case_impact: number;
  }>;
  protected_nodes: string[];
  baseline_worst_case_impact: number;
  optimized_worst_case_impact: number;
  worst_case_reduction_percent: number;
  optimization_method: string;
}
