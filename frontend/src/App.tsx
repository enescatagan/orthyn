import { useEffect, useMemo, useState } from 'react'
import { ReactFlowProvider } from '@xyflow/react'
import { getImpact, getSnapshot, scanProject } from './services/api'
import { ArchitectureCanvas } from './components/ArchitectureCanvas'
import { InspectorPanel } from './components/InspectorPanel'
import { TopBar } from './components/TopBar'
import { ViolationsDrawer } from './components/ViolationsDrawer'
import { GraphOutline } from './components/GraphOutline'
import { FindingsPage } from './components/FindingsPage'
import { RulesPage } from './components/RulesPage'
import type { ArchitectureEdge, ArchitectureNode, ArchitectureSnapshot, Violation } from './types/architecture'
import './styles.css'

export default function App() {
  const [snapshot, setSnapshot] = useState<ArchitectureSnapshot | null>(null)
  const [showExternal, setShowExternal] = useState(false)
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null)
  const [selectedEdge, setSelectedEdge] = useState<ArchitectureEdge | null>(null)
  const [selectedViolationId, setSelectedViolationId] = useState<string | null>(null)
  const [impactIds, setImpactIds] = useState<string[] | null>(null)
  const [impactLoading, setImpactLoading] = useState(false)
  const [scanning, setScanning] = useState(false)
  const [notice, setNotice] = useState('Snapshot loaded from local demo data.')
  const [leftSidebarOpen, setLeftSidebarOpen] = useState(true)
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true)
  const [findingsOpen, setFindingsOpen] = useState(true)
  const [theme, setTheme] = useState<'dark' | 'light'>('light')
  const [activePage, setActivePage] = useState<'graph' | 'findings' | 'rules'>('graph')
  const [activeScanId, setActiveScanId] = useState<string | null>(null)
  const [snapshotSource, setSnapshotSource] = useState<'demo' | 'live'>('demo')

  useEffect(() => {
    void getSnapshot().then(setSnapshot)
  }, [])

  const selectedNode: ArchitectureNode | null = snapshot?.nodes.find((node) => node.id === selectedNodeId) ?? null
  const selectedViolation: Violation | null = snapshot?.violations.find((violation) => violation.rule_id === selectedViolationId) ?? null
  const dimImpact = impactIds !== null

   async function handleScan(path: string) {
    setScanning(true)

    try {
      const result = await scanProject(path)

      setSnapshot(result.snapshot)
      setActiveScanId(result.scanId)
      setSnapshotSource(result.source)
      setSelectedNodeId(null)
      setSelectedEdge(null)
      setSelectedViolationId(null)
      setImpactIds(null)
      setNotice(
        result.source === 'live'
          ? `Live scan completed for ${result.snapshot.project_name}.`
          : `Demo snapshot loaded for ${result.snapshot.project_name}.`,
      )
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'The scan could not be completed.'

      setNotice(`Scan failed: ${message}`)
    } finally {
      setScanning(false)
    }
  }

  async function handleShowImpact(nodeId: string) {
    setImpactLoading(true)

    try {
      const response = await getImpact(activeScanId, nodeId)
      setImpactIds([nodeId, ...response.impacted_nodes])
      setNotice(
        `Impact analysis: ${response.impact_count} upstream components may be affected.`,
      )
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Impact analysis could not be completed.'

      setNotice(`Impact analysis failed: ${message}`)
    } finally {
      setImpactLoading(false)
    }
  }

  function handleNodeSelect(nodeId: string) {
    setSelectedNodeId(nodeId)
    setSelectedEdge(null)
    setSelectedViolationId(null)
    setImpactIds(null)
  }

  function handleEdgeSelect(edge: ArchitectureEdge) {
    setSelectedNodeId(null)
    setSelectedEdge(edge)
    const violation = snapshot?.violations.find((item) => item.source_id === edge.source_id && item.target_id === edge.target_id)
    setSelectedViolationId(violation?.rule_id ?? null)
    setImpactIds(null)
  }

  function handleViolationSelect(violation: Violation) {
    setSelectedNodeId(null)
    setSelectedViolationId(violation.rule_id)
    setSelectedEdge(snapshot?.edges.find((edge) => edge.source_id === violation.source_id && edge.target_id === violation.target_id) ?? null)
    setImpactIds(null)
  }

  const focusedEdge = selectedViolation
    ? { sourceId: selectedViolation.source_id ?? '', targetId: selectedViolation.target_id ?? '' }
    : selectedEdge
      ? { sourceId: selectedEdge.source_id, targetId: selectedEdge.target_id }
      : null
  const impactedSet = useMemo(() => new Set(impactIds ?? []), [impactIds])
  const cycleCount = snapshot?.summary.cycle_count ?? 0

  if (!snapshot) return <main className="boot-screen"><div className="boot-mark">O</div><p>Preparing architecture map…</p></main>

  return (
    <ReactFlowProvider>
      <div className="app-shell" data-theme={theme}>
        <a className="skip-link" href={activePage === 'findings' ? '#findings-page' : activePage === 'rules' ? '#rules-page' : '#architecture-map'}>
          Skip to current page content
        </a>
        <TopBar snapshot={snapshot} snapshotSource={snapshotSource} scanning={scanning} activePage={activePage} onNavigate={setActivePage} leftSidebarOpen={leftSidebarOpen} rightSidebarOpen={rightSidebarOpen} onToggleLeftSidebar={() => setLeftSidebarOpen((open) => !open)} onToggleRightSidebar={() => setRightSidebarOpen((open) => !open)} onScan={handleScan} theme={theme} onToggleTheme={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}/>
        <main className={`workspace${activePage === 'findings' ? ' findings-view' : activePage === 'rules' ? ' rules-view' : ''}`}>
          {activePage === 'findings' ? (
            <FindingsPage
              snapshot={snapshot}
              selectedViolationId={selectedViolationId}
              onSelectViolation={handleViolationSelect}
            />
          ) : activePage === 'rules' ? (
            <RulesPage snapshot={snapshot} />
          ) : (
            <>
          {leftSidebarOpen && (
            <GraphOutline
              nodes={snapshot.nodes}
              selectedNodeId={selectedNodeId}
              showExternal={showExternal}
              onSelectNode={handleNodeSelect}
              onShowExternalChange={setShowExternal}
            />
          )}
          <div className="workspace-main">
            <section className="map-panel panel-shell" aria-labelledby="map-title">
              <div className="map-heading">
                <div className="map-title-group"><div className="map-title-icon" aria-hidden="true">⌘</div><div><p className="eyebrow">DEPENDENCY GRAPH <span className="live-indicator"><i /> LOCAL SNAPSHOT</span></p><h2 id="map-title">Architecture map</h2></div></div>
                <div className="map-heading-right"><span className="layout-label"><i aria-hidden="true">⊞</i> Layered layout</span><span className="map-version">v0.1 <b>·</b> local</span></div>
              </div>
              <div id="architecture-map" className="map-canvas">
                <ArchitectureCanvas
                  snapshot={snapshot}
                  showExternal={showExternal}
                  selectedNodeId={selectedNodeId}
                  focusedEdge={focusedEdge}
                  impactedIds={impactedSet}
                  dimImpact={dimImpact}
                  onNodeSelect={handleNodeSelect}
                  onEdgeSelect={handleEdgeSelect}
                  onClearSelection={() => { setSelectedNodeId(null); setSelectedEdge(null); setSelectedViolationId(null); setImpactIds(null) }}
                />
                <div className="map-key" aria-label="Layer color key">
                  <span><i className="key-dot key-frontend" />Frontend</span><span><i className="key-dot key-api" />API</span><span><i className="key-dot key-services" />Services</span><span><i className="key-dot key-repositories" />Repositories</span><span><i className="key-dot key-models" />Models</span>
                </div>
                {cycleCount > 0 && <div className="cycle-note"><span>↻</span><div><b>{cycleCount} circular dependency detected</b><small>Payment and order services depend on each other</small></div></div>}
                <div className="map-hint"><span>Click a node</span><i>·</i> inspect details <i>·</i> <kbd>Scroll</kbd> to zoom</div>
              </div>
            </section>
            <ViolationsDrawer snapshot={snapshot} selectedViolationId={selectedViolationId} isOpen={findingsOpen} onSelect={handleViolationSelect} onToggle={() => setFindingsOpen((open) => !open)}/>
          </div>

          {rightSidebarOpen && (
            <InspectorPanel
              snapshot={snapshot}
              node={selectedNode}
              edge={selectedEdge}
              violation={selectedViolation}
              impactIds={impactIds}
              impactLoading={impactLoading}
              onShowImpact={handleShowImpact}
              onClearImpact={() => {
                setImpactIds(null)
                setNotice('Impact highlighting cleared.')
              }}
            />
          )}
            </>
          )}
        </main>
        <footer className="app-footer"><span className="footer-brand"><b>ORTHYN</b> <i>ARCHITECTURE INTELLIGENCE</i></span><span className="footer-note" role="status" aria-live="polite">{notice}</span><span className="footer-right"><span className="footer-lock">⌑</span> Your code stays local</span></footer>
      </div>
    </ReactFlowProvider>
  )
}
