import sampleSnapshot from '../mocks/sampleSnapshot.json'
import type { ArchitectureSnapshot, ImpactResponse } from '../types/architecture'

const mockSnapshot = sampleSnapshot as ArchitectureSnapshot

export async function getSnapshot(): Promise<ArchitectureSnapshot> {
  return structuredClone(mockSnapshot)
}

export async function scanProject(projectPath: string): Promise<ArchitectureSnapshot> {
  const snapshot = await getSnapshot()
  const segments = projectPath.trim().replace(/[\\/]+$/, '').split(/[\\/]/)
  snapshot.project_name = segments.at(-1) || snapshot.project_name
  return snapshot
}

export async function getImpact(nodeId: string): Promise<ImpactResponse> {
  const snapshot = await getSnapshot()
  const directDependencies = snapshot.edges
    .filter((edge) => edge.source_id === nodeId)
    .map((edge) => edge.target_id)

  const affected = new Set<string>()
  const frontier = [nodeId]
  while (frontier.length > 0) {
    const dependency = frontier.pop()
    if (!dependency) continue
    for (const edge of snapshot.edges) {
      if (edge.target_id === dependency && edge.source_id !== nodeId && !affected.has(edge.source_id)) {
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
