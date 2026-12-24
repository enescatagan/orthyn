import { useMemo, useState } from 'react'
import type { ArchitectureNode } from '../types/architecture'

interface GraphOutlineProps {
  nodes: ArchitectureNode[]
  selectedNodeId: string | null
  showExternal: boolean
  onSelectNode: (nodeId: string) => void
  onShowExternalChange: (value: boolean) => void
}

const layerOrder = [
  'frontend',
  'api',
  'services',
  'repositories',
  'models',
  'external',
  'unassigned',
]

export function GraphOutline({
  nodes,
  selectedNodeId,
  showExternal,
  onSelectNode,
  onShowExternalChange,
}: GraphOutlineProps) {
  const [search, setSearch] = useState('')
  const [collapsedLayers, setCollapsedLayers] = useState<Record<string, boolean>>({})

  const groups = useMemo(() => {
    const query = search.trim().toLowerCase()
    const groupedNodes = new Map<string, ArchitectureNode[]>()

    for (const node of nodes) {
      if (!showExternal && node.node_type === 'external') continue

      const layer = (node.layer ?? 'unassigned').toLowerCase()
      const searchableText = `${node.name} ${node.id} ${node.file_path ?? ''}`.toLowerCase()

      if (query && !searchableText.includes(query)) continue

      const layerNodes = groupedNodes.get(layer) ?? []
      layerNodes.push(node)
      groupedNodes.set(layer, layerNodes)
    }

    return [...groupedNodes.entries()].sort(([left], [right]) => {
      const leftIndex = layerOrder.indexOf(left)
      const rightIndex = layerOrder.indexOf(right)
      const leftRank = leftIndex < 0 ? layerOrder.length : leftIndex
      const rightRank = rightIndex < 0 ? layerOrder.length : rightIndex

      return leftRank - rightRank || left.localeCompare(right)
    })
  }, [nodes, search, showExternal])

  function resetFilters() {
    setSearch('')
    setCollapsedLayers({})
    onShowExternalChange(false)
  }

  return (
    <aside className="graph-outline" aria-label="Graph outline">
      <div className="graph-outline__content">
        <header className="graph-outline__header">
          <h2>Graph Outline</h2>
          <p>Layer filtering</p>
        </header>

        <label className="graph-outline__search">
          <span aria-hidden="true">⌕</span>
          <span className="visually-hidden">Search nodes</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search nodes…"
          />
        </label>

        <div className="graph-outline__layers">
          {groups.map(([layer, layerNodes]) => {
            const collapsed = collapsedLayers[layer] ?? false
            const layerClass = layer.replace(/[^a-z0-9-]/g, '-')

            return (
              <section className="graph-outline__group" key={layer}>
                <button
                  className="graph-outline__layer-toggle"
                  type="button"
                  title={`${collapsed ? 'Expand' : 'Collapse'} ${layer} layer`}
                  aria-expanded={!collapsed}
                  onClick={() =>
                    setCollapsedLayers((current) => ({
                      ...current,
                      [layer]: !collapsed,
                    }))
                  }
                >
                  <span className={`graph-outline__dot graph-outline__dot--${layerClass}`} />
                  <span className="graph-outline__layer-name">{layer}</span>
                  <span className="graph-outline__count">{layerNodes.length}</span>
                  <span className="graph-outline__chevron" aria-hidden="true">
                    {collapsed ? '›' : '⌄'}
                  </span>
                </button>

                {!collapsed && (
                  <div className="graph-outline__nodes">
                    {layerNodes.map((node) => (
                      <button
                        className={`graph-outline__node${
                          node.id === selectedNodeId ? ' is-selected' : ''
                        }`}
                        key={node.id}
                        type="button"
                        title={node.file_path ?? node.id}
                        aria-current={node.id === selectedNodeId ? 'true' : undefined}
                        onClick={() => onSelectNode(node.id)}
                      >
                        {node.name}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            )
          })}

          {groups.length === 0 && (
            <p className="graph-outline__empty">No matching nodes.</p>
          )}
        </div>

        <footer className="graph-outline__footer">
          <label className="graph-outline__external">
            <input
              type="checkbox"
              checked={showExternal}
              onChange={(event) => onShowExternalChange(event.target.checked)}
            />
            <span>Show external dependencies</span>
          </label>

          <button
            className="graph-outline__reset"
            type="button"
            title="Reset graph filters"
            onClick={resetFilters}
          >
            <span aria-hidden="true">↺</span>
            Reset filters
          </button>
        </footer>
      </div>
    </aside>
  )
}
