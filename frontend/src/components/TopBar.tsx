import { useState,type FormEvent } from "react";
import type {ArchitectureSnapshot } from '../types/architecture'

interface TopBarProps {
  snapshot: ArchitectureSnapshot
  scanning: boolean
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
  scanning,
  leftSidebarOpen,
  rightSidebarOpen,
  theme,
  onToggleLeftSidebar,
  onToggleRightSidebar,
  onScan,
  onToggleTheme,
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
          <span aria-hidden="true">☷</span>
        </button>

        <a className="stitch-topbar__brand" href="#architecture-map">
          <span className="stitch-topbar__brand-mark" aria-hidden="true">O</span>
          <strong>Orthyn</strong>
          <span className="stitch-topbar__separator">/</span>
          <span className="stitch-topbar__project">{snapshot.project_name}</span>
        </a>

        <nav className="stitch-topbar__nav" aria-label="Main navigation">
          <a className="is-active" href="#architecture-map">Graph</a>
          <a href="#violations-title">Findings</a>
          <a href="#violations-title">Rules</a>
        </nav>
      </div>

      <form className="stitch-topbar__scan" onSubmit={handleSubmit}>
        <label className="visually-hidden" htmlFor="project-path">
          Project path
        </label>
        <input
          id="project-path"
          name="projectPath"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={projectPath}
          onChange={(event) => setProjectPath(event.target.value)}
        />
        <button type="submit" disabled={scanning || !projectPath.trim()}>
          {scanning ? <span className="scan-spinner" aria-hidden="true" /> : <span aria-hidden="true">↗</span>}
          {scanning ? 'Scanning…' : 'Scan project'}
        </button>
      </form>

      <div className="stitch-topbar__actions">
        <span className="stitch-topbar__demo">DEMO SNAPSHOT</span>
        <button
          className="stitch-topbar__theme-button"
          type="button"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          onClick={onToggleTheme}
        >
          <span aria-hidden="true">{theme === 'dark' ? '☼' : '☾'}</span>
        </button>
        <button
          className="stitch-topbar__panel-button"
          type="button"
          aria-label={rightSidebarOpen ? 'Close inspector' : 'Open inspector'}
          title={rightSidebarOpen ? 'Close inspector' : 'Open inspector'}
          aria-expanded={rightSidebarOpen}
          onClick={onToggleRightSidebar}
        >
          <span aria-hidden="true">▤</span>
        </button>
      </div>
    </header>
  )
}
