import axios from 'axios';
const BASE = '/api';
const http = axios.create({ baseURL: BASE });
http.interceptors.response.use(r => r.data, e => Promise.reject(e));

export type Dataset = {
  id: string;
  name: string;
  rows: number;
  columns: number;
  column_names: string[];
  column_types: Record<string, string>;
  preview: any[];
  status: string;
  summary?: any;
};

export type Stats = {
  total_datasets: number;
  total_rows: number;
  total_columns: number;
  models_trained: number;
  last_upload: string;
};

export type Insight = {
  type: string;
  title: string;
  description: string;
  confidence: number;
  severity: string;
};

export type Problem = {
  id: string;
  type: string;
  severity: string;
  column: string;
  title: string;
  description: string;
  count: number;
};

export type DiagnosisResult = {
  total_problems: number;
  problems: Problem[];
  summary: {
    rows: number;
    columns: number;
    missing_total: number;
    missing_columns: number;
    duplicate_rows: number;
    outlier_columns: number;
    useless_columns: number;
  };
};

export type CleanResult = {
  id: string;
  original_shape: number[];
  cleaned_shape: number[];
  changes: string[];
  total_changes: number;
  rows_before: number;
  rows_after: number;
  columns_before: number;
  columns_after: number;
  preview: any[];
  column_names: string[];
  column_types: Record<string, string>;
};

export type PredictionResult = {
  model: string;
  problem_type: string;
  accuracy: number;
  f1: number;
  rmse: number;
  mae: number;
  r2: number;
  cv_10_mean: number;
  cv_10_std: number;
  train_size: number;
  test_size: number;
  feature_importance: Record<string, number>;
  pred_vs_actual: { predicted: number; actual: number }[];
  residual_distribution: any[];
  training_history: { fold: number; r2: number; accuracy: number }[];
  model_comparison: Record<string, any>;
  predictions?: number[];
  actual?: number[];
  cleaning_log?: string[];
};

export const getDatasets = () => http.get<any, Dataset[]>('/datasets');
export const deleteDataset = (id: string) => http.delete<any, any>(`/datasets/${id}`);
export const getDataset = (id: string) => http.get<any, Dataset>(`/datasets/${id}`);
export const uploadDataset = (f: File) => { const fd = new FormData(); fd.append('file', f); return http.post<any, Dataset>('/upload', fd); };
export const getInsights = (id: string) => http.get<any, Insight[]>(`/insights/${id}`);
export const diagnoseDataset = (id: string) => http.get<any, DiagnosisResult>(`/datasets/${id}/diagnose`);
export const cleanDataset = (id: string) => http.post<any, CleanResult>(`/datasets/${id}/clean`);
export const predict = (d: { dataset_id: string; target_column: string; model: string }) => http.post<any, PredictionResult>('/predict', d);
export const getStats = () => http.get<any, Stats>('/stats');
export const runPipeline = (datasetId: string, target: string, model: string) =>
  http.post<any, any>(`/pipeline/${datasetId}`, { target_column: target, model });
