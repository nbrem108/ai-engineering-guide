import { useMemo, useState } from 'react';
import { learningPaths } from '../data/paths';
import { getTerm, terms } from '../data/terms';
import type { Term } from '../data/types';
import { layoutAtlas } from '../lib/atlas';
import { hubs, shortestPath, type ConceptGraph } from '../lib/graph';
import type { ReviewRecord } from '../lib/srs';
import { AtlasMap } from './AtlasMap';
import { EgoMap, egoLayout } from './EgoMap';

/**
 * Two ways to see the catalog as territory.
 *
 * Around: one concept and its neighbourhood, for following connections.
 * Atlas: everything at once, clustered by category and coloured by mastery,
 * for seeing where you have been and where the gaps are.
 */

type Mode = 'around' | 'atlas';

export function MapView({
  graph,
  records,
  centreId,
  onSelect,
  onOpenTerm,
  onStartDrill,
}: {
  graph: ConceptGraph;
  records: Record<string, ReviewRecord>;
  centreId: string;
  onSelect: (id: string) => void;
  onOpenTerm: (id: string) => void;
  onStartDrill: (focus: Term[], label: string) => void;
}) {
  const [mode, setMode] = useState<Mode>('around');
  const [routeTarget, setRouteTarget] = useState('');
  const [pathId, setPathId] = useState('');
  const [trail, setTrail] = useState<string[]>([]);

  const centre = getTerm(centreId) ?? terms[0];
  const layout = useMemo(() => layoutAtlas(terms, graph), [graph]);
  const ego = useMemo(() => egoLayout(graph, centre.id), [graph, centre.id]);
  const topHubs = useMemo(() => hubs(graph, 8), [graph]);

  const route = useMemo(() => {
    if (!routeTarget) return [];
    const match = terms.find((term) => term.title.toLowerCase() === routeTarget.trim().toLowerCase());
    return match ? shortestPath(graph, centre.id, match.id) : [];
  }, [graph, centre.id, routeTarget]);

  const pathRoute = useMemo(() => {
    const path = learningPaths.find((item) => item.id === pathId);
    return path ? path.stages.flatMap((stage) => stage.termIds) : [];
  }, [pathId]);

  // The atlas shows a curated path when one is picked, otherwise the typed route.
  const highlighted = mode === 'atlas' && pathRoute.length > 0 ? pathRoute : route;

  const select = (id: string) => {
    if (id === centre.id) return;
    setTrail((current) => [...current.filter((item) => item !== centre.id).slice(-5), centre.id]);
    onSelect(id);
  };

  const neighbourhood = [centre.id, ...ego.inner, ...ego.outer].map(getTerm).filter((term): term is Term => Boolean(term));
  const byCategory = new Map<string, Term[]>();
  for (const id of ego.inner) {
    const term = getTerm(id);
    if (!term) continue;
    byCategory.set(term.category, [...(byCategory.get(term.category) ?? []), term]);
  }
  const categoryTerms = terms.filter((term) => term.category === centre.category);

  return (
    <div className="mapView">
      <aside className="mapSidebar">
        <div className="segmented" role="tablist" aria-label="Map mode">
          <button type="button" role="tab" aria-selected={mode === 'around'} className={mode === 'around' ? 'on' : ''} onClick={() => setMode('around')}>
            Around one concept
          </button>
          <button type="button" role="tab" aria-selected={mode === 'atlas'} className={mode === 'atlas' ? 'on' : ''} onClick={() => setMode('atlas')}>
            Whole atlas
          </button>
        </div>

        <div>
          <small>{centre.category}</small>
          <h2>{centre.title}</h2>
          <p className="mapBlurb">{centre.definition}</p>
          <div className="mapActions">
            <button type="button" className="linkButton" onClick={() => onOpenTerm(centre.id)}>
              Open in Browse
            </button>
            {mode === 'atlas' && (
              <button type="button" className="linkButton" onClick={() => setMode('around')}>
                Explore connections
              </button>
            )}
          </div>
        </div>

        {mode === 'around' ? (
          <button type="button" className="secondary" onClick={() => onStartDrill(neighbourhood, `Around ${centre.title}`)}>
            Drill these {neighbourhood.length} concepts
          </button>
        ) : (
          <button type="button" className="secondary" onClick={() => onStartDrill(categoryTerms, centre.category)}>
            Drill {centre.category} ({categoryTerms.length})
          </button>
        )}

        {trail.length > 0 && (
          <div className="trailBox">
            <strong>Recently visited</strong>
            <div className="chipRow">
              {trail.map((id) => (
                <button key={id} type="button" className="stageTerm" onClick={() => select(id)}>
                  {getTerm(id)?.title ?? id}
                </button>
              ))}
            </div>
          </div>
        )}

        <label className="sidebarField">
          Route from here to
          <input list="map-term-titles" value={routeTarget} onChange={(event) => setRouteTarget(event.target.value)} placeholder="Type a concept, e.g. Saga" />
        </label>
        <datalist id="map-term-titles">
          {terms.map((term) => (
            <option key={term.id} value={term.title} />
          ))}
        </datalist>

        {routeTarget && (
          <div className="trailBox">
            {route.length > 1 ? (
              <>
                <strong>{route.length - 1} hops</strong>
                <ol>
                  {route.map((id) => (
                    <li key={id}>
                      <button type="button" className="linkButton" onClick={() => select(id)}>
                        {getTerm(id)?.title ?? id}
                      </button>
                    </li>
                  ))}
                </ol>
              </>
            ) : (
              <p>No route found. Pick a title from the list.</p>
            )}
          </div>
        )}

        {mode === 'atlas' && (
          <label className="sidebarField">
            Overlay a learning path
            <select value={pathId} onChange={(event) => setPathId(event.target.value)}>
              <option value="">None</option>
              {learningPaths.map((path) => (
                <option key={path.id} value={path.id}>
                  {path.title}
                </option>
              ))}
            </select>
          </label>
        )}

        {mode === 'around' && byCategory.size > 0 && (
          <div className="hubList">
            <h3>Direct connections by category</h3>
            {[...byCategory.entries()].map(([category, items]) => (
              <div key={category} className="neighbourGroup">
                <small>{category}</small>
                {items.map((term) => (
                  <button key={term.id} type="button" className="linkButton" onClick={() => select(term.id)}>
                    {term.title}
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}

        <div className="hubList">
          <h3>Well-connected starting points</h3>
          {topHubs.map((hub) => (
            <button key={hub.id} type="button" className="linkButton" onClick={() => select(hub.id)}>
              {getTerm(hub.id)?.title ?? hub.id} <small>{hub.degree} links</small>
            </button>
          ))}
        </div>
      </aside>

      <div className="mapCanvas">
        {mode === 'around' ? (
          <EgoMap graph={graph} records={records} centreId={centre.id} routeIds={route} onSelect={select} />
        ) : (
          <AtlasMap layout={layout} graph={graph} records={records} centreId={centre.id} routeIds={highlighted} onSelect={select} />
        )}
      </div>
    </div>
  );
}
