import { useCallback, useEffect, useMemo } from 'react'
import {
  Background,
  BackgroundVariant,
  ControlButton,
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
      <div
        className={`architecture-node layer-${layer}${selected || data.selected ? ' is-selected' : ''}${data.dimmed ? ' is-dimmed' : ''}${data.impacted ? ' is-impacted' : ''}`}
        style={{ animationDelay: `${data.motionDelayMs}ms` }}
        role="group"
        aria-label={`${data.layer} ${data.label}, ${data.filePath}`}
      >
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
  const nodes = useMemo(
    () => graph.nodes.map((node) => ({
      ...node,
      data: { ...node.data, selected: node.id === props.selectedNodeId },
    })),
    [graph.nodes, props.selectedNodeId],
  )

  useEffect(() => {
    if (!props.focusedEdge) return
    const targetNode = graph.nodes.find((node) => node.id === props.focusedEdge?.targetId)
    if (!targetNode) return
    void flow.setCenter(targetNode.position.x + 103, targetNode.position.y + 39, { zoom: 1.12, duration: 450 })
  }, [flow, graph.nodes, props.focusedEdge])

  const fitGraphToAvailableArea = useCallback(() => {
    const canvas = document.querySelector('.map-canvas')
    if (!canvas) {
      void flow.fitView({ padding: '8%', duration: 460, maxZoom: 1.2 })
      return
    }

    const canvasBounds = canvas.getBoundingClientRect()
    const getOverlayInset = (selector: string, side: 'left' | 'right' | 'bottom') => {
      const overlay = document.querySelector(selector)
      if (!overlay) return 0

      const bounds = overlay.getBoundingClientRect()
      if (side === 'left' && bounds.right > canvasBounds.left && bounds.left < canvasBounds.right) {
        return Math.max(0, bounds.right - canvasBounds.left + 18)
      }
      if (side === 'right' && bounds.left < canvasBounds.right && bounds.right > canvasBounds.left) {
        return Math.max(0, canvasBounds.right - bounds.left + 18)
      }
      if (side === 'bottom' && bounds.top < canvasBounds.bottom && bounds.bottom > canvasBounds.top) {
        return Math.max(0, canvasBounds.bottom - bounds.top + 18)
      }
      return 0
    }

    const leftInset = getOverlayInset('.graph-outline', 'left') + 24
    const rightInset = getOverlayInset('.inspector', 'right') + 24
    const bottomInset = getOverlayInset('.violations-drawer', 'bottom') + 20

    void flow.fitView({
      padding: {
        top: '30px',
        right: `${rightInset}px`,
        bottom: `${bottomInset}px`,
        left: `${leftInset}px`,
      },
      duration: 460,
      maxZoom: 1.2,
    })
  }, [flow])

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => fitGraphToAvailableArea())
    return () => window.cancelAnimationFrame(frame)
  }, [fitGraphToAvailableArea, graph.nodes])

  const edges = useMemo(() => graph.edges.map((edge) => {
    const selected = props.focusedEdge?.sourceId === edge.source && props.focusedEdge?.targetId === edge.target
    return selected ? { ...edge, zIndex: 3, style: { ...edge.style, strokeWidth: 4 } } : edge
  }), [graph.edges, props.focusedEdge])

  return (
    <ReactFlow
      nodes={nodes}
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
      <Controls
        showInteractive={false}
        showFitView={false}
        position="bottom-left"
      >
        <ControlButton
          aria-label="Fit graph to visible area"
          title="Fit graph to visible area"
          onClick={fitGraphToAvailableArea}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        </ControlButton>
      </Controls>
    </ReactFlow>
  )
}

export function ArchitectureCanvas(props: ArchitectureCanvasProps) {
  return <CanvasContents {...props} />
}
