import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(() => {
  cleanup();
});

if (typeof window !== "undefined") {
  if (typeof window.matchMedia !== "function") {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => undefined,
      removeListener: () => undefined,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      dispatchEvent: () => false,
    })) as typeof window.matchMedia;
  }

  if (typeof window.ResizeObserver === "undefined") {
    class ResizeObserverStub {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
    window.ResizeObserver =
      ResizeObserverStub as unknown as typeof ResizeObserver;
  }

  // jsdom's Blob/File do not implement arrayBuffer(); Next.js runtime File
  // objects do. Provide a FileReader-backed shim for upload action tests.
  if (
    typeof window.Blob !== "undefined" &&
    typeof window.Blob.prototype.arrayBuffer !== "function"
  ) {
    window.Blob.prototype.arrayBuffer = function arrayBuffer(): Promise<ArrayBuffer> {
      return new Promise((resolve, reject) => {
        const reader = new window.FileReader();
        reader.onload = () => {
          if (reader.result instanceof ArrayBuffer) {
            resolve(reader.result);
          } else {
            reject(new Error("Could not read blob as an ArrayBuffer."));
          }
        };
        reader.onerror = () =>
          reject(reader.error ?? new Error("Could not read blob."));
        reader.readAsArrayBuffer(this);
      });
    };
  }
}
