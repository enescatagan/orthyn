import type { ArchitectureSnapshot, Violation } from '../types/architecture'

interface ViolationsDrawerProps {
  snapshot: ArchitectureSnapshot
  selectedViolationId: string | null
  onSelect: (violation: Violation) => void
}

export function ViolationsDrawer({ snapshot, selectedViolationId, onSelect }: ViolationsDrawerProps) {
  const severityRank = { critical: 0, high: 1, medium: 2, low: 3 }
  const violations = [...snapshot.violations].sort((a, b) => severityRank[a.severity] - severityRank[b.severity])
  return (
    <section className="violations-drawer panel-shell" aria-labelledby="violations-title">
      <div className="drawer-heading">
        <div className="drawer-title-wrap"><span className="drawer-alert" aria-hidden="true">!</span><div><p className="eyebrow">ARCHITECTURE RULES</p><h2 id="violations-title">Violations <span>{violations.length}</span></h2></div></div>
        <span className="drawer-sort">SORTED BY SEVERITY <span aria-hidden="true">↓</span></span>
      </div>
      {violations.length ? <div className="violation-list">
        {violations.map((violation) => {
          const source = snapshot.nodes.find((node) => node.id === violation.source_id)
          const target = snapshot.nodes.find((node) => node.id === violation.target_id)
          const active = violation.rule_id === selectedViolationId
          return <button className={`violation-row${active ? ' is-active' : ''}`} key={violation.rule_id} onClick={() => onSelect(violation)} type="button" aria-pressed={active}>
            <span className={`severity-mark severity-${violation.severity}`} aria-hidden="true">!</span>
            <span className="violation-main"><span className="violation-rule">{violation.rule_id}</span><span className="violation-message">{violation.message}</span><span className="violation-path">{source?.name ?? violation.source_id} <b>→</b> {target?.name ?? violation.target_id}</span></span>
            <span className="violation-meta"><span className={`severity-text severity-text-${violation.severity}`}>{violation.severity}</span><span>{violation.evidences.length} proof{violation.evidences.length === 1 ? '' : 's'}</span></span>
            <span className="row-arrow" aria-hidden="true">↗</span>
          </button>
        })}
      </div> : <p className="all-clear">No architecture violations found.</p>}
      <div className="drawer-footer"><span><i /> Deterministic analysis</span><span>Showing {violations.length} findings</span></div>
    </section>
  )
}
