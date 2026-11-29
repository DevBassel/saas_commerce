import { describe, expect, it } from "vitest";

import { MAX_FILE_SIZE } from "@/constants/products";
import { createHeroSlideSchema } from "./hero-slide-schema";

const draft = {
  title: "New arrivals",
  paragraph: "Browse the collection.",
  buttons: [],
  file: null,
};
const button = { label: "Shop", href: "/products?sort=new#items", variant: "default" };
const edit = createHeroSlideSchema("/images/slide.webp");

describe("hero slide content", () => {
  it("trims the copy and preserves both button variants in display order", () => {
    const buttons = [{ ...button, label: " More ", variant: "outline", href: "/" }, button];
    expect(edit.parse({ ...draft, title: " Title ", paragraph: " Copy ", buttons })).toEqual({
      title: "Title",
      paragraph: "Copy",
      file: null,
      buttons: [{ ...buttons[0], label: "More" }, button],
    });
  });

  it("accepts the API field limits", () => {
    const longest = { ...button, label: "x".repeat(80), href: `/${"x".repeat(2047)}` };
    expect(
      edit.safeParse({
        ...draft,
        title: "x".repeat(255),
        paragraph: "x".repeat(4000),
        buttons: [longest],
      }).success,
    ).toBe(true);
  });

  it.each([
    { title: "  " },
    { title: "x".repeat(256) },
    { paragraph: "\n" },
    { paragraph: "x".repeat(4001) },
    { buttons: [button, button, button] },
    { buttons: [{ ...button, label: " " }] },
    { buttons: [{ ...button, label: "x".repeat(81) }] },
    { buttons: [{ ...button, variant: "ghost" }] },
    { buttons: [{ ...button, href: `/${"x".repeat(2048)}` }] },
  ])("rejects invalid content (case %#)", (change) => {
    expect(edit.safeParse({ ...draft, ...change }).success).toBe(false);
  });

  it.each([
    "",
    "https://other.example",
    "//other.example",
    "#section",
    "/with space",
    "/a\\b",
    "/a\u0001b",
  ])("rejects a destination that is not a storefront path (case %#)", (href) => {
    expect(edit.safeParse({ ...draft, buttons: [{ ...button, href }] }).success).toBe(false);
  });
});

describe("hero slide image", () => {
  it("requires an upload for a new slide or an imageless draft, but not for an existing image", () => {
    expect(createHeroSlideSchema().safeParse(draft).success).toBe(false);
    expect(createHeroSlideSchema(null).safeParse(draft).success).toBe(false);
    expect(edit.safeParse(draft).success).toBe(true);
  });

  it.each(["image/jpeg", "image/png", "image/webp"])("accepts the original %s file", (type) => {
    const file = new File(["image"], "background", { type });
    expect(createHeroSlideSchema().parse({ ...draft, file }).file).toBe(file);
  });

  it("accepts the size limit and rejects oversized, empty, or unsupported replacements", () => {
    const parse = (size: number, type = "image/png") =>
      edit.safeParse({
        ...draft,
        file: new File([new Uint8Array(size)], "background", { type }),
      }).success;
    expect(parse(MAX_FILE_SIZE)).toBe(true);
    expect(parse(MAX_FILE_SIZE + 1)).toBe(false);
    expect(parse(0)).toBe(false);
    expect(parse(1, "image/gif")).toBe(false);
  });
});
