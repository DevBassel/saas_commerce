import { Refine } from "@refinedev/core";
import { AxiosError, type InternalAxiosRequestConfig as RequestConfig } from "axios";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient, tokenStorage } from "@/api/client";
import { dataProvider } from "@/providers/data";
import type { HeroSlide } from "@/types/hero-slide";
import { HeroSlidesPage } from "./index";

const resource = "store/hero-slides";
const list = `GET ${resource}`;
const create = `POST ${resource}`;
const upload = `POST ${resource}/upload-image`;
const originalAdapter = apiClient.defaults.adapter;
let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal(
    "URL",
    class extends URL {
      static createObjectURL = () => "blob:slide-preview";
      static revokeObjectURL = vi.fn();
    },
  );
  vi.stubEnv("VITE_ALLOW_SUBDOMAIN", "false");
  window.history.replaceState(null, "", "/storefront/hero-slides?tenant=orchard");
  tokenStorage.setTokens("orchard-access", "orchard-refresh");
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  apiClient.defaults.adapter = originalAdapter;
  tokenStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/");
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function slide(title: string, sortOrder: number, isActive = true): HeroSlide {
  return {
    id: `00000000-0000-4000-8000-${String(sortOrder).padStart(12, "0")}`,
    title,
    paragraph: `Discover ${title}`,
    buttons: [],
    sortOrder,
    isActive,
    backgroundImage: isActive ? `/images/${sortOrder}.webp` : null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  };
}

const route = (request: RequestConfig) =>
  `${request.method?.toUpperCase()} ${request.url?.replace(/^\//, "")}`;

async function renderPage(handlers: Record<string, (request: RequestConfig) => unknown>) {
  const requests: RequestConfig[] = [];
  apiClient.defaults.adapter = async (config) => {
    requests.push(config);
    const key = route(config);
    const handler =
      key === "GET users/profile" ? () => ({ role: { key: "STORE_OWNER" } }) : handlers[key];
    if (!handler) throw new Error(`Unexpected request: ${key}`);
    return { config, data: await handler(config), status: 200, statusText: "OK", headers: {} };
  };
  await act(async () =>
    root.render(
      <Refine
        dataProvider={dataProvider}
        resources={[{ name: resource }]}
        options={{ disableTelemetry: true }}
      >
        <HeroSlidesPage />
      </Refine>,
    ),
  );
  return requests;
}

function rejectRequest(config: RequestConfig, status: number, message: string): never {
  throw new AxiosError(message, undefined, config, undefined, {
    config,
    status,
    statusText: message,
    data: { message },
    headers: {},
  });
}

function expectTraffic(requests: RequestConfig[], ...expectedWrites: string[]) {
  for (const req of requests) {
    expect(req.headers.get("x-tenant-slug"), route(req)).toBe("orchard");
    expect(req.headers.get("Authorization"), route(req)).toBe("Bearer orchard-access");
  }
  const writes = requests.filter((req) => req.method !== "get");
  expect(writes.map(route)).toEqual(expectedWrites);
  return writes;
}

function expectUpload(request: RequestConfig, id: string, file: File) {
  expect(request.data).toBeInstanceOf(FormData);
  expect(request.data.get("slideId")).toBe(id);
  expect(request.data.get("file")).toBe(file);
}

function waitForUi<T>(check: () => T) {
  return vi.waitFor(
    async () => {
      // Refine's query notifications can arrive on the next task, after the HTTP promise resolves.
      await act(() => new Promise<void>((resolve) => setTimeout(resolve, 0)));
      return check();
    },
    { timeout: 2000 },
  );
}

async function click(name: string) {
  const button = await waitForUi(() => {
    const found = Array.from(document.querySelectorAll<HTMLButtonElement>("button:enabled")).find(
      (el) => (el.getAttribute("aria-label") ?? el.textContent.trim()) === name,
    );
    if (!found) throw new Error(`No enabled button named "${name}"`);
    return found;
  });
  await act(async () => button.click());
}

function field(label: string) {
  const control = Array.from(document.querySelectorAll("label")).find(
    (el) => el.textContent === label,
  )?.control;
  if (!(control instanceof HTMLInputElement || control instanceof HTMLTextAreaElement)) {
    throw new Error(`No editor field labelled "${label}"`);
  }
  return control;
}

async function fillEditor(text: Record<string, string>, file: File) {
  await act(async () => {
    for (const [label, value] of Object.entries(text)) {
      const input = field(label);
      input.setRangeText(value, 0, input.value.length);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const input = field("Background image");
    Object.defineProperty(input, "files", { configurable: true, value: [file] });
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
}

const slideTitles = () => Array.from(document.querySelectorAll("ol li h2"), (el) => el.textContent);

describe("Hero Slides management", () => {
  it("retries a failed upload with the selected file and saved draft ID without creating another slide", async () => {
    const draft = slide("Spring arrivals", 0, false);
    const file = new File(["spring photo"], "spring.png", { type: "image/png" });
    const imageUrl = "/images/spring.webp";
    let saved: HeroSlide | undefined;
    let uploadAttempts = 0;
    const uploaded = Promise.withResolvers<HeroSlide>();
    const requests = await renderPage({
      [list]: () => (saved ? [saved] : []),
      [create]: () => (saved = draft),
      [upload]: (config) => {
        if (++uploadAttempts === 1) rejectRequest(config, 503, "Image storage unavailable");
        return uploaded.promise;
      },
    });

    await click("Add New Slide");
    await fillEditor({ Title: draft.title, Paragraph: draft.paragraph }, file);
    await click("Create slide");
    await waitForUi(() => {
      const error = document.querySelector('[role="dialog"] [role="alert"]')?.textContent;
      expect(error).toMatch(/draft.*saved/i);
      expect(error).toContain("Image storage unavailable");
    });

    await click("Save changes");
    const progress = await waitForUi(() => {
      const report = requests.filter((request) => route(request) === upload)[1]?.onUploadProgress;
      if (!report) throw new Error("The upload retry has not started");
      return report;
    });
    await act(async () => progress({ loaded: 50, total: 100, bytes: 50, lengthComputable: true }));
    expect(document.querySelector("progress")?.value).toBe(50);
    await act(async () => progress({ loaded: 100, total: 100, bytes: 50, lengthComputable: true }));
    expect(document.querySelector('[role="dialog"] [role="status"]')?.textContent).toMatch(
      /server is processing/,
    );
    expect(
      document.querySelector('[role="dialog"] button[type="submit"]')?.matches(":disabled"),
    ).toBe(true);
    await act(async () => uploaded.resolve((saved = { ...draft, backgroundImage: imageUrl })));
    await waitForUi(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      expect(slideTitles()).toEqual([draft.title]);
      expect(document.querySelector("li img")?.getAttribute("src")).toBe(imageUrl);
    });
    const [details, firstUpload, retry] = expectTraffic(requests, create, upload, upload);
    expect(JSON.parse(details.data)).toEqual({
      title: draft.title,
      paragraph: draft.paragraph,
      buttons: [],
      sortOrder: 0,
    });
    expectUpload(firstUpload, draft.id, file);
    expectUpload(retry, draft.id, file);
  });

  it("edits the latest slide details and replaces the image on the existing slide", async () => {
    let saved = slide("Autumn collection", 1);
    const detailPath = `${resource}/${saved.id}`;
    const detail = { ...saved, paragraph: "Latest copy from another editor" };
    const newTitle = "Autumn sale";
    const imageUrl = "/images/autumn-sale.webp";
    const file = new File(["replacement photo"], "sale.webp", { type: "image/webp" });
    const requests = await renderPage({
      [list]: () => [saved],
      [`GET ${detailPath}`]: () => detail,
      [`PATCH ${detailPath}`]: (config) => (saved = { ...detail, ...JSON.parse(config.data) }),
      [upload]: () => (saved = { ...saved, backgroundImage: imageUrl }),
    });

    await click(`Edit ${saved.title}`);
    await waitForUi(() => expect(field("Paragraph").value).toBe(detail.paragraph));
    await fillEditor({ Title: newTitle }, file);
    await click("Save changes");
    await waitForUi(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      expect(slideTitles()).toEqual([newTitle]);
      expect(document.querySelector("li img")?.getAttribute("src")).toBe(imageUrl);
    });
    const [patch, replacement] = expectTraffic(requests, `PATCH ${detailPath}`, upload);
    expect(JSON.parse(patch.data)).toEqual({ title: newTitle });
    expectUpload(replacement, detail.id, file);
  });

  it("sends every slide ID and reloads server order when a concurrent addition makes the list stale", async () => {
    const first = slide("Featured", 0);
    const second = slide("Bestsellers", 1);
    const inactive = slide("Coming soon", 2, false);
    const added = slide("Just added", 3, false);
    const error = "slideIds must contain every current slide ID exactly once";
    let order = [first, second, inactive];
    const reorder = `PATCH ${resource}/reorder`;
    const requests = await renderPage({
      [list]: () => order,
      [reorder]: (config) => {
        order = [added, inactive, second, first].map((item, sortOrder) => ({ ...item, sortOrder }));
        rejectRequest(config, 400, error);
      },
    });

    await waitForUi(() =>
      expect(slideTitles()).toEqual([first.title, second.title, inactive.title]),
    );
    await click(`Move ${second.title} up`);
    await waitForUi(() => {
      expect(document.querySelector('[role="alert"]')?.textContent).toContain(error);
      expect(slideTitles()).toEqual([added.title, inactive.title, second.title, first.title]);
    });
    const [patch] = expectTraffic(requests, reorder);
    expect(JSON.parse(patch.data)).toEqual({ slideIds: [second.id, first.id, inactive.id] });
  });

  it("preserves visibility on rejection and keeps failed deletion open for retry", async () => {
    const active = slide("Weekend sale", 0);
    const status = `PATCH ${resource}/${active.id}/status`;
    const remove = `DELETE ${resource}/${active.id}`;
    let removed = false;
    let deleteAttempts = 0;
    const requests = await renderPage({
      [list]: () => (removed ? [] : [active]),
      [status]: (request) => rejectRequest(request, 403, "Visibility update denied"),
      [remove]: (request) => {
        if (++deleteAttempts === 1) rejectRequest(request, 503, "Storage unavailable");
        removed = true;
        return { deleted: true };
      },
    });

    await click(`Show ${active.title} on storefront`);
    await waitForUi(() => {
      expect(document.querySelector('[role="alert"]')?.textContent).toBe(
        "Visibility update denied",
      );
      expect(document.querySelector('[role="switch"]')?.getAttribute("aria-checked")).toBe("true");
    });
    await click(`Delete ${active.title}`);
    await click("Delete slide");
    await waitForUi(() => {
      expect(document.querySelector('[role="dialog"] [role="alert"]')?.textContent).toBe(
        "Storage unavailable",
      );
      expect(slideTitles()).toEqual([active.title]);
    });
    await click("Delete slide");
    await waitForUi(() => {
      expect(document.querySelector('[role="dialog"]')).toBeNull();
      expect(slideTitles()).toEqual([]);
      expect(document.activeElement).toBe(document.querySelector("h1"));
    });
    const [patch] = expectTraffic(requests, status, remove, remove);
    expect(JSON.parse(patch.data)).toEqual({ isActive: false });
  });
});
