"use client";

import { useState } from "react";
import { NIGERIAN_STATES } from "@/lib/config";
import { townsFor } from "@/lib/nigeria-lgas";

type Props = {
  /** Starting values (from the customer's sign-up details); all remain editable. */
  initial?: { state?: string; town?: string; city?: string };
  /** Checkout needs all three; sign-up leaves them optional. */
  required?: boolean;
};

/**
 * State → town (LGA) → free-typed area. Picking a state fills the town list for that state;
 * changing the state clears the town so the two can never disagree. The server checks this again.
 */
export default function StateTownFields({ initial, required = false }: Props) {
  const [state, setState] = useState(initial?.state ?? "");
  const [town, setTown] = useState(initial?.town ?? "");
  const towns = townsFor(state);

  return (
    <>
      <div className="field-row">
        <label className="field">
          <span>State</span>
          <select
            name="state"
            required={required}
            value={state}
            onChange={(e) => {
              setState(e.currentTarget.value);
              setTown("");
            }}
          >
            <option value="" disabled={required}>Select state</option>
            {NIGERIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Town / LGA</span>
          <select name="town" required={required} value={town} onChange={(e) => setTown(e.currentTarget.value)} disabled={!state}>
            <option value="" disabled={required}>{state ? "Select your town" : "Select a state first"}</option>
            {towns.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Your area</span>
        <input
          name="city"
          required={required}
          autoComplete="address-level2"
          minLength={required ? 2 : undefined}
          maxLength={60}
          defaultValue={initial?.city ?? ""}
          placeholder="e.g. Lekki Phase 1, GRA, Ugbowo"
        />
      </label>
    </>
  );
}
