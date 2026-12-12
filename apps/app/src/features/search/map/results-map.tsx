import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  type GeoJSONSourceRef,
  Layer,
  type LayerProps,
  Map as MapView,
} from '@maplibre/maplibre-react-native';
import { useEffect, useRef, useState } from 'react';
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

/** The results on a map: clusters, a circle around each sitter and the price. Phone version. */
export function ResultsMap({
  sitters,
  selectedId,
  onSelect,
  recentre = true,
  onMoved,
  reducedMotion,
}: MapProps) {
  const { t } = useTranslation();
  const camera = useRef<CameraRef>(null);
  const source = useRef<GeoJSONSourceRef>(null);
  const duration = reducedMotion ? 0 : 400;
  // The camera ignores what it is told before the map has loaded, so it waits for it.
  const [ready, setReady] = useState(false);

  // New results: a camera that shows them all.
  useEffect(() => {
    const bounds = boundsOf(sitters);
    if (!bounds || !ready) return;
    camera.current?.fitBounds(bounds, {
      padding: { top: 48, right: 48, bottom: 48, left: 48 },
      duration: reducedMotion ? 0 : 600,
    });
  }, [sitters, reducedMotion, ready]);

  // A new selection: bring it to the middle.
  useEffect(() => {
    const chosen = sitters.find((one) => one.id === selectedId);
    if (chosen && recentre) {
      camera.current?.easeTo({
        center: [chosen.area.lng, chosen.area.lat],
        duration: reducedMotion ? 0 : 350,
      });
    }
  }, [selectedId, sitters, recentre, reducedMotion]);

  return (
    <View
      accessibilityLabel={t('search.mapLabel')}
      // The list says the same thing in a way a screen reader can follow.
      importantForAccessibility="no-hide-descendants"
      className="h-full w-full overflow-hidden rounded-card bg-mist"
    >
      <MapView
        mapStyle={STYLE_URL}
        onDidFinishLoadingMap={() => setReady(true)}
        onRegionDidChange={(event) => {
          // Only what a person did: the camera moving by itself is not a request.
          if (!event.nativeEvent.userInteraction) return;
          const { center, bounds } = event.nativeEvent;
          onMoved?.(
            areaInView(center as [number, number], bounds as [number, number, number, number]),
          );
        }}
        touchRotate={false}
        touchPitch={false}
        compass={false}
        logo={false}
        attribution
        attributionPosition={{ top: 8, left: 8 }}
        style={{ flex: 1 }}
      >
        <Camera ref={camera} initialViewState={{ center: [-3.7, 40.4], zoom: 5 }} maxZoom={17} />
        <GeoJSONSource
          ref={source}
          id={SOURCE}
          data={toPins(sitters) as never}
          cluster
          clusterRadius={CLUSTER_RADIUS}
          clusterMaxZoom={13}
          onPress={async (event) => {
            const [feature] = event.nativeEvent.features;
            if (!feature) return;
            const properties = feature.properties ?? {};
            if (properties.cluster_id !== undefined) {
              const zoom = await source.current?.getClusterExpansionZoom(
                Number(properties.cluster_id),
              );
              const centre = (feature.geometry as unknown as { coordinates: [number, number] })
                .coordinates;
              if (zoom !== undefined) {
                camera.current?.easeTo({
                  center: centre,
                  zoom: zoom + 0.5,
                  duration,
                });
              }
              return;
            }
            if (typeof properties.sitterId === 'string') onSelect(properties.sitterId);
          }}
        >
          {layers.map((layer) => (
            <Layer key={layer.id} {...(layer as unknown as LayerProps)} />
          ))}
        </GeoJSONSource>
        <GeoJSONSource id={SELECTED} data={selectedPin(sitters, selectedId) as never}>
          {selectedLayers.map((layer) => (
            <Layer key={layer.id} {...(layer as unknown as LayerProps)} />
          ))}
        </GeoJSONSource>
      </MapView>
    </View>
  );
}
