import sampleSnapshot from '../mocks/sampleSnapshot.json'
import type { ArchitectureSnapshot, ImpactResponse } from '../types/architecture'

interface ApiScanResponse {
  scan_id: string
  snapshot: ArchitectureSnapshot
}

export interface ScanResult {
  scanId: string
  snapshot: ArchitectureSnapshot
  source: 'demo' | 'live'
}

interface RequestOptions {
  method?: 'GET' | 'POST'
  body?: string
}

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'
).replace(/\/+$/, '')

const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA === 'true'
const mockSnapshot = sampleSnapshot as ArchitectureSnapshot

async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  let response: Response

  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: options.body
        ? { 'Content-Type': 'application/json' }
        : undefined,
      body: options.body,
    })
  } catch {
    throw new Error(
      `Could not connect to the Orthyn API at ${API_BASE_URL}.`,
    )
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as {
      detail?: unknown
    } | null

    const detail =
      typeof payload?.detail === 'string'
        ? payload.detail
        : payload?.detail
          ? JSON.stringify(payload.detail)
          : `API request failed with status ${response.status}.`

    throw new Error(detail)
  }

  return (await response.json()) as T
}

function getMockImpact(nodeId: string): ImpactResponse {
  const directDependencies = mockSnapshot.edges
    .filter((edge) => edge.source_id === nodeId)
    .map((edge) => edge.target_id)

  const affected = new Set<string>()
  const frontier = [nodeId]

  while (frontier.length > 0) {
    const dependency = frontier.pop()
    if (!dependency) continue

    for (const edge of mockSnapshot.edges) {
      if (
        edge.target_id === dependency &&
        edge.source_id !== nodeId &&
        !affected.has(edge.source_id)
      ) {
        affected.add(edge.source_id)
        frontier.push(edge.source_id)
      }
    }
  }

  return {
    node_id: nodeId,
    direct_dependencies: [...new Set(directDependencies)].sort(),
    impacted_nodes: [...affected].sort(),
    impact_count: affected.size,
  }
}

export async function getSnapshot(
  scanId?: string,
): Promise<ArchitectureSnapshot> {
  if (USE_MOCK_DATA || !scanId) {
    return structuredClone(mockSnapshot)
  }

  return apiRequest<ArchitectureSnapshot>(
    `/api/v1/scans/${encodeURIComponent(scanId)}`,
  )
}

export async function scanProject(projectPath: string): Promise<ScanResult> {
  const cleanPath = projectPath.trim()

  if (!cleanPath) {
    throw new Error('Enter a project path before starting the scan.')
  }

  if (USE_MOCK_DATA) {
    const snapshot = structuredClone(mockSnapshot)
    const segments = cleanPath.replace(/[\\/]+$/, '').split(/[\\/]/)
    snapshot.project_name = segments.at(-1) || snapshot.project_name

    return {
      scanId: 'demo',
      snapshot,
      source: 'demo',
    }
  }

  const result = await apiRequest<ApiScanResponse>('/api/v1/scans', {
    method: 'POST',
    body: JSON.stringify({
      project_path: cleanPath,
      config_path: null,
    }),
  })

  return {
    scanId: result.scan_id,
    snapshot: result.snapshot,
    source: 'live',
  }
}

export async function getImpact(
  scanId: string | null,
  nodeId: string,
): Promise<ImpactResponse> {
  if (USE_MOCK_DATA || !scanId || scanId === 'demo') {
    return getMockImpact(nodeId)
  }

  const query = new URLSearchParams({ node_id: nodeId })

  return apiRequest<ImpactResponse>(
    `/api/v1/scans/${encodeURIComponent(scanId)}/impact?${query.toString()}`,
  )
}