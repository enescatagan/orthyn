import { useMemo } from 'react'
import type { ArchitectureSnapshot, Violation } from '../types/architecture'

interface RulesPageProps {
  snapshot: ArchitectureSnapshot
}

const layerDescriptions: Record<string, string> = {
  frontend: 'UI components and user-facing views',
  api: 'HTTP route handlers and request validation',
  services: 'Business logic and orchestration',
  repositories: 'Data access and persistence queries',
  models: 'Database schema and domain models',
}

function isCycleRule(violation: Violation) {
  return /cycle|circular/i.test(violation.rule_id)
}

function layerPattern(layer: string, paths: string[]) {
  const normalizedPaths = paths
    .map((path) => path.replace(/\\/g, '/'))
    .filter(Boolean)
  const roots = [...new Set(normalizedPaths.map((path) => path.split('/')[0]))]
  return roots.length === 1 ? `${roots[0]}/**` : `${layer}/**`
}

function yamlValue(value: string) {
  return /^[a-zA-Z0-9_./*-]+$/.test(value) ? value : JSON.stringify(value)
}

export function RulesPage({ snapshot }: RulesPageProps) {
  const layers = useMemo(() => {
    const grouped = new Map<string, string[]>()
    for (const node of snapshot.nodes) {
      if (!node.layer) continue
      const paths = grouped.get(node.layer) ?? []
      if (node.file_path) paths.push(node.file_path)
      grouped.set(node.layer, paths)
    }
    return [...grouped.entries()]
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([name, paths]) => ({
        name,
        pattern: layerPattern(name, paths),
        description: layerDescriptions[name.toLowerCase()] ?? 'Architecture layer in the analyzed project',
      }))
  }, [snapshot.nodes])

  const dependencyRules = useMemo(
    () => snapshot.violations.filter((violation) => !isCycleRule(violation)),
    [snapshot.violations],
  )
  const cycleViolations = snapshot.violations.filter(isCycleRule)
  const cycleCount = Math.max(snapshot.summary.cycle_count, cycleViolations.length)

  const yamlPreview = [
    'layers:',
    ...layers.map((layer) => `  ${layer.name}: ${yamlValue(layer.pattern)}`),
    '',
    'rules:',
    ...dependencyRules.flatMap((rule) => [
      `  - id: ${rule.rule_id}`,
      `    from: ${yamlValue(snapshot.nodes.find((node) => node.id === rule.source_id)?.layer ?? 'unknown')}`,
      `    to: ${yamlValue(snapshot.nodes.find((node) => node.id === rule.target_id)?.layer ?? 'unknown')}`,
      '    action: deny',
      `    severity: ${rule.severity}`,
      '',
    ]),
    ...(cycleCount > 0
      ? [
          'cycles:',
          `  id: ${cycleViolations[0]?.rule_id ?? 'cycle-detection'}`,
          '  type: cycle_detection',
          '  enabled: true',
          `  severity: ${cycleViolations[0]?.severity ?? 'high'}`,
        ]
      : []),
  ].join('\n')

  return (
    <div className="rules-page" id="rules-page">
      <div className="rules-page__content">
        <header className="rules-page__header">
          <p className="rules-breadcrumb">
            <span>{snapshot.project_name}</span>
            <span aria-hidden="true">›</span>
            <span className="is-current">rules</span>
          </p>
          <div className="rules-header-main">
            <div className="rules-title-block">
              <div className="rules-title-row">
                <h1>Rules</h1>
                <span className="rules-sample-tag">SAMPLE POLICY</span>
              </div>
              <p>Review layer definitions and dependency constraints</p>
            </div>
            <div className="rules-metrics" aria-label="Policy summary">
              <div className="rules-metric"><span className="rules-metric-icon rules-metric-icon--layers" aria-hidden="true">◇</span><strong>{layers.length} layers</strong></div>
              <div className="rules-metric"><span className="rules-metric-icon rules-metric-icon--deny" aria-hidden="true">⊘</span><strong>{dependencyRules.length} dependency rules</strong></div>
              <div className="rules-metric"><span className="rules-metric-icon rules-metric-icon--cycle" aria-hidden="true">↻</span><strong>{cycleCount} cycle check{cycleCount === 1 ? '' : 's'}</strong></div>
            </div>
          </div>
        </header>

        <div className="rules-notice" role="note">
          <span aria-hidden="true">i</span>
          <p>Illustrative rules based on the current snapshot. Connect a project configuration to view its live policy.</p>
        </div>

        <div className="rules-layout">
          <div className="rules-main-column">
            <section className="rules-section" aria-labelledby="architecture-layers-title">
              <header className="rules-section__heading">
                <div><span className="rules-section-icon" aria-hidden="true">◇</span><h2 id="architecture-layers-title">Architecture layers</h2></div>
                <span>{layers.length} defined layers</span>
              </header>
              <div className="rules-layer-list">
                {layers.map((layer, index) => (
                  <article className="rules-layer-row" key={layer.name}>
                    <div className="rules-layer-name">
                      <span className={`rules-layer-dot rules-layer-dot--${index % 5}`} />
                      <strong>{layer.name}</strong>
                    </div>
                    <code>{layer.pattern}</code>
                    <p>{layer.description}</p>
                  </article>
                ))}
                {layers.length === 0 && <p className="rules-empty">No architecture layers were found in this snapshot.</p>}
              </div>
            </section>

            <section className="rules-section" aria-labelledby="dependency-constraints-title">
              <header className="rules-section__heading">
                <div><span className="rules-section-icon" aria-hidden="true">⚖</span><h2 id="dependency-constraints-title">Dependency constraints</h2></div>
                <span>{dependencyRules.length} layer rules · {cycleCount} cycle rule{cycleCount === 1 ? '' : 's'}</span>
              </header>
              <div className="rules-constraint-list">
                {dependencyRules.map((rule) => {
                  const source = snapshot.nodes.find((node) => node.id === rule.source_id)
                  const target = snapshot.nodes.find((node) => node.id === rule.target_id)
                  return (
                    <article className="rules-constraint-row" key={rule.rule_id}>
                      <div className="rules-constraint-row__top">
                        <div className="rules-constraint-identity">
                          <code>{rule.rule_id}</code>
                          <span>{source?.layer ?? 'unknown'} → {target?.layer ?? 'unknown'}</span>
                        </div>
                        <div className="rules-constraint-badges">
                          <span className="rules-action-badge">DENY</span>
                          <span className={`rules-severity-badge rules-severity-badge--${rule.severity}`}>{rule.severity}</span>
                          <span className="rules-enabled-badge"><i />Enabled</span>
                        </div>
                      </div>
                      <p>{rule.message}</p>
                    </article>
                  )
                })}
                {cycleCount > 0 && (
                  <div className="rules-cycle-label">Cycle rule</div>
                )}
                {cycleViolations.map((rule) => (
                  <article className="rules-constraint-row" key={rule.rule_id}>
                    <div className="rules-constraint-row__top">
                      <div className="rules-constraint-identity">
                        <code>{rule.rule_id}</code>
                        <span>cycle detection enabled</span>
                      </div>
                      <div className="rules-constraint-badges">
                        <span className={`rules-severity-badge rules-severity-badge--${rule.severity}`}>{rule.severity}</span>
                        <span className="rules-enabled-badge"><i />Enabled</span>
                      </div>
                    </div>
                    <p>{rule.message}</p>
                  </article>
                ))}
                {dependencyRules.length === 0 && cycleViolations.length === 0 && (
                  <p className="rules-empty">No dependency rules were inferred from this snapshot.</p>
                )}
              </div>
            </section>
          </div>

          <aside className="rules-config" aria-label="Illustrative architecture configuration">
            <header className="rules-config__heading">
              <div><span className="rules-section-icon" aria-hidden="true">▤</span><h2>Sample architecture.yaml</h2></div>
              <span>Illustrative sample</span>
            </header>
            <pre><code>{yamlPreview}</code></pre>
          </aside>
        </div>
      </div>
    </div>
  )
}
