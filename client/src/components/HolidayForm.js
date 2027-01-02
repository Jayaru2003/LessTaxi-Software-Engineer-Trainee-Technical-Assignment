"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiRequest } from "@/lib/api";
import { Button, ErrorMessage, inputClass, TextField } from "./ui";

// Adds a holiday or festival to everyone's calendar.
export default function HolidayForm({ month }) {
  const router = useRouter();
  const [error, setError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);
  const [added, setAdded] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setError(null);
    setAdded(null);
    setIsSaving(true);
    try {
      const { holiday } = await apiRequest("/calendar/holidays", {
        method: "POST",
        body,
      });
      form.reset();
      setAdded(holiday.name);
      router.refresh();
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
      else setError(requestError);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section
      aria-labelledby="add-heading"
      className="rounded-xl border border-line bg-white p-5"
    >
      <h2 id="add-heading" className="font-display text-xl font-semibold">
        Add a holiday or festival
      </h2>
      <form
        method="post"
        onSubmit={handleSubmit}
        noValidate
        className="mt-4 space-y-4"
      >
        <ErrorMessage>{error?.message}</ErrorMessage>
        <TextField
          label="Name"
          name="name"
          maxLength={100}
          autoComplete="off"
          error={error?.fields.name}
        />
        <TextField
          label="Date"
          name="date"
          type="date"
          defaultValue={`${month}-01`}
          error={error?.fields.date}
        />
        <div>
          <label htmlFor="kind" className="block text-sm font-semibold">
            Type
          </label>
          <select
            id="kind"
            name="kind"
            className={`${inputClass} mt-1.5 border-field`}
          >
            <option value="holiday">Holiday, nobody has to work</option>
            <option value="festival">Festival, a normal working day</option>
          </select>
        </div>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? "Adding…" : "Add to calendar"}
        </Button>
        <p role="status" className="text-sm font-medium text-green-800 empty:hidden">
          {added && `${added} was added.`}
        </p>
      </form>
    </section>
  );
}
