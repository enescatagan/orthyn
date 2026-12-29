import dagre from '@dagrejs/dagre'
import type { Edge, Node } from '@xyflow/react'
import type { ArchitectureEdge, ArchitectureSnapshot } from '../types/architecture'

export const NODE_WIDTH = 206
export const NODE_HEIGHT = 78

export interface ArchitectureNodeData extends Record<string, unknown> {
  label: string
  layer: string
  nodeType: string
  filePath: string
  external: boolean
  cycle: boolean
  impacted: boolean
  dimmed: boolean
  motionDelayMs: number
  selected: boolean
}

export interface ArchitectureEdgeData extends Record<string, unknown> {
  architectureEdge: ArchitectureEdge
  violation: boolean
  cycle: boolean
  violationLabel?: string
}

export type FlowArchitectureNode = Node<ArchitectureNodeData, 'architecture'>
export type FlowArchitectureEdge = Edge<ArchitectureEdgeData>

export function createGraphLayout(
  snapshot: ArchitectureSnapshot,
  showExternal: boolean,
  impactedIds: Set<string>,
  dimImpact: boolean,
): { nodes: FlowArchitectureNode[]; edges: FlowArchitectureEdge[] } {
  const visibleNodes = snapshot.nodes.filter((node) => showExternal || node.node_type !== 'external')
  const visibleIds = new Set(visibleNodes.map((node) => node.id))
  const cycleIds = new Set(snapshot.cycles.flat())
  const violationByPair = new Map<string, string>()
  const cycleEdgePairs = new Set<string>()

  for (const violation of snapshot.violations) {
    if (violation.source_id && violation.target_id) {
      violationByPair.set(`${violation.source_id}::${violation.target_id}`, violation.rule_id)
    }
  }

  for (const cycle of snapshot.cycles) {
    const cycleNodes =
      cycle.length > 2 && cycle[0] === cycle[cycle.length - 1]
        ? cycle.slice(0, -1)
        : cycle

    if (cycleNodes.length < 2) continue

    for (let index = 0; index < cycleNodes.length; index += 1) {
      const sourceId = cycleNodes[index]
      const targetId = cycleNodes[(index + 1) % cycleNodes.length]

      cycleEdgePairs.add(`${sourceId}::${targetId}`)
    }
  }

  const layerOrder = ['frontend', 'api', 'services', 'repositories', 'models']
  const groupNames = [...new Set(visibleNodes.map((node) => node.layer ?? 'unassigned'))].sort((left, right) => {
    const leftIndex = layerOrder.indexOf(left)
    const rightIndex = layerOrder.indexOf(right)
    return (leftIndex < 0 ? layerOrder.length : leftIndex) - (rightIndex < 0 ? layerOrder.length : rightIndex)
  })
  const visibleEdges = snapshot.edges.filter((edge) => visibleIds.has(edge.source_id) && visibleIds.has(edge.target_id))
  const positions = new Map<string, { x: number; y: number }>()
  let laneY = 0
  let widestLane = 0

  for (const groupName of groupNames) {
    const groupNodes = visibleNodes.filter((node) => (node.layer ?? 'unassigned') === groupName)
    const groupIds = new Set(groupNodes.map((node) => node.id))
    const lane = new dagre.graphlib.Graph({ multigraph: true })
    lane.setDefaultEdgeLabel(() => ({}))
    lane.setGraph({ rankdir: 'LR', nodesep: 32, ranksep: 48, marginx: 4, marginy: 4 })
    for (const node of groupNodes) lane.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
    visibleEdges.forEach((edge, index) => {
      if (groupIds.has(edge.source_id) && groupIds.has(edge.target_id)) {
        lane.setEdge(edge.source_id, edge.target_id, {}, `${edge.relation_type}-${index}`)
      }
    })
    dagre.layout(lane)

    const lanePositions = groupNodes.map((node) => lane.node(node.id) as { x: number; y: number })
    const minX = Math.min(...lanePositions.map((position) => position.x - NODE_WIDTH / 2))
    const maxX = Math.max(...lanePositions.map((position) => position.x + NODE_WIDTH / 2))
    const laneWidth = maxX - minX
    widestLane = Math.max(widestLane, laneWidth)
    groupNodes.forEach((node) => {
      const position = lane.node(node.id) as { x: number; y: number }
      positions.set(node.id, { x: position.x - NODE_WIDTH / 2 - minX, y: laneY })
    })
    laneY += NODE_HEIGHT + 42
  }

  const nodes = visibleNodes.map((node, index) => {
    const position = positions.get(node.id) ?? { x: 0, y: 0 }
    const laneNodes = visibleNodes.filter((item) => (item.layer ?? 'unassigned') === (node.layer ?? 'unassigned'))
    const laneWidth = laneNodes.reduce((width, item) => {
      const itemPosition = positions.get(item.id)
      return Math.max(width, itemPosition ? itemPosition.x + NODE_WIDTH : 0)
    }, 0)
    const impacted = impactedIds.has(node.id)
    return {
      id: node.id,
      type: 'architecture' as const,
      position: { x: position.x + (widestLane - laneWidth) / 2, y: position.y },
      data: {
        label: node.name,
        layer: node.layer ?? 'unassigned',
        nodeType: node.node_type,
        filePath: node.file_path ?? 'No source file',
        external: node.node_type === 'external',
        cycle: cycleIds.has(node.id),
        impacted,
        dimmed: dimImpact && !impacted && !cycleIds.has(node.id),
        motionDelayMs: index * 55,
        selected: false,
      },
    }
  })

  const edges = visibleEdges.map((edge, index) => {
    const pairKey = `${edge.source_id}::${edge.target_id}`
    const ruleId = violationByPair.get(pairKey)
    const isCycleEdge = cycleEdgePairs.has(pairKey)
    const isViolation = Boolean(ruleId)
    const edgeColor = isViolation
      ? '#fb7185'
      : isCycleEdge
        ? '#fbbf24'
        : '#65718a'

    return {
      id: `${edge.source_id}-${edge.target_id}-${edge.relation_type}-${index}`,
      source: edge.source_id,
      target: edge.target_id,
      type: 'smoothstep',
      animated: isViolation || isCycleEdge,
      markerEnd: {
        type: 'arrowclosed' as const,
        color: edgeColor,
      },
      style: {
        stroke: edgeColor,
        strokeWidth: isViolation ? 2.5 : isCycleEdge ? 2.25 : 1.35,
        strokeDasharray: isViolation ? '7 5' : isCycleEdge ? '5 4' : undefined,
      },
      label: ruleId,
      labelStyle: { fill: '#fecdd3', fontSize: 10, fontWeight: 700 },
      labelBgStyle: { fill: '#321b28', fillOpacity: 0.92 },
      data: {
        architectureEdge: edge,
        violation: isViolation,
        cycle: isCycleEdge,
        violationLabel: ruleId,
      },
    }
  })

  return { nodes, edges }
}
