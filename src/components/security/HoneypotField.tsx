"use client";

import { useId } from "react";

export const HONEYPOT_INPUT_NAME = "website_url_confirm";

interface HoneypotFieldProps {
  value?: string;
  onChange?: (val: string) => void;
}

/**
 * Visually hidden honeypot trap field to catch automated spam bots.
 * Human users never see or tab into this input.
 */
export function HoneypotField({ value, onChange }: HoneypotFieldProps) {
  const fieldId = useId();
  const controlled = onChange !== undefined;
  return (
    <div
      aria-hidden="true"
      style={{
        position: "absolute",
        left: "-9999px",
        width: "1px",
        height: "1px",
        overflow: "hidden",
        opacity: 0,
        pointerEvents: "none",
      }}
    >
      <label htmlFor={fieldId}>Leave this field empty</label>
      <input
        id={fieldId}
        name={HONEYPOT_INPUT_NAME}
        type="text"
        tabIndex={-1}
        autoComplete="off"
        {...(controlled ? { value: value ?? "", onChange: (e) => onChange(e.target.value) } : { defaultValue: "" })}
      />
    </div>
  );
}
