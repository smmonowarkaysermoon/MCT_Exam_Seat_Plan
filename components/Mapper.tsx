"use client";

import { useMemo } from "react";
import { suggestColumns } from "@/lib/parse";

export function Mapper(props: {
  headers: string[];
  idCol: string;
  nameCol: string;
  onChange: (next: { idCol: string; nameCol: string }) => void;
}) {
  const suggestion = useMemo(() => suggestColumns(props.headers), [props.headers]);

  return (
    <div className="row">
      <label className="pill">
        <span><b>ID column</b></span>
        <select
          value={props.idCol}
          onChange={(e) => props.onChange({ idCol: e.target.value, nameCol: props.nameCol })}
        >
          <option value="">Select...</option>
          {props.headers.map(h => <option key={h} value={h}>{h}</option>)}
        </select>
        {suggestion.idCol && <small className="muted">suggested: {suggestion.idCol}</small>}
      </label>

      <label className="pill">
        <span><b>Name column</b></span>
        <select
          value={props.nameCol}
          onChange={(e) => props.onChange({ idCol: props.idCol, nameCol: e.target.value })}
        >
          <option value="">Select...</option>
          {props.headers.map(h => <option key={h} value={h}>{h}</option>)}
        </select>
        {suggestion.nameCol && <small className="muted">suggested: {suggestion.nameCol}</small>}
      </label>
    </div>
  );
}
