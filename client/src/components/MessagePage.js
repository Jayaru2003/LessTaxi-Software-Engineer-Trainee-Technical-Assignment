import Brand from "./Brand";

// A full page with one message, for errors and missing pages.
export default function MessagePage({ title, children, action }) {
  return (
    <main className="on-plum flex min-h-dvh flex-col bg-plum px-6 py-8 text-white">
      <Brand />
      <div className="mx-auto my-auto w-full max-w-md py-10">
        <h1 className="font-display text-4xl font-semibold">{title}</h1>
        <p className="mt-3 mb-8 text-lg text-lilac">{children}</p>
        {action}
      </div>
    </main>
  );
}
