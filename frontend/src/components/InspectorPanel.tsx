import type { ArchitectureEdge, ArchitectureNode, ArchitectureSnapshot, Violation } from '../types/architecture'

interface InspectorPanelProps {
  snapshot: ArchitectureSnapshot
  node: ArchitectureNode | null
  edge: ArchitectureEdge | null
  violation: Violation | null
  impactIds: string[] | null
  impactLoading: boolean
  onShowImpact: (nodeId: string) => void
  onClearImpact: () => void
}

function EvidenceList({ violation, edge }: { violation: Violation | null; edge: ArchitectureEdge | null }) {
  const evidences = violation?.evidences ?? edge?.evidences ?? []
  if (evidences.length === 0) return <p className="empty-detail">No evidence is attached to this relationship.</p>
  return (
    <div className="evidence-list">
      {evidences.map((evidence, index) => (
        <article className="evidence-card" key={`${evidence.file_path}-${evidence.line_number}-${index}`}>
          <div className="evidence-meta"><span className="evidence-source"><i />{evidence.source_type}</span><span>{Math.round(evidence.confidence * 100)}% confidence</span></div>
          <code>{evidence.observed_value}</code>
          <div className="evidence-location"><span>↳</span>{evidence.file_path ?? 'Runtime evidence'}{evidence.line_number ? `:${evidence.line_number}` : ''}</div>
        </article>
      ))}
    </div>
  )
}

export function InspectorPanel({ snapshot, node, edge, violation, impactIds, impactLoading, onShowImpact, onClearImpact }: InspectorPanelProps) {
  const selectedNode = node ?? (edge ? snapshot.nodes.find((item) => item.id === edge.source_id) ?? null : null)
  return (
    <aside className="inspector panel-shell" aria-label="Selection inspector">
      <div className="panel-heading">
        <div><p className="eyebrow">DETAILS</p><h2>Inspector</h2></div>
        <span className="panel-icon" aria-hidden="true">◧</span>
      </div>
      {!node && !edge ? (
        <div className="inspector-empty">
          <div className="empty-orbit" aria-hidden="true"><span>◉</span><i /><b /></div>
          <strong>Select a node or edge</strong>
          <p>Explore dependencies and evidence from the architecture map.</p>
        </div>
      ) : (
        <div className="inspector-content">
          {violation && <div className="violation-callout"><span className="severity-pill">{violation.severity}</span><strong>{violation.rule_id}</strong><p>{violation.message}</p></div>}
          {selectedNode && <>
            <section className="detail-section">
              <p className="section-label">{node ? 'SELECTED NODE' : 'SOURCE NODE'}</p>
              <h3>{selectedNode.name}</h3>
              <p className="node-id">{selectedNode.id}</p>
              <dl className="detail-grid">
                <div><dt>Layer</dt><dd><span className={`layer-chip layer-chip-${(selectedNode.layer ?? 'unassigned').toLowerCase()}`}>{selectedNode.layer ?? 'Unassigned'}</span></dd></div>
                <div><dt>Type</dt><dd>{selectedNode.node_type}</dd></div>
                <div className="detail-wide"><dt>Source file</dt><dd className="source-path">{selectedNode.file_path ?? 'External dependency'}</dd></div>
              </dl>
              {node && <button className="impact-button" type="button" onClick={() => impactIds ? onClearImpact() : onShowImpact(node.id)} disabled={impactLoading}>
                <span aria-hidden="true">{impactLoading ? '◌' : impactIds ? '×' : '◎'}</span>
                {impactLoading ? 'Calculating impact…' : impactIds ? 'Clear impact view' : 'Show impact analysis'}
              </button>}
              {impactIds && <p className="impact-result"><b>{impactIds.filter((id) => id !== selectedNode?.id).length}</b> upstream components may be affected.</p>}
            </section>
            {node && <section className="detail-section"><p className="section-label">DIRECT DEPENDENCIES</p><div className="dependency-list">
              {snapshot.edges.filter((item) => item.source_id === node.id).map((item) => <span key={`${item.target_id}-${item.relation_type}`}>{snapshot.nodes.find((target) => target.id === item.target_id)?.name ?? item.target_id}<i>{item.relation_type}</i></span>)}
              {!snapshot.edges.some((item) => item.source_id === node.id) && <p className="empty-detail">No direct dependencies.</p>}
            </div></section>}
          </>}
          {edge && <section className="detail-section"><p className="section-label">RELATIONSHIP</p><div className="edge-summary"><span>{snapshot.nodes.find((item) => item.id === edge.source_id)?.name ?? edge.source_id}</span><b>→</b><span>{snapshot.nodes.find((item) => item.id === edge.target_id)?.name ?? edge.target_id}</span></div><p className="edge-kind">{edge.relation_type.replace('_', ' ')}</p></section>}
          {(violation || edge) && <section className="detail-section evidence-section"><p className="section-label">EVIDENCE <span>{(violation?.evidences ?? edge?.evidences ?? []).length}</span></p><EvidenceList violation={violation} edge={edge} /></section>}
        </div>
      )}
      <div className="inspector-footer"><span className="footer-shield">◇</span><span>Evidence-backed · Local-first</span></div>
    </aside>
  )
}
