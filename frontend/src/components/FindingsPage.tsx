import { useMemo, useState } from 'react'
import type { ArchitectureSnapshot, Severity, Violation } from '../types/architecture'

interface FindingsPageProps {
  snapshot: ArchitectureSnapshot
  selectedViolationId: string | null
  onSelectViolation: (violation: Violation) => void
}

const severityOrder: Record<Severity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
}

function formatLayer(layer?: string | null) {
  if (!layer) return 'Unassigned'
  if (layer.toLowerCase() === 'api') return 'API'
  return layer.charAt(0).toUpperCase() + layer.slice(1)
}

export function FindingsPage({ snapshot, selectedViolationId, onSelectViolation }: FindingsPageProps) {
  const [query, setQuery] = useState('')
  const [severityFilter, setSeverityFilter] = useState<Severity | 'all'>('all')
  const [layerFilter, setLayerFilter] = useState('all')

  const layers = useMemo(
    () => [...new Set(snapshot.nodes.map((node) => node.layer).filter((layer): layer is string => Boolean(layer)))].sort(),
    [snapshot.nodes],
  )

  const violations = useMemo(
    () => [...snapshot.violations].sort((left, right) => severityOrder[left.severity] - severityOrder[right.severity]),
    [snapshot.violations],
  )

  const filteredViolations = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()

    return violations.filter((violation) => {
      const source = snapshot.nodes.find((node) => node.id === violation.source_id)
      const target = snapshot.nodes.find((node) => node.id === violation.target_id)
      const evidenceText = violation.evidences
        .flatMap((evidence) => [evidence.observed_value, evidence.file_path ?? ''])
        .join(' ')
        .toLowerCase()
      const searchableText = [
        violation.rule_id,
        violation.message,
        violation.source_id,
        violation.target_id,
        source?.name,
        target?.name,
        evidenceText,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      const matchesQuery = !normalizedQuery || searchableText.includes(normalizedQuery)
      const matchesSeverity = severityFilter === 'all' || violation.severity === severityFilter
      const matchesLayer =
        layerFilter === 'all' || source?.layer === layerFilter || target?.layer === layerFilter

      return matchesQuery && matchesSeverity && matchesLayer
    })
  }, [layerFilter, query, severityFilter, snapshot.nodes, violations])

  const selectedViolation =
    filteredViolations.find((violation) => violation.rule_id === selectedViolationId) ??
    filteredViolations[0] ??
    null
  const criticalCount = violations.filter((violation) => violation.severity === 'critical').length
  const highCount = violations.filter((violation) => violation.severity === 'high').length
  const visibleCount = filteredViolations.length

  function clearFilters() {
    setQuery('')
    setSeverityFilter('all')
    setLayerFilter('all')
  }

  const source = selectedViolation
    ? snapshot.nodes.find((node) => node.id === selectedViolation.source_id)
    : undefined
  const target = selectedViolation
    ? snapshot.nodes.find((node) => node.id === selectedViolation.target_id)
    : undefined
  const codeEvidence = selectedViolation?.evidences.find((evidence) => evidence.source_type === 'code')
  const locationEvidence = selectedViolation?.evidences.find((evidence) => evidence.file_path)
  const sourceLayer = formatLayer(source?.layer)
  const targetLayer = formatLayer(target?.layer)
  const location = locationEvidence?.file_path
    ? `${locationEvidence.file_path}${locationEvidence.line_number ? `:${locationEvidence.line_number}` : ''}`
    : 'No source location available'

  return (
    <div className="findings-page" id="findings-page">
      <div className="findings-page__content">
        <section className="findings-overview" aria-label="Findings overview">
          <div className="findings-overview__copy">
            <p className="findings-breadcrumb">
              <span>{snapshot.project_name}</span>
              <span aria-hidden="true">›</span>
              <span className="is-current">findings</span>
            </p>
            <div className="findings-overview__title">
              <span className="findings-overview__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none">
                  <path d="M5 5.5h14v13H5zM8 9h8M8 12h5M8 15h3" />
                  <path d="m15.5 14.5 1.5 1.5 3-3" />
                </svg>
              </span>
              <div>
                <div className="findings-title-row">
                  <h1>Findings</h1>
                  <span className="findings-demo-tag">DEMO DATA</span>
                </div>
                <p className="findings-description">Architecture rule violations and supporting evidence</p>
              </div>
            </div>
          </div>

          <div className="findings-summary" aria-label="Finding summary">
          <div className="findings-summary-card">
            <span className="summary-dot summary-dot-total" />
            <strong>{violations.length} total findings</strong>
          </div>
          <div className="findings-summary-card is-critical">
            <span className="summary-dot summary-dot-critical" />
            <strong>{criticalCount} critical</strong>
          </div>
          <div className="findings-summary-card is-high">
            <span className="summary-dot summary-dot-high" />
            <strong>{highCount} high</strong>
          </div>
          <div className="findings-summary-card">
            <span className="summary-cycle-icon" aria-hidden="true">↻</span>
            <strong>{snapshot.summary.cycle_count} dependency cycles</strong>
          </div>
          </div>
        </section>

        <section className="findings-toolbar" aria-label="Filter findings">
          <label className="findings-search">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <circle cx="10.8" cy="10.8" r="6.3" />
              <path d="m15.5 15.5 4.2 4.2" />
            </svg>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search findings, rules, or paths..."
              aria-label="Search findings, rules, or paths"
            />
          </label>
          <label className="findings-select-label">
            <span className="visually-hidden">Severity</span>
            <select
              value={severityFilter}
              onChange={(event) => setSeverityFilter(event.target.value as Severity | 'all')}
            >
              <option value="all">All severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </label>
          <label className="findings-select-label">
            <span className="visually-hidden">Layer</span>
            <select value={layerFilter} onChange={(event) => setLayerFilter(event.target.value)}>
              <option value="all">All layers</option>
              {layers.map((layer) => <option key={layer} value={layer}>{formatLayer(layer)}</option>)}
            </select>
          </label>
          <button className="findings-clear-button" type="button" onClick={clearFilters}>
            Clear filters
          </button>
          <span className="findings-result-count" aria-live="polite">
            {visibleCount} {visibleCount === 1 ? 'finding' : 'findings'}
          </span>
        </section>

        <section className="findings-layout" aria-label="Findings and selected finding details">
          <div className="findings-list" aria-label="Architecture findings">
            {filteredViolations.length > 0 ? filteredViolations.map((violation) => {
              const from = snapshot.nodes.find((node) => node.id === violation.source_id)
              const to = snapshot.nodes.find((node) => node.id === violation.target_id)
              const locationItem = violation.evidences.find((evidence) => evidence.file_path)
              const isSelected = violation.rule_id === selectedViolation?.rule_id

              return (
                <button
                  className={`finding-card${isSelected ? ' is-selected' : ''}`}
                  key={violation.rule_id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectViolation(violation)}
                >
                  <span className="finding-card__topline">
                    <span className={`finding-severity finding-severity--${violation.severity}`}>
                      {violation.severity}
                    </span>
                    <span className="finding-rule-id">{violation.rule_id}</span>
                    <span className="finding-evidence-count">
                      {violation.evidences.length} {violation.evidences.length === 1 ? 'evidence item' : 'evidence items'}
                    </span>
                  </span>
                  <span className="finding-card__message">{violation.message}</span>
                  <span className="finding-card__footer">
                    <span className="finding-edge-label">
                      {from?.name ?? violation.source_id ?? 'Unknown source'}
                      <b aria-hidden="true">→</b>
                      {to?.name ?? violation.target_id ?? 'Unknown target'}
                    </span>
                    <span className="finding-location">
                      {locationItem?.file_path ?? 'No source file'}
                      {locationItem?.line_number ? `:${locationItem.line_number}` : ''}
                    </span>
                  </span>
                </button>
              )
            }) : (
              <div className="findings-empty-state">
                <strong>No matching findings</strong>
                <p>Adjust the search or filters to see other findings.</p>
                <button className="findings-clear-button" type="button" onClick={clearFilters}>Clear filters</button>
              </div>
            )}
          </div>

          <aside className="finding-inspector" aria-label="Selected finding details">
            {selectedViolation ? (
              <>
                <div className="finding-inspector__heading">
                  <div>
                    <span className="findings-section-label">SELECTED FINDING</span>
                    <h2>{selectedViolation.rule_id}</h2>
                  </div>
                  <span className={`finding-severity finding-severity--${selectedViolation.severity}`}>
                    {selectedViolation.severity}
                  </span>
                </div>
                <div className="finding-layer-flow">
                  <span>{sourceLayer}</span>
                  <b aria-hidden="true">→</b>
                  <span>{targetLayer}</span>
                </div>
                <p className="finding-inspector__message">{selectedViolation.message}</p>
                <dl className="finding-metadata">
                  <div>
                    <dt>Evidence count</dt>
                    <dd>{selectedViolation.evidences.length} {selectedViolation.evidences.length === 1 ? 'item' : 'items'}</dd>
                  </div>
                  <div>
                    <dt>File and line</dt>
                    <dd>{location}</dd>
                  </div>
                </dl>
                <div className="finding-evidence">
                  <span className="findings-section-label">EVIDENCE SNIPPET</span>
                  <pre><code>{codeEvidence?.observed_value ?? selectedViolation.evidences[0]?.observed_value ?? 'No evidence snippet available.'}</code></pre>
                </div>
              </>
            ) : (
              <div className="finding-inspector__empty">
                <strong>No finding selected</strong>
                <p>Select a finding to inspect its evidence.</p>
              </div>
            )}
          </aside>
        </section>
      </div>
    </div>
  )
}
