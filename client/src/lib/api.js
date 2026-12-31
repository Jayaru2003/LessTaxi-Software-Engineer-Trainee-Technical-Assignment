// An error with a message that is ready to show to the user.
// `fields` maps form field names to messages.
export class RequestError extends Error {
  constructor(message, { code, fields = {} } = {}) {
    super(message);
    this.code = code;
    this.fields = fields;
  }
}

// For client components. Sends JSON to the API and returns the JSON reply.
export async function apiRequest(path, { method = "GET", body } = {}) {
  let response;
  let data = null;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (response.status !== 204) data = await response.json();
  } catch {
    throw new RequestError("The server cannot be reached. Please try again.");
  }

  if (!response.ok) {
    throw new RequestError(
      data?.error?.message ?? "Something went wrong. Please try again.",
      { code: data?.error?.code, fields: data?.error?.details },
    );
  }
  return data;
}
