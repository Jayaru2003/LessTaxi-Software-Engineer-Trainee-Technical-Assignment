"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { apiRequest } from "@/lib/api";
import { PHOTO_TYPES, preparePhoto } from "@/lib/photo";
import { ErrorMessage } from "./ui";

// Adds, changes or removes the photo shown beside it on the profile page.
export default function PhotoActions({ employee }) {
  const router = useRouter();
  const fileInput = useRef(null);
  const [busyLabel, setBusyLabel] = useState(null); // what is happening, or null
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState(null);
  const path = `/employees/${employee.id}/photo`;

  async function run(label, action) {
    setError(null);
    setBusyLabel(label);
    try {
      await action();
      router.refresh();
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
      else setError(requestError.message);
    } finally {
      setBusyLabel(null);
      setIsConfirming(false);
    }
  }

  function handleFile(event) {
    const file = event.target.files[0];
    event.target.value = ""; // so that the same file can be chosen again
    if (!file) return;
    run("Uploading…", async () => {
      let photo;
      try {
        photo = await preparePhoto(file);
      } catch {
        throw new Error(
          "This file could not be read. Choose a JPG, PNG or WebP image.",
        );
      }
      await apiRequest(path, { method: "PUT", body: photo });
    });
  }

  const remove = () =>
    run("Removing…", () => apiRequest(path, { method: "DELETE" }));

  return (
    <div className="mt-1">
      <input
        ref={fileInput}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        aria-label="Employee photo"
        hidden
        onChange={handleFile}
      />
      <div className="flex min-h-11 flex-wrap items-center gap-x-4 text-sm">
        {busyLabel ? (
          <span role="status" className="text-muted">
            {busyLabel}
          </span>
        ) : isConfirming ? (
          <>
            <span className="font-medium">Remove this photo?</span>
            <TextButton className="text-red-700" onClick={remove}>
              Remove
            </TextButton>
            <TextButton autoFocus onClick={() => setIsConfirming(false)}>
              Cancel
            </TextButton>
          </>
        ) : (
          <>
            <TextButton onClick={() => fileInput.current.click()}>
              {employee.photoVersion ? "Change photo" : "Add photo"}
            </TextButton>
            {employee.photoVersion && (
              <TextButton onClick={() => setIsConfirming(true)}>
                Remove photo
              </TextButton>
            )}
          </>
        )}
      </div>
      <ErrorMessage>{error}</ErrorMessage>
    </div>
  );
}

function TextButton({ className = "text-plum", ...props }) {
  return (
    <button
      type="button"
      className={`min-h-11 rounded font-medium underline-offset-4 hover:underline ${className}`}
      {...props}
    />
  );
}
