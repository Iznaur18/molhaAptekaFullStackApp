import { LEAFLET_CSS, LEAFLET_JS } from "./leafletInline";

/** Синхрон с client mapPointPickerStyle — OSM, без CARTO/unpkg CDN. */
export const MAP_PIN_COLOR = "#1f6feb";
export const MAP_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const MAP_TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

export const buildMapHtml = (lat: number | null, lon: number | null): string => {
  const hasPoint =
    lat != null && lon != null && Number.isFinite(lat) && Number.isFinite(lon);
  const centerLat = hasPoint ? lat : 55.751244;
  const centerLon = hasPoint ? lon : 37.618423;
  const zoom = hasPoint ? 16 : 10;

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <style>${LEAFLET_CSS}</style>
  <style>
    html, body, #map {
      margin: 0; padding: 0; width: 100%; height: 100%;
      min-height: 100%; background: #e8f0ea;
    }
    .leaflet-control-attribution {
      font-size: 10px; max-width: 55%; overflow: hidden;
      text-overflow: ellipsis; white-space: nowrap;
    }
    .map-pin-marker { background: transparent; border: none; }
    .map-pin {
      display: block; width: 32px; height: 40px;
      filter: drop-shadow(0 2px 4px rgba(15,23,42,.28));
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>${LEAFLET_JS}</script>
  <script>
    (function () {
      var center = [${centerLat}, ${centerLon}];
      var map = L.map("map", { zoomControl: false, attributionControl: true }).setView(center, ${zoom});
      L.control.zoom({ position: "bottomright" }).addTo(map);
      L.tileLayer(${JSON.stringify(MAP_TILE_URL)}, {
        attribution: ${JSON.stringify(MAP_TILE_ATTRIBUTION)},
        maxZoom: 19
      }).addTo(map);
      var pinHtml = '<span class="map-pin" aria-hidden="true"><svg width="32" height="40" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg"><path d="M16 0C7.163 0 0 7.163 0 16c0 11.5 16 24 16 24s16-12.5 16-24C32 7.163 24.837 0 16 0z" fill="${MAP_PIN_COLOR}"/><circle cx="16" cy="15" r="5.5" fill="#fff"/></svg></span>';
      var icon = L.divIcon({
        className: "map-pin-marker",
        html: pinHtml,
        iconSize: [32, 40],
        iconAnchor: [16, 40]
      });
      var marker = L.marker(center, { icon: icon, draggable: true }).addTo(map);
      function emit(latlng) {
        var payload = JSON.stringify({
          lat: Number(latlng.lat),
          lon: Number(latlng.lng)
        });
        if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
          window.ReactNativeWebView.postMessage(payload);
        } else if (window.parent && window.parent !== window) {
          window.parent.postMessage(payload, "*");
        }
      }
      map.on("click", function (e) {
        marker.setLatLng(e.latlng);
        emit(e.latlng);
      });
      marker.on("dragend", function () {
        emit(marker.getLatLng());
      });
      function fixSize() {
        try { map.invalidateSize({ animate: false }); } catch (e) {}
      }
      [0, 50, 150, 400, 800, 1600, 3000].forEach(function (ms) {
        setTimeout(fixSize, ms);
      });
      if (typeof ResizeObserver !== "undefined") {
        new ResizeObserver(fixSize).observe(document.getElementById("map"));
      }
      window.addEventListener("load", fixSize);
      document.addEventListener("visibilitychange", fixSize);
    })();
  </script>
</body>
</html>`;
};
