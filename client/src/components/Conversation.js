"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest } from "@/lib/api";
import { formatTime, formatTimestampDay } from "@/lib/dates";
import { announceUnreadChange } from "@/lib/unread";
import RequestCard from "./RequestCard";
import { Button, ErrorMessage, inputClass } from "./ui";

const REFRESH_MS = 5000;

function joinMessages(...lists) {
  const byId = new Map(lists.flat().map((message) => [message.id, message]));
  // IDs start with the time of creation, so they sort in that order.
  return [...byId.values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}

// Adds the latest page to what is already shown.
function addLatest(shown, latest) {
  const known = new Set(shown.messages.map(({ id }) => id));
  const hasGap =
    latest.hasEarlier && !latest.messages.some(({ id }) => known.has(id));
  if (hasGap) return latest;
  return {
    ...latest,
    hasEarlier: shown.hasEarlier,
    messages: joinMessages(shown.messages, latest.messages),
  };
}

// Messages and requests together, oldest first.
function toTimeline({ messages, requests, hasEarlier }) {
  // Older requests appear once the messages around them are loaded.
  const from = hasEarlier ? messages[0].createdAt : "";
  return [
    ...messages.map((message) => ({ ...message, message })),
    ...requests
      .filter(({ createdAt }) => createdAt >= from)
      .map((request) => ({ ...request, request })),
  ].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

// The conversation between one employee and the administrators.
// `role` is the side of the person looking at it.
export default function Conversation({ conversation, role }) {
  const router = useRouter();
  const [shown, setShown] = useState(conversation);
  const [text, setText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [isLoadingEarlier, setIsLoadingEarlier] = useState(false);
  const [error, setError] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const scroller = useRef(null);
  const lastRead = useRef(null);
  const { timeZone } = shown;
  const path = `/conversations/${conversation.employee.id}`;
  const isMine = (message) => message.fromAdmin === (role === "admin");

  const refresh = useCallback(async () => {
    // Messages in a hidden tab are not read yet.
    if (document.hidden) return;
    try {
      const latest = await apiRequest(path);
      setShown((current) => addLatest(current, latest));
      setIsOffline(false);

      const received = JSON.stringify([
        latest.messages.findLast(
          ({ fromAdmin }) => fromAdmin !== (role === "admin"),
        )?.id,
        latest.requests.map(({ decidedAt }) => decidedAt),
      ]);
      if (received !== lastRead.current) {
        await apiRequest(`${path}/read`, { method: "POST" });
        lastRead.current = received;
        announceUnreadChange();
      }
    } catch (requestError) {
      if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
      else setIsOffline(true);
    }
  }, [path, role, router]);

  useEffect(() => {
    const first = setTimeout(refresh, 0);
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [refresh]);

  function showError(requestError) {
    if (requestError.code === "NOT_AUTHENTICATED") router.replace("/login");
    else setError(requestError.fields?.text ?? requestError.message);
  }

  async function loadEarlier() {
    setError(null);
    setIsLoadingEarlier(true);
    try {
      const earlier = await apiRequest(
        `${path}?before=${shown.messages[0].id}`,
      );
      setShown((current) => ({
        ...current,
        hasEarlier: earlier.hasEarlier,
        messages: joinMessages(earlier.messages, current.messages),
      }));
    } catch (requestError) {
      showError(requestError);
    } finally {
      setIsLoadingEarlier(false);
    }
  }

  async function send(event) {
    event.preventDefault();
    if (isSending || !text.trim()) return;
    setError(null);
    setIsSending(true);
    try {
      const { message } = await apiRequest(`${path}/messages`, {
        method: "POST",
        body: { text },
      });
      setShown((current) => ({
        ...current,
        messages: joinMessages(current.messages, [message]),
      }));
      setText("");
      scroller.current.scrollTop = 0; // the bottom, see below
    } catch (requestError) {
      showError(requestError);
    } finally {
      setIsSending(false);
    }
  }

  const days = [
    ...Map.groupBy(toTimeline(shown), ({ createdAt }) =>
      formatTimestampDay(createdAt, timeZone),
    ),
  ];

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      {/* Reversed, so it starts at the latest message and stays there. */}
      <div
        ref={scroller}
        role="log"
        aria-label="Conversation"
        tabIndex={0}
        className="flex h-[55vh] min-h-72 flex-col-reverse overflow-y-auto bg-canvas -outline-offset-2!"
      >
        <div className="mt-auto space-y-6 p-4 sm:p-6">
          {shown.hasEarlier && (
            <div className="text-center">
              <Button
                variant="secondary"
                disabled={isLoadingEarlier}
                onClick={loadEarlier}
              >
                {isLoadingEarlier ? "Loading…" : "Show earlier messages"}
              </Button>
            </div>
          )}
          {days.length === 0 && (
            <p className="py-10 text-center text-muted">
              No messages yet. Write the first one below.
            </p>
          )}
          {days.map(([day, items]) => (
            <section key={day} aria-label={day} className="space-y-3">
              <p aria-hidden className="text-center text-sm text-muted">
                {day}
              </p>
              {items.map(({ id, message, request }) =>
                message ? (
                  <MessageBubble
                    key={id}
                    message={message}
                    isMine={isMine(message)}
                    timeZone={timeZone}
                  />
                ) : (
                  <div key={id} className="mx-auto max-w-lg">
                    <RequestCard
                      request={request}
                      role={role}
                      timeZone={timeZone}
                      onChanged={refresh}
                    />
                  </div>
                ),
              )}
            </section>
          ))}
        </div>
      </div>

      <form
        method="post"
        onSubmit={send}
        className="space-y-3 border-t border-line p-4"
      >
        <ErrorMessage>{error}</ErrorMessage>
        {isOffline && (
          <p role="status" className="text-sm text-muted">
            The server cannot be reached. New messages will appear once it can.
          </p>
        )}
        <div className="flex items-end gap-2">
          <textarea
            aria-label="Message"
            placeholder="Write a message"
            rows={2}
            maxLength={1000}
            value={text}
            readOnly={isSending}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={(event) => {
              // Shift+Enter starts a new line.
              if (event.key !== "Enter" || event.shiftKey) return;
              if (event.nativeEvent.isComposing) return;
              send(event);
            }}
            className={`${inputClass} h-auto! min-w-0 flex-1 resize-none border-field py-2`}
          />
          <Button type="submit" disabled={isSending || !text.trim()}>
            {isSending ? "Sending…" : "Send"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function MessageBubble({ message, isMine, timeZone }) {
  return (
    <div className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
      <div className="max-w-[85%] min-w-0 sm:max-w-[70%]">
        <p
          className={`mb-1 text-sm text-muted ${isMine ? "text-right" : ""}`}
        >
          {isMine ? "" : `${message.senderName ?? "Former user"}, `}
          {isMine && <span className="sr-only">You, </span>}
          {formatTime(message.createdAt, timeZone)}
        </p>
        <p
          className={`w-fit rounded-xl px-4 py-2.5 break-words whitespace-pre-wrap ${isMine ? "ml-auto bg-plum text-white" : "border border-line bg-white"}`}
        >
          {message.text}
        </p>
      </div>
    </div>
  );
}
