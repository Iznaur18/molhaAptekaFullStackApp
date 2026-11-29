import { useMemo } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { WebView } from "react-native-webview";

import { ADDRESS_DELIVERY_UI } from "@/shared/config";
import { reportClientIssue } from "@/shared/lib/reportClientIssue";

import { buildMapHtml } from "./buildMapHtml";

type MapPointPickerProps = {
  lat: number | null;
  lon: number | null;
  disabled?: boolean;
  /** When true, fills parent instead of fixed 280 height. */
  fill?: boolean;
  onPointChange: (point: { lat: number; lon: number }) => void;
};

export const MapPointPicker = ({
  lat,
  lon,
  disabled = false,
  fill = false,
  onPointChange,
}: MapPointPickerProps) => {
  const { height: windowHeight } = useWindowDimensions();
  const fillMinHeight = Math.max(320, Math.floor(windowHeight * 0.55));

  const html = useMemo(
    () => buildMapHtml(lat, lon),
    // Seed once when opening; parent syncs address via geolocate.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lat == null, lon == null],
  );

  return (
    <View
      style={[
        styles.mapWrap,
        fill ? styles.mapWrapFill : null,
        fill ? { minHeight: fillMinHeight } : null,
      ]}
      accessibilityLabel={ADDRESS_DELIVERY_UI.MAP_ARIA}
    >
      <WebView
        originWhitelist={["*"]}
        // baseUrl нужен, чтобы WKWebView отдавал тайлы OSM; leaflet уже inline.
        source={{ html, baseUrl: "https://tile.openstreetmap.org/" }}
        style={fill ? [styles.mapFill, { minHeight: fillMinHeight }] : styles.map}
        scrollEnabled={false}
        javaScriptEnabled
        domStorageEnabled
        allowsInlineMediaPlayback
        setSupportMultipleWindows={false}
        mixedContentMode="always"
        onMessage={(event) => {
          if (disabled) {
            return;
          }
          try {
            const parsed = JSON.parse(event.nativeEvent.data) as {
              lat?: number;
              lon?: number;
            };
            const nextLat = Number(parsed.lat);
            const nextLon = Number(parsed.lon);
            if (!Number.isFinite(nextLat) || !Number.isFinite(nextLon)) {
              return;
            }
            onPointChange({ lat: nextLat, lon: nextLon });
          } catch (error) {
            reportClientIssue("MapPointPicker", error);
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  mapWrap: {
    height: 280,
    minHeight: 280,
    borderRadius: 12,
    overflow: "hidden",
    position: "relative",
    backgroundColor: "#e8f0ea",
  },
  mapWrapFill: {
    flex: 1,
    height: undefined,
    borderRadius: 0,
  },
  map: {
    flex: 1,
    width: "100%",
    backgroundColor: "#e8f0ea",
  },
  mapFill: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#e8f0ea",
  },
});
