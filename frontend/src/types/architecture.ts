export type EvidenceSource = 'code' | 'config' | 'rule' | 'runtime' | 'adr'
export type NodeType = 'file' | 'module' | 'service' | 'database' | 'layer' | 'external'
export type RelationType = 'imports' | 'calls' | 'reads_writes' | 'depends_on'
export type Severity = 'critical' | 'high' | 'medium' | 'low'

export interface Evidence {
  source_type: EvidenceSource
  observed_value: string
  file_path?: string | null
  line_number?: number | null
  rule_id?: string | null
  confidence: number
  timestamp: string
}

export interface ArchitectureNode {
  id: string
  name: string
  node_type: NodeType
  layer?: string | null
  file_path?: string | null
  metadata: Record<string, unknown>
}

export interface ArchitectureEdge {
  source_id: string
  target_id: string
  relation_type: RelationType
  evidences: Evidence[]
}

export interface Violation {
  rule_id: string
  severity: Severity
  message: string
  source_id?: string | null
  target_id?: string | null
  evidences: Evidence[]
}

export interface GraphSummary {
  node_count: number
  edge_count: number
  violation_count: number
  cycle_count: number
}

export interface ArchitectureSnapshot {
  project_name: string
  created_at: string
  nodes: ArchitectureNode[]
  edges: ArchitectureEdge[]
  violations: Violation[]
  cycles: string[][]
  summary: GraphSummary
}

export interface ImpactResponse {
  node_id: string
  direct_dependencies: string[]
  impacted_nodes: string[]
  impact_count: number
}
