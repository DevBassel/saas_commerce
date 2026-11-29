import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm, useFormContext, useWatch } from "react-hook-form";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ALLOWED_MIME_TYPES } from "@/constants/products";
import type { HeroSlide, HeroSlideContent } from "@/types/hero-slide";
import {
  createHeroSlideSchema,
  heroSlideImageSchema,
  MAX_SLIDE_BUTTONS,
  type HeroSlideFormValues,
} from "./hero-slide-schema";

type HeroSlideFormProps = {
  slide?: HeroSlide;
  onSubmit: (content: HeroSlideContent, file: File | null) => Promise<void>;
  onCancel: () => void;
  busy: boolean;
  progress: number | null;
  error: string | null;
};

function TextField({
  name,
  label,
  placeholder,
}: {
  name: "title" | "paragraph" | `buttons.${number}.${"label" | "href"}`;
  label: string;
  placeholder?: string;
}) {
  const { control } = useFormContext<HeroSlideFormValues>();
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="min-w-0">
          <FormLabel>{label}</FormLabel>
          <FormControl>
            {name === "paragraph" ? (
              <Textarea {...field} rows={3} required />
            ) : (
              <Input {...field} placeholder={placeholder} required />
            )}
          </FormControl>
          <FormMessage />
        </FormItem>
      )}
    />
  );
}

export function HeroSlideForm({
  slide,
  onSubmit,
  onCancel,
  busy,
  progress,
  error,
}: HeroSlideFormProps) {
  const backgroundImage = slide?.backgroundImage?.trim();
  const form = useForm<HeroSlideFormValues>({
    resolver: zodResolver(createHeroSlideSchema(backgroundImage)),
    defaultValues: {
      title: slide?.title ?? "",
      paragraph: slide?.paragraph ?? "",
      buttons: slide?.buttons ?? [],
      file: null,
    },
  });
  const { control, formState, handleSubmit, setValue } = form;
  const { fields, append, move, remove } = useFieldArray({ control, name: "buttons" });
  const file = useWatch({ control, name: "file" });
  const fileInput = useRef<HTMLInputElement>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file || !heroSlideImageSchema.safeParse(file).success) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const selectFile = (selection: File | null) => {
    setValue("file", selection, { shouldDirty: true, shouldValidate: true });
  };
  const image = file ? previewUrl : backgroundImage;
  const disabled = busy || formState.isSubmitting;
  const buttonsError = formState.errors.buttons?.root?.message ?? formState.errors.buttons?.message;

  return (
    <Form {...form}>
      <form
        noValidate
        onSubmit={handleSubmit(({ file, ...content }) => {
          if (!disabled) return onSubmit(content, file);
        })}
      >
        <fieldset disabled={disabled} className="min-w-0 space-y-5">
          <TextField name="title" label="Title" />
          <TextField name="paragraph" label="Paragraph" />
          <FormField
            control={control}
            name="file"
            render={({ field }) => (
              <FormItem className="min-w-0">
                <FormLabel>Background image</FormLabel>
                <FormControl>
                  <Input
                    type="file"
                    name={field.name}
                    ref={(input) => {
                      field.ref(input);
                      fileInput.current = input;
                    }}
                    onBlur={field.onBlur}
                    accept={ALLOWED_MIME_TYPES.join(",")}
                    required={!backgroundImage}
                    onChange={(event) => {
                      const selection = event.currentTarget.files?.[0];
                      if (selection) selectFile(selection);
                    }}
                  />
                </FormControl>
                <FormDescription>Choose a JPEG, PNG, or WebP image up to 5 MiB.</FormDescription>
                <FormMessage role="alert" />
                {image && (
                  <img
                    src={image}
                    alt={file ? "Selected background preview" : "Current background image"}
                    className="max-h-40 max-w-full rounded-md object-contain"
                  />
                )}
                {file && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="justify-self-start"
                    onClick={() => {
                      if (fileInput.current) fileInput.current.value = "";
                      selectFile(null);
                    }}
                  >
                    Clear selection
                  </Button>
                )}
              </FormItem>
            )}
          />

          <section aria-label="Call-to-action buttons" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-medium">Call-to-action buttons</h3>
                <p className="text-sm text-muted-foreground">
                  Add up to two links to your storefront.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={fields.length >= MAX_SLIDE_BUTTONS}
                onClick={() => append({ label: "", href: "", variant: "default" })}
              >
                Add button
              </Button>
            </div>
            {buttonsError && (
              <p role="alert" className="text-sm text-destructive">
                {buttonsError}
              </p>
            )}
            {fields.map((item, index) => {
              const number = index + 1;
              return (
                <fieldset
                  key={item.id}
                  aria-label={`Button ${number}`}
                  className="min-w-0 space-y-3 rounded-md border p-3"
                >
                  <div className="grid gap-3 sm:grid-cols-2">
                    <TextField name={`buttons.${index}.label`} label={`Button ${number} label`} />
                    <TextField
                      name={`buttons.${index}.href`}
                      label={`Button ${number} link`}
                      placeholder="/products"
                    />
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-2">
                    <FormField
                      control={control}
                      name={`buttons.${index}.variant`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Button {number} style</FormLabel>
                          <Select
                            name={field.name}
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={disabled}
                          >
                            <FormControl>
                              <SelectTrigger ref={field.ref} onBlur={field.onBlur}>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="default">Default</SelectItem>
                              <SelectItem value="outline">Outline</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="flex flex-wrap gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Move button ${number} up`}
                        disabled={index === 0}
                        onClick={() => move(index, index - 1)}
                      >
                        Move up
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Move button ${number} down`}
                        disabled={index === fields.length - 1}
                        onClick={() => move(index, index + 1)}
                      >
                        Move down
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        aria-label={`Remove button ${number}`}
                        onClick={() => remove(index)}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                </fieldset>
              );
            })}
          </section>

          {busy && progress !== null && (
            <div className="space-y-1">
              <p role="status" className="text-sm text-muted-foreground">
                {progress >= 100
                  ? "Upload complete. The server is processing the image."
                  : `Uploading image: ${progress}%`}
              </p>
              <progress
                aria-label="Image upload progress"
                value={progress}
                max={100}
                className="h-2 w-full accent-primary"
              />
            </div>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={onCancel}>
              Cancel
            </Button>
            <Button type="submit">
              {disabled ? "Saving..." : slide ? "Save changes" : "Create slide"}
            </Button>
          </div>
        </fieldset>
      </form>
    </Form>
  );
}
