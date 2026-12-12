import 'maplibre-gl/dist/maplibre-gl.css';
import type { GeoJSONSource, Map as MapLibre, MapMouseEvent } from 'maplibre-gl';
import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { MapProps } from './map-props';
import {
  areaInView,
  boundsOf,
  CLUSTER_RADIUS,
  layers,
  SELECTED,
  SOURCE,
  STYLE_URL,
  selectedLayers,
  selectedPin,
  toPins,
} from './map-style';

/** Moves the camera until every circle is in view. */
function showAll(instance: MapLibre, sitters: MapProps['sitters'], reducedMotion: boolean) {
  const bounds = boundsOf(sitters);
  if (!bounds) return;
  instance.fitBounds(
    [
      [bounds[0], bounds[1]],
      [bounds[2], bounds[3]],
    ],
    { padding: 48, maxZoom: 14, duration: reducedMotion ? 0 : 600 },
  );
}

/** The results on a map: clusters, a circle around each sitter and the price. Web version. */
export function ResultsMap({
  sitters,
  selectedId,
  onSelect,
  recentre = true,
  onMoved,
  reducedMotion,
}: MapProps) {
  const { t } = useTranslation();
  const host = useRef<HTMLElement | null>(null);
  const map = useRef<MapLibre | null>(null);
  // The latest values, for the handlers that outlive a render.
  const live = useRef({ sitters, selectedId, onSelect, recentre, onMoved, reducedMotion });
  live.current = { sitters, selectedId, onSelect, recentre, onMoved, reducedMotion };

  useEffect(() => {
    let gone = false;
    (async () => {
      const maplibre = await import('maplibre-gl');
      // Metro cannot bundle the worker; `scripts/copy-map-worker.mjs` puts it at the root.
      maplibre.setWorkerUrl('/maplibre-gl-worker.mjs');
      const element = host.current;
      if (gone || !element) return;

      const instance = new maplibre.Map({
        container: element,
        style: STYLE_URL,
        center: [-3.7, 40.4],
        zoom: 5,
        // Added below, at the top: the cards cover the bottom edge and the credit must stay visible.
        attributionControl: false,
        dragRotate: false,
        pitchWithRotate: false,
      });
      map.current = instance;
      instance.touchZoomRotate.disableRotation();
      instance.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
      instance.addControl(new maplibre.AttributionControl({ compact: true }), 'top-left');

      instance.on('load', () => {
        instance.addSource(SOURCE, {
          type: 'geojson',
          data: toPins(live.current.sitters) as never,
          cluster: true,
          clusterRadius: CLUSTER_RADIUS,
          clusterMaxZoom: 13,
        });
        instance.addSource(SELECTED, {
          type: 'geojson',
          data: selectedPin(live.current.sitters, live.current.selectedId) as never,
        });
        for (const layer of layers) instance.addLayer({ ...layer, source: SOURCE } as never);
        for (const layer of selectedLayers) {
          instance.addLayer({ ...layer, source: SELECTED } as never);
        }
        showAll(instance, live.current.sitters, live.current.reducedMotion);
      });

      // Only what a person did: a move the map makes by itself carries no original event.
      instance.on('moveend', (event) => {
        if (!('originalEvent' in event) || !event.originalEvent) return;
        const centre = instance.getCenter();
        const view = instance.getBounds();
        live.current.onMoved?.(
          areaInView(
            [centre.lng, centre.lat],
            [view.getWest(), view.getSouth(), view.getEast(), view.getNorth()],
          ),
        );
      });

      instance.on('click', (event: MapMouseEvent) => {
        // A fat finger: look 22 px around the tap, and prefer a cluster, then a dot, then an area.
        const { x, y } = event.point;
        const found = instance.queryRenderedFeatures(
          [
            [x - 22, y - 22],
            [x + 22, y + 22],
          ],
          { layers: ['cluster', 'dot', 'area', 'dot-selected'] },
        );
        const pick = (layer: string) => found.find((one) => one.layer.id === layer);
        const cluster = pick('cluster');
        if (cluster) {
          const source = instance.getSource(SOURCE) as GeoJSONSource;
          source.getClusterExpansionZoom(cluster.properties?.cluster_id).then((zoom) => {
            const point = (cluster.geometry as unknown as { coordinates: [number, number] })
              .coordinates;
            instance.easeTo({
              center: point,
              zoom: zoom + 0.5,
              duration: live.current.reducedMotion ? 0 : 400,
            });
          });
          return;
        }
        const sitter = pick('dot-selected') ?? pick('dot') ?? pick('area');
        if (sitter) live.current.onSelect(sitter.properties?.sitterId);
      });

      instance.on('mousemove', (event: MapMouseEvent) => {
        const { x, y } = event.point;
        const over = instance.queryRenderedFeatures(
          [
            [x - 12, y - 12],
            [x + 12, y + 12],
          ],
          { layers: ['cluster', 'dot'] },
        );
        instance.getCanvas().style.cursor = over.length ? 'pointer' : '';
      });
    })();

    return () => {
      gone = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

  // New results: new pins and a camera that shows them all.
  useEffect(() => {
    const instance = map.current;
    if (!instance?.isStyleLoaded() || !instance.getSource(SOURCE)) return;
    (instance.getSource(SOURCE) as GeoJSONSource).setData(toPins(sitters) as never);
    (instance.getSource(SELECTED) as GeoJSONSource).setData(
      selectedPin(sitters, live.current.selectedId) as never,
    );
    showAll(instance, sitters, live.current.reducedMotion);
  }, [sitters]);

  // A new selection: highlight it and bring it to the middle.
  useEffect(() => {
    const instance = map.current;
    if (!instance?.isStyleLoaded() || !instance.getSource(SELECTED)) return;
    (instance.getSource(SELECTED) as GeoJSONSource).setData(
      selectedPin(live.current.sitters, selectedId) as never,
    );
    const chosen = live.current.sitters.find((one) => one.id === selectedId);
    if (chosen && live.current.recentre) {
      instance.easeTo({
        center: [chosen.area.lng, chosen.area.lat],
        duration: live.current.reducedMotion ? 0 : 350,
      });
    }
  }, [selectedId]);

  return (
    <View
      // On the web a View is a div, and the map needs the element itself.
      ref={(node) => {
        host.current = node as unknown as HTMLElement | null;
      }}
      role="region"
      aria-label={t('search.mapLabel')}
      className="h-full w-full overflow-hidden rounded-card bg-mist"
    />
  );
}
