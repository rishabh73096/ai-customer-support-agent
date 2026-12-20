"use client";

export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body className="flex min-h-dvh flex-col items-center justify-center bg-[#F6F7FB] px-4 text-center font-sans text-[#111827]">
        <h1 className="text-xl font-semibold">Application Error</h1>
        <p className="mt-2 max-w-md text-sm text-[#6B7280]">
          A critical error occurred. Please reload the page to continue.
        </p>
        <button
          type="button"
          onClick={() => reset?.()}
          className="mt-5 h-9 rounded-md bg-[#2563EB] px-4 text-xs font-medium text-white hover:bg-[#1D4ED8]"
        >
          Reload
        </button>
      </body>
    </html>
  );
}
