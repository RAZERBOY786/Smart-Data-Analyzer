export interface Dataset {
  id: string;
  name: string;
  rows: number;
  columns: number;
  column_names: string[];
  column_types: Record<string, string>;
  preview: any[];
  status: string;
  summary?: any;
}

export interface Insight {
  type: string;
  title: string;
  description: string;
  confidence: number;
  severity: string;
}

export interface Problem {
  id: string;
  type: string;
  severity: string;
  column: string;
  title: string;
  description: string;
  count: number;
}

export interface DiagnosisResult {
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
}

export interface CleanResult {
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
}

const BACKEND_URL = 'http://10.99.185.117:5000';

export const API_BASE = BACKEND_URL;

const handleResponse = async (res: Response) => {
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.error || `Request failed with status ${res.status}`);
  }
  return res.json();
};

export const getDatasets = async () => {
  const res = await fetch(`${API_BASE}/api/datasets`);
  return handleResponse(res);
};

export const getStats = async () => {
  const res = await fetch(`${API_BASE}/api/stats`);
  return handleResponse(res);
};

export const getPrediction = async (dataset_id: string, model: string, target_column: string) => {
  const res = await fetch(`${API_BASE}/api/predict`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dataset_id, model, target_column }),
  });
  return handleResponse(res);
};

export const getInsights = async (dataset_id: string) => {
  const res = await fetch(`${API_BASE}/api/insights/${dataset_id}`);
  return handleResponse(res);
};

export const uploadDataset = async (uri: string, name: string) => {
  const formData = new FormData();
  const ext = name.split('.').pop()?.toLowerCase() || 'csv';
  const mimeMap: Record<string, string> = {
    csv: 'text/csv',
    json: 'application/json',
    tsv: 'text/tab-separated-values',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    xls: 'application/vnd.ms-excel',
  };
  formData.append('file', { uri, name, type: mimeMap[ext] || 'text/csv' } as any);
  const res = await fetch(`${API_BASE}/api/upload`, { method: 'POST', body: formData });
  return handleResponse(res);
};

export const deleteDataset = async (id: string) => {
  const res = await fetch(`${API_BASE}/api/datasets/${id}`, { method: 'DELETE' });
  return handleResponse(res);
};

export const diagnoseDataset = async (id: string): Promise<DiagnosisResult> => {
  const res = await fetch(`${API_BASE}/api/datasets/${id}/diagnose`);
  return handleResponse(res);
};

export const cleanDataset = async (id: string): Promise<CleanResult> => {
  const res = await fetch(`${API_BASE}/api/datasets/${id}/clean`, { method: 'POST' });
  return handleResponse(res);
};
