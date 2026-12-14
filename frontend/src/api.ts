import axios from 'axios';
import type { AssetRanking, CityGraph, OptimizationResult, SimulationResult } from './types';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api',
  timeout: 15000,
});

export async function getHealth() {
  const response = await api.get('/health');
  return response.data as { status: string; service: string; version: string };
}

export async function getGraph() {
  const response = await api.get('/graph');
  return response.data as CityGraph;
}

export async function getRankings() {
  const response = await api.get('/rank');
  return response.data.rankings as AssetRanking[];
}

export async function runSimulation(assetId: string, protectedNodes: string[] = []) {
  const response = await api.post('/simulate', {
    failed_nodes: [assetId],
    protected_nodes: protectedNodes,
  });
  return response.data as SimulationResult;
}

export async function runOptimization(budgetLakh: number) {
  const response = await api.post('/optimize', { budget_lakh: budgetLakh });
  return response.data as OptimizationResult;
}
