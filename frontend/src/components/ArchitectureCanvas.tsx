import { useEffect, useMemo } from 'react'
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  useReactFlow,
  type NodeProps,
} from '@xyflow/react'
import type { ArchitectureEdge, ArchitectureSnapshot } from '../types/architecture'
import {
  createGraphLayout,
  type ArchitectureEdgeData,
  type FlowArchitectureNode,
} from '../utils/graphLayout'

interface ArchitectureCanvasProps {
  snapshot: ArchitectureSnapshot
  showExternal: boolean
  selectedNodeId: string | null
  focusedEdge: { sourceId: string; targetId: string } | null
  impactedIds: Set<string>
  dimImpact: boolean
  onNodeSelect: (nodeId: string) => void
  onEdgeSelect: (edge: ArchitectureEdge) => void
  onClearSelection: () => void
}

function ArchitectureNodeCard({ data, selected }: NodeProps<FlowArchitectureNode>) {
  const layer = data.layer.toLowerCase().replace(/[^a-z0-9-]/g, '-')
  return (
    <>
      <Handle type="target" position={Position.Left} aria-label={`Dependencies into ${data.label}`} />
      <div className={`architecture-node layer-${layer}${selected ? ' is-selected' : ''}${data.dimmed ? ' is-dimmed' : ''}${data.impacted ? ' is-impacted' : ''}`} role="group" aria-label={`${data.layer} ${data.label}, ${data.filePath}`}>
        <span className="node-accent" />
        <div className="node-copy">
          <span className="node-layer">{data.layer}</span>
          <strong>{data.label}</strong>
          <span className="node-file" title={data.filePath}>{data.filePath}</span>
        </div>
        <span className="node-trailing" aria-label={data.cycle ? 'Part of a dependency cycle' : data.nodeType}>
          {data.cycle ? '↻' : data.external ? '↗' : '·'}
        </span>
      </div>
      <Handle type="source" position={Position.Right} aria-label={`Dependencies from ${data.label}`} />
    </>
  )
}

const nodeTypes = { architecture: ArchitectureNodeCard }

function CanvasContents(props: ArchitectureCanvasProps) {
  const flow = useReactFlow()
  const graph = useMemo(
    () => createGraphLayout(props.snapshot, props.showExternal, props.impactedIds, props.dimImpact),
    [props.snapshot, props.showExternal, props.impactedIds, props.dimImpact],
  )

  useEffect(() => {
    if (!props.focusedEdge) return
    const targetNode = graph.nodes.find((node) => node.id === props.focusedEdge?.targetId)
    if (!targetNode) return
    void flow.setCenter(targetNode.position.x + 103, targetNode.position.y + 39, { zoom: 1.12, duration: 450 })
  }, [flow, graph.nodes, props.focusedEdge])

  const edges = useMemo(() => graph.edges.map((edge) => {
    const selected = props.focusedEdge?.sourceId === edge.source && props.focusedEdge?.targetId === edge.target
    return selected ? { ...edge, zIndex: 3, style: { ...edge.style, strokeWidth: 4 } } : edge
  }), [graph.edges, props.focusedEdge])

  return (
    <ReactFlow
      nodes={graph.nodes}
      edges={edges}
      nodeTypes={nodeTypes}
      fitView
      fitViewOptions={{ padding: 0.2, maxZoom: 1.2 }}
      minZoom={0.18}
      maxZoom={1.8}
      nodesDraggable
      nodesConnectable={false}
      onNodeClick={(_, node) => props.onNodeSelect(node.id)}
      onEdgeClick={(_, edge) => {
        const data = edge.data as ArchitectureEdgeData | undefined
        if (data) props.onEdgeSelect(data.architectureEdge)
      }}
      onPaneClick={props.onClearSelection}
      aria-label="Interactive software architecture dependency map"
    >
      <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#273047" />
      <MiniMap
        pannable
        zoomable
        bgColor="#111925"
        nodeColor={(node) => {
          const data = node.data as FlowArchitectureNode['data']
          return data.cycle ? '#fbbf24' : data.layer === 'frontend' ? '#a78bfa' : data.layer === 'api' ? '#38bdf8' : data.layer === 'services' ? '#34d399' : data.layer === 'repositories' ? '#fbbf24' : '#fb7185'
        }}
        maskColor="rgba(9, 13, 22, 0.72)"
      />
      <Controls showInteractive={false} position="bottom-left" />
    </ReactFlow>
  )
}

export function ArchitectureCanvas(props: ArchitectureCanvasProps) {
  return <CanvasContents {...props} />
}
