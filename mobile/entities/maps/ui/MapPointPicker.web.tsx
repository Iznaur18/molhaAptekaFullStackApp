import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useId, useRef } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { ADDRESS_DELIVERY_UI } from "@/shared/config";

import { MAP_PIN_COLOR, MAP_TILE_ATTRIBUTION, MAP_TILE_URL } from "./buildMapHtml";

type MapPointPickerProps = {
  lat: number | null;
  lon: number | null;
  disabled?: boolean;
  fill?: boolean;
  onPointChange: (point: { lat: number; lon: number }) => void;
};

const DEFAULT_CENTER: [number, number] = [55.751244, 37.618423];

const createPinIcon = () =>
  L.divIcon({
    className: "map-point-picker__marker",
    html: `<span class="map-point-picker__pin" style="--map-pin-color:${MAP_PIN_COLOR}" aria-hidden="true">
      <svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
        <path d="M16 0C7.163 0 0 7.163 0 16c0 11.5 16 24 16 24s16-12.5 16-24C32 7.163 24.837 0 16 0z" fill="${MAP_PIN_COLOR}"/>
        <circle cx="16" cy="15" r="5.5" fill="#fff"/>
      </svg>
    </span>`,
    iconSize: [32, 40],
    iconAnchor: [16, 40],
  });

/**
 * Expo web: Leaflet прямо в DOM (как client). WebView/iframe здесь пустые.
 */
export const MapPointPicker = ({
  lat,
  lon,
  disabled = false,
  fill = false,
  onPointChange,
}: MapPointPickerProps) => {
  const hostId = useId().replace(/:/g, "");
  const hostRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markerRef = useRef<L.Marker | null>(null);
  const onPointChangeRef = useRef(onPointChange);
  onPointChangeRef.current = onPointChange;
  const { height: windowHeight } = useWindowDimensions();
  const fillMinHeight = Math.max(320, Math.floor(windowHeight * 0.55));

  useEffect(() => {
    if (disabled) {
      return undefined;
    }
    const host = hostRef.current;
    if (!host) {
      return undefined;
    }

    const hasPoint =
      lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon);
    const center: [number, number] = hasPoint ? [lat, lon] : DEFAULT_CENTER;

    const map = L.map(host, {
      center,
      zoom: hasPoint ? 16 : 10,
      zoomControl: false,
      attributionControl: true,
    });
    mapRef.current = map;
    L.control.zoom({ position: "bottomright" }).addTo(map);
    L.tileLayer(MAP_TILE_URL, {
      attribution: MAP_TILE_ATTRIBUTION,
      maxZoom: 19,
    }).addTo(map);

    const marker = L.marker(center, {
      icon: createPinIcon(),
      draggable: true,
    }).addTo(map);
    markerRef.current = marker;

    const emit = (latlng: L.LatLng) => {
      onPointChangeRef.current({ lat: latlng.lat, lon: latlng.lng });
    };
    map.on("click", (e: L.LeafletMouseEvent) => {
      marker.setLatLng(e.latlng);
      emit(e.latlng);
    });
    marker.on("dragend", () => {
      emit(marker.getLatLng());
    });

    const fixSize = () => {
      map.invalidateSize({ animate: false });
    };
    const timers = [0, 50, 150, 400, 800, 1600].map((ms) =>
      window.setTimeout(fixSize, ms),
    );
    const ro =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(fixSize) : null;
    ro?.observe(host);

    return () => {
      timers.forEach((id) => window.clearTimeout(id));
      ro?.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // Только seed при открытии — как native (geolocate двигает адрес, не карту).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [disabled, lat == null, lon == null]);

  return (
    <View
      style={[
        styles.mapWrap,
        fill ? styles.mapWrapFill : null,
        fill ? { minHeight: fillMinHeight } : null,
      ]}
      accessibilityLabel={ADDRESS_DELIVERY_UI.MAP_ARIA}
    >
      <div
        id={hostId}
        ref={hostRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          minHeight: fill ? fillMinHeight : 280,
          background: "#e8f0ea",
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  mapWrap: {
    height: 280,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#e8f0ea",
  },
  mapWrapFill: {
    flex: 1,
    height: undefined,
    minHeight: 320,
    borderRadius: 0,
  },
});
