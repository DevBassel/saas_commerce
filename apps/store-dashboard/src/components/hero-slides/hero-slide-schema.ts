import { z } from "zod";

import { ALLOWED_MIME_TYPES, MAX_FILE_SIZE } from "@/constants/products";

export const MAX_SLIDE_BUTTONS = 2;

export const heroSlideImageSchema = z
  .instanceof(File, { message: "Choose an image file." })
  .refine((file) => ALLOWED_MIME_TYPES.includes(file.type), "Choose a JPEG, PNG, or WebP image.")
  .refine((file) => file.size > 0, "The selected file is empty. Choose another image.")
  .refine((file) => file.size <= MAX_FILE_SIZE, "Choose an image no larger than 5 MiB.");

const buttonSchema = z.object({
  label: z.string().trim().min(1, "Enter a button label.").max(80, "Use at most 80 characters."),
  href: z
    .string()
    .max(2048, "Use at most 2048 characters.")
    .regex(
      /^\/(?!\/)[^\\\s\p{Cc}]*$/u,
      "Enter a storefront path starting with a single /, without whitespace, backslashes, or control characters.",
    ),
  variant: z.enum(["default", "outline"], {
    errorMap: () => ({ message: "Choose a button style." }),
  }),
});

export const createHeroSlideSchema = (backgroundImage?: string | null) =>
  z.object({
    title: z.string().trim().min(1, "Enter a title.").max(255, "Use at most 255 characters."),
    paragraph: z
      .string()
      .trim()
      .min(1, "Enter a paragraph.")
      .max(4000, "Use at most 4000 characters."),
    buttons: z.array(buttonSchema).max(MAX_SLIDE_BUTTONS, "Add at most two buttons."),
    file: heroSlideImageSchema
      .nullable()
      .refine((file) => file !== null || !!backgroundImage?.trim(), "Choose a background image."),
  });

export type HeroSlideFormValues = z.infer<ReturnType<typeof createHeroSlideSchema>>;
