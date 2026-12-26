"use client";

import type { FeatureCollection, Point } from "geojson";
import type { GeoJSONSource, Map as MapLibre } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";

type Points = FeatureCollection<Point, { id: number }>;

type Details = { url: string; title: string; details: string };

const FRANCE: [number, number] = [2.5, 46.6];
const SOURCE = "events";
const MAX_LISTED = 6;
const CREDIT_MS = 5000;

function readTheme() {
  const chosen = document.documentElement.dataset.theme;
  if (chosen) return chosen;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function useTheme() {
  const [theme, setTheme] = useState<string>();
  useEffect(() => {
    const update = () => setTheme(readTheme());
    update();
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributeFilter: ["data-theme"],
    });
    const media = matchMedia("(prefers-color-scheme: dark)");
    media.addEventListener("change", update);
    return () => {
      observer.disconnect();
      media.removeEventListener("change", update);
    };
  }, []);
  return theme;
}

function show(map: MapLibre, points: Points) {
  map.getSource<GeoJSONSource>(SOURCE)?.setData(points);
  const longitudes = points.features.map((f) => f.geometry.coordinates[0]);
  const latitudes = points.features.map((f) => f.geometry.coordinates[1]);
  if (longitudes.length === 0) return;
  const middle = (values: number[], share: number) =>
    values.toSorted((a, b) => a - b)[Math.floor((values.length - 1) * share)];
  map.fitBounds(
    [
      [middle(longitudes, 0.03), middle(latitudes, 0.03)],
      [middle(longitudes, 0.97), middle(latitudes, 0.97)],
    ],
    { padding: 40, maxZoom: 14, animate: false },
  );
}

function hideCredit(map: MapLibre) {
  const credit = map.getContainer().querySelector(".maplibregl-ctrl-attrib");
  credit?.classList.remove("maplibregl-compact-show");
  credit?.removeAttribute("open");
}

async function describe(features: { properties: unknown }[], search: string) {
  const ids = features
    .slice(0, MAX_LISTED)
    .map(({ properties }) => (properties as { id: number }).id);
  const response = await fetch(`/api/events${search}&ids=${ids}`);
  const events: Details[] = await response.json();
  const list = document.createElement("div");
  list.className = "popup";
  for (const { url, title, details } of events) {
    const link = document.createElement("a");
    link.href = url;
    link.target = "_blank";
    link.rel = "noreferrer";
    link.textContent = title;
    const text = document.createElement("p");
    text.textContent = details;
    list.append(link, text);
  }
  return list;
}

export function EventMap({
  label,
  failure,
  search,
}: {
  label: string;
  failure: string;
  search: string;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<MapLibre>(null);
  const points = useRef<Points>({ type: "FeatureCollection", features: [] });
  const latestSearch = useRef(search);
  const theme = useTheme();
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    latestSearch.current = search;
    const controller = new AbortController();
    fetch(`/api/points${search}`, { signal: controller.signal })
      .then((response) => response.json())
      .then((data: [id: number, lon: number, lat: number][]) => {
        points.current = {
          type: "FeatureCollection",
          features: data.map(([id, ...coordinates]) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates },
            properties: { id },
          })),
        };
        if (map.current) show(map.current, points.current);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [search]);

  useEffect(() => {
    if (!theme) return;
    let cancelled = false;
    let created: MapLibre | undefined;

    async function create() {
      const {
        Map: MapView,
        NavigationControl,
        Popup,
        setWorkerUrl,
      } = await import("maplibre-gl");
      setWorkerUrl(
        new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url)
          .href,
      );
      const icon = new Image(96, 96);
      icon.src = "/macaw.svg";
      await icon.decode();
      if (cancelled || !container.current) return;

      const view = new MapView({
        container: container.current,
        style: `https://tiles.openfreemap.org/styles/${theme === "dark" ? "dark" : "positron"}`,
        center: FRANCE,
        zoom: 4.5,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      });
      created = view;
      view.addControl(new NavigationControl({ showCompass: false }));

      view.on("load", () => {
        view.addImage("macaw", icon, { pixelRatio: 2.4 });
        view.addSource(SOURCE, {
          type: "geojson",
          data: points.current,
          cluster: true,
          clusterRadius: 45,
          clusterMaxZoom: 14,
        });
        view.addLayer({
          id: "clusters",
          type: "circle",
          source: SOURCE,
          filter: ["has", "point_count"],
          paint: {
            "circle-color": "#c4161c",
            "circle-radius": [
              "step",
              ["get", "point_count"],
              16,
              10,
              20,
              50,
              26,
            ],
            "circle-stroke-color": "#ffc21a",
            "circle-stroke-width": 3,
          },
        });
        view.addLayer({
          id: "counts",
          type: "symbol",
          source: SOURCE,
          filter: ["has", "point_count"],
          layout: {
            "text-field": ["get", "point_count_abbreviated"],
            "text-font": ["Noto Sans Bold"],
            "text-size": 14,
            "text-allow-overlap": true,
          },
          paint: { "text-color": "#fff" },
        });
        view.addLayer({
          id: "macaws",
          type: "symbol",
          source: SOURCE,
          filter: ["!", ["has", "point_count"]],
          layout: { "icon-image": "macaw", "icon-allow-overlap": true },
        });

        view.on("click", "clusters", async ({ features }) => {
          const cluster = features?.[0];
          if (cluster?.geometry.type !== "Point") return;
          const zoom = await view
            .getSource<GeoJSONSource>(SOURCE)
            ?.getClusterExpansionZoom(cluster.properties.cluster_id);
          view.easeTo({
            center: cluster.geometry.coordinates as [number, number],
            zoom,
          });
        });
        view.on("click", "macaws", async ({ features = [], lngLat }) => {
          const content = await describe(features, latestSearch.current).catch(
            () => null,
          );
          if (!content || cancelled) return;
          new Popup({ maxWidth: "280px" })
            .setLngLat(lngLat)
            .setDOMContent(content)
            .addTo(view);
        });
        for (const layer of ["clusters", "macaws"]) {
          view.on("mouseenter", layer, () => {
            view.getCanvas().style.cursor = "pointer";
          });
          view.on("mouseleave", layer, () => {
            view.getCanvas().style.cursor = "";
          });
        }
        map.current = view;
        show(view, points.current);
        const hide = () => hideCredit(view);
        setTimeout(hide, CREDIT_MS);
        view.once("click", hide);
        view.once("movestart", hide);
      });
    }

    create().catch(() => {
      if (!cancelled) setFailed(true);
    });
    return () => {
      cancelled = true;
      map.current = null;
      created?.remove();
    };
  }, [theme]);

  if (failed) return <p className="map failed">{failure}</p>;
  return <section ref={container} className="map" aria-label={label} />;
}
