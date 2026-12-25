"use client";

import { useRef, useState } from "react";

export function NearMe({
  lat,
  lon,
  radius,
}: {
  lat: number | null;
  lon: number | null;
  radius: number;
}) {
  const latInput = useRef<HTMLInputElement>(null);
  const lonInput = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  const active = lat !== null && lon !== null;

  function submit(newLat: string, newLon: string) {
    if (!latInput.current || !lonInput.current) return;
    latInput.current.value = newLat;
    lonInput.current.value = newLon;
    latInput.current.form?.requestSubmit();
  }

  function locate() {
    if (!navigator.geolocation) {
      setMessage("Localisation indisponible");
      return;
    }
    setMessage("Localisation…");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setMessage("");
        submit(coords.latitude.toFixed(3), coords.longitude.toFixed(3));
      },
      () => setMessage("Localisation indisponible"),
      { timeout: 10_000 },
    );
  }

  return (
    <>
      <input ref={latInput} type="hidden" name="lat" defaultValue={lat ?? ""} />
      <input ref={lonInput} type="hidden" name="lon" defaultValue={lon ?? ""} />
      <label>
        Rayon (km)
        <input
          type="number"
          name="radius"
          min="1"
          max="50"
          defaultValue={radius}
        />
      </label>
      <button
        type="button"
        className="secondary"
        onClick={active ? () => submit("", "") : locate}
      >
        {active ? "Tout Paris" : "Autour de moi"}
      </button>
      <output>{message}</output>
    </>
  );
}
