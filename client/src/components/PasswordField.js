"use client";

import { useState } from "react";
import { TextField } from "./ui";

// A password input that can show what was typed.
export default function PasswordField(props) {
  const [isVisible, setIsVisible] = useState(false);
  return (
    <TextField
      {...props}
      type={isVisible ? "text" : "password"}
      autoCapitalize="none"
      spellCheck={false}
      action={
        <button
          type="button"
          aria-label={`${isVisible ? "Hide" : "Show"} ${props.label.toLowerCase()}`}
          onClick={() => setIsVisible(!isVisible)}
          className="absolute inset-y-0 right-0 rounded-lg px-3 text-sm font-medium text-plum hover:underline"
        >
          {isVisible ? "Hide" : "Show"}
        </button>
      }
    />
  );
}
