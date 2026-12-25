import type { ArchitectureSnapshot, Violation } from '../types/architecture'

interface ViolationsDrawerProps {
  snapshot: ArchitectureSnapshot
  selectedViolationId: string | null
  isOpen: boolean
  onSelect: (violation: Violation) => void
  onToggle: () => void
}

export function ViolationsDrawer({
  snapshot,
  selectedViolationId,
  isOpen,
  onSelect,
  onToggle,
}: ViolationsDrawerProps) {
  const severityRank = { critical: 0, high: 1, medium: 2, low: 3 }
  const violations = [...snapshot.violations].sort(
    (left, right) => severityRank[left.severity] - severityRank[right.severity],
  )
  const criticalCount = violations.filter((item) => item.severity === 'critical').length
  const cycleCount = snapshot.summary.cycle_count

  return (
    <section
      className={`violations-drawer panel-shell${isOpen ? '' : ' is-collapsed'}`}
      aria-labelledby="violations-title"
    >
      <div className="drawer-heading">
        <div className="drawer-title-wrap">
          <span className="drawer-alert" aria-hidden="true">!</span>
          <div>
            <p className="eyebrow">ARCHITECTURE RULES</p>
            <h2 id="violations-title">
              Rule findings <span>{violations.length}</span>
            </h2>
          </div>
        </div>

        <div className="drawer-heading-actions">
          {criticalCount > 0 && (
            <span className="drawer-critical">
              {criticalCount} Critical
            </span>
          )}

          {cycleCount > 0 && (
            <span className="drawer-cycle">
              ↻ {cycleCount} cycle{cycleCount === 1 ? '' : 's'} detected
            </span>
          )}

          <button
            className="drawer-toggle"
            type="button"
            aria-label={isOpen ? 'Collapse rule findings' : 'Expand rule findings'}
            title={isOpen ? 'Collapse rule findings' : 'Expand rule findings'}
            aria-expanded={isOpen}
            onClick={onToggle}
          >
            <span aria-hidden="true">{isOpen ? '⌄' : '⌃'}</span>
          </button>
        </div>
      </div>

      <div className={`drawer-body${isOpen ? '' : ' is-collapsed'}`} aria-hidden={!isOpen}>
          {violations.length > 0 ? (
            <div className="violation-list">
              {violations.map((violation) => {
                const source = snapshot.nodes.find((node) => node.id === violation.source_id)
                const target = snapshot.nodes.find((node) => node.id === violation.target_id)
                const active = violation.rule_id === selectedViolationId

                return (
                  <button
                    className={`violation-row${active ? ' is-active' : ''}`}
                    key={violation.rule_id}
                    type="button"
                    aria-pressed={active}
                    disabled={!isOpen}
                    onClick={() => onSelect(violation)}
                  >
                    <span
                      className={`severity-mark severity-${violation.severity}`}
                      aria-hidden="true"
                    >
                      !
                    </span>

                    <span className="violation-main">
                      <span className="violation-rule">{violation.rule_id}</span>
                      <span className="violation-message">{violation.message}</span>
                      <span className="violation-path">
                        {source?.name ?? violation.source_id}
                        <b> → </b>
                        {target?.name ?? violation.target_id}
                      </span>
                    </span>

                    <span className="violation-meta">
                      <span className={`severity-text severity-text-${violation.severity}`}>
                        {violation.severity}
                      </span>
                      <span>
                        {violation.evidences.length}{' '}
                        {violation.evidences.length === 1 ? 'proof' : 'proofs'}
                      </span>
                    </span>

                    <span className="row-arrow" aria-hidden="true">↗</span>
                  </button>
                )
              })}
            </div>
          ) : (
            <p className="all-clear">No architecture violations found.</p>
          )}

          <div className="drawer-footer">
            <span><i /> Deterministic analysis</span>
            <span>Showing {violations.length} findings</span>
          </div>
      </div>
    </section>
  )
}
