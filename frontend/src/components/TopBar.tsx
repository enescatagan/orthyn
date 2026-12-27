import { useState, type FormEvent } from 'react'
import type { ArchitectureSnapshot } from '../types/architecture'

interface TopBarProps {
  snapshot: ArchitectureSnapshot
  scanning: boolean
  activePage: 'graph' | 'findings' | 'rules'
  snapshotSource: 'demo' | 'live'
  onNavigate: (page: 'graph' | 'findings' | 'rules') => void
  leftSidebarOpen: boolean
  rightSidebarOpen: boolean
  theme: 'dark' | 'light'
  onToggleLeftSidebar: () => void
  onToggleRightSidebar: () => void
  onToggleTheme: () => void
  onScan: (projectPath: string) => Promise<void>
}

export function TopBar({
  snapshot,
  snapshotSource,
  scanning,
  activePage,
  leftSidebarOpen,
  rightSidebarOpen,
  theme,
  onNavigate,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  onToggleTheme,
  onScan,
}: TopBarProps) {
  const [projectPath, setProjectPath] = useState('benchmarks/sample_ecommerce')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onScan(projectPath)
  }

  return (
    <header className="stitch-topbar">
      <div className="stitch-topbar__identity">
        <button
          className="stitch-topbar__panel-button"
          type="button"
          aria-label={leftSidebarOpen ? 'Close graph outline' : 'Open graph outline'}
          title={leftSidebarOpen ? 'Close graph outline' : 'Open graph outline'}
          aria-expanded={leftSidebarOpen}
          onClick={onToggleLeftSidebar}
        >
          <span aria-hidden="true">Graph outline</span>
        </button>

        <a className="stitch-topbar__brand" href="#architecture-map">
          <span className="stitch-topbar__brand-mark" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M4 5.5h6.5V12H4zM13.5 5.5H20V12h-6.5zM8.75 14H15.25v5H8.75z" />
              <path d="M7.25 12v1a1 1 0 0 0 1 1m8.5-2v1a1 1 0 0 1-1 1" />
            </svg>
          </span>
          <strong>Orthyn</strong>
        </a>

        <label className="stitch-topbar__path" htmlFor="project-path">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
            <path d="M3.5 6.5h6l2 2h9v9.75a1.25 1.25 0 0 1-1.25 1.25h-14a1.75 1.75 0 0 1-1.75-1.75z" />
            <path d="M3.5 8.5h17" />
          </svg>
          <input
            id="project-path"
            name="projectPath"
            type="text"
            autoComplete="off"
            spellCheck={false}
            value={projectPath}
            onChange={(event) => setProjectPath(event.target.value)}
            aria-label="Project folder path"
          />
        </label>

        <nav className="stitch-topbar__nav" aria-label="Main navigation">
          <a
            className={activePage === 'graph' ? 'is-active' : undefined}
            href="#architecture-map"
            aria-current={activePage === 'graph' ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              onNavigate('graph')
            }}
          >
            Graph
          </a>
          <a
            className={activePage === 'findings' ? 'is-active' : undefined}
            href="#findings-page"
            aria-current={activePage === 'findings' ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              onNavigate('findings')
            }}
          >
            Findings
          </a>
          <a
            className={activePage === 'rules' ? 'is-active' : undefined}
            href="#rules-page"
            aria-current={activePage === 'rules' ? 'page' : undefined}
            onClick={(event) => {
              event.preventDefault()
              onNavigate('rules')
            }}
          >
            Rules
          </a>
        </nav>
      </div>

      <dl className="stitch-topbar__kpis" aria-label="Architecture summary">
        <div className="stitch-topbar__kpi">
          <dt>Nodes</dt>
          <dd>{snapshot.summary.node_count}</dd>
        </div>

        <div className="stitch-topbar__kpi">
          <dt>Edges</dt>
          <dd>{snapshot.summary.edge_count}</dd>
        </div>

        <div
          className={`stitch-topbar__kpi${
            snapshot.summary.violation_count > 0
              ? ' stitch-topbar__kpi--alert'
              : ''
          }`}
        >
          <dt>Violations</dt>
          <dd>{snapshot.summary.violation_count}</dd>
        </div>

        <div className="stitch-topbar__kpi">
          <dt>Cycles</dt>
          <dd>{snapshot.summary.cycle_count}</dd>
        </div>
      </dl>

      <div className="stitch-topbar__actions">
        <span className="stitch-topbar__demo">
          {snapshotSource === 'live' ? 'LIVE SNAPSHOT' : 'DEMO SNAPSHOT'}
        </span>
        <form className="stitch-topbar__scan" onSubmit={handleSubmit}>
          <button type="submit" disabled={scanning || !projectPath.trim()}>
            {scanning ? (
              <span className="scan-spinner" aria-hidden="true" />
            ) : (
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
                <path d="M7 17 17 7M8 7h9v9" />
              </svg>
            )}
            {scanning ? 'Scanning...' : 'Scan project'}
          </button>
        </form>
        <div className="stitch-topbar__icon-actions">
          <button
            className="stitch-topbar__theme-button"
            type="button"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            onClick={onToggleTheme}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              {theme === 'dark' ? (
                <>
                  <circle cx="12" cy="12" r="3.5" />
                  <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                </>
              ) : (
                <path d="M20.2 15.1A8.5 8.5 0 0 1 8.9 3.8 8.5 8.5 0 1 0 20.2 15.1Z" />
              )}
            </svg>
          </button>
          <button
            className="stitch-topbar__utility-button"
            type="button"
            aria-label="Help"
            title="Help"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="9" />
              <path d="M9.6 9a2.5 2.5 0 1 1 4.4 1.6c-.9 1-2 1.3-2 2.9M12 17h.01" />
            </svg>
          </button>
        </div>
        <button
          className="stitch-topbar__panel-button"
          type="button"
          aria-label={rightSidebarOpen ? 'Close inspector' : 'Open inspector'}
          title={rightSidebarOpen ? 'Close inspector' : 'Open inspector'}
          aria-expanded={rightSidebarOpen}
          onClick={onToggleRightSidebar}
        >
          <span aria-hidden="true">Inspector</span>
        </button>
      </div>
    </header>
  )
}
