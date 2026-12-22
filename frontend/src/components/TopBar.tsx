import { useState, type FormEvent } from 'react'
import type { ArchitectureSnapshot } from '../types/architecture'

interface TopBarProps {
  snapshot: ArchitectureSnapshot
  showExternal: boolean
  scanning: boolean
  onShowExternalChange: (value: boolean) => void
  onScan: (projectPath: string) => Promise<void>
}

export function TopBar({ snapshot, showExternal, scanning, onShowExternalChange, onScan }: TopBarProps) {
  const [projectPath, setProjectPath] = useState('benchmarks/sample_ecommerce')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onScan(projectPath)
  }

  return (
    <header className="topbar">
      <div className="topbar-main">
        <div className="brand-lockup">
          <div className="brand-mark" aria-hidden="true"><span /><span /><span /></div>
          <div>
            <p className="eyebrow">ARCHITECTURE INTELLIGENCE</p>
            <h1>Orthyn <span>Map</span></h1>
          </div>
        </div>
        <div className="scan-area">
          <form className="scan-form" onSubmit={handleSubmit}>
            <label htmlFor="project-path">Project path</label>
            <div className="scan-input-wrap">
              <span className="path-icon" aria-hidden="true">⌘</span>
              <input
                id="project-path"
                name="projectPath"
                type="text"
                autoComplete="off"
                spellCheck={false}
                value={projectPath}
                onChange={(event) => setProjectPath(event.target.value)}
                aria-describedby="scan-mode"
              />
              <button className="scan-button" type="submit" disabled={scanning || !projectPath.trim()}>
                <span aria-hidden="true">{scanning ? '◌' : '↗'}</span> {scanning ? 'Scanning…' : 'Scan project'}
              </button>
            </div>
            <span id="scan-mode" className="scan-hint">Local mock snapshot · API adapter ready for step 9</span>
          </form>
        </div>
        <div className="session-status"><span className="status-dot" /> LOCAL SESSION</div>
      </div>
      <div className="topbar-stats">
        <div className="project-label"><span className="project-glyph">◈</span><span>{snapshot.project_name}</span><span className="mock-tag">DEMO DATA</span></div>
        <div className="stat-list" aria-label="Architecture summary">
          <div className="stat"><span className="stat-icon nodes-icon">◫</span><span><strong>{snapshot.summary.node_count}</strong><small>Nodes</small></span></div>
          <div className="stat"><span className="stat-icon edges-icon">⌁</span><span><strong>{snapshot.summary.edge_count}</strong><small>Edges</small></span></div>
          <div className="stat stat-alert"><span className="stat-icon">!</span><span><strong>{snapshot.summary.violation_count}</strong><small>Violations</small></span></div>
          <div className="stat"><span className="stat-icon cycle-icon">↻</span><span><strong>{snapshot.summary.cycle_count}</strong><small>Cycles</small></span></div>
        </div>
        <label className="external-toggle">
          <input type="checkbox" checked={showExternal} onChange={(event) => onShowExternalChange(event.target.checked)} />
          <span className="toggle-track" aria-hidden="true"><span /></span>
          <span>External nodes</span>
        </label>
      </div>
    </header>
  )
}
