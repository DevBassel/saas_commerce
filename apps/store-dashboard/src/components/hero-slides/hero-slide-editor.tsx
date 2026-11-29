import { useRef, useState } from "react";
import { useInvalidate, useNotification, useOne } from "@refinedev/core";

import { toApiError } from "@/api/client";
import { HERO_SLIDES_RESOURCE, heroSlidesApi } from "@/api/hero-slides.api";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import type { HeroSlide, HeroSlideContent } from "@/types/hero-slide";
import { HeroSlideForm } from "./hero-slide-form";

type EditorProps = {
  id?: string;
  tenant: string | null;
  nextOrder: number;
  onClose: () => void;
  onCloseAutoFocus: (event: Event) => void;
};

function contentChanges(slide: HeroSlide, content: HeroSlideContent) {
  const changes: Partial<HeroSlideContent> = {};
  if (content.title !== slide.title) changes.title = content.title;
  if (content.paragraph !== slide.paragraph) changes.paragraph = content.paragraph;
  if (
    content.buttons.length !== slide.buttons.length ||
    content.buttons.some((button, index) => {
      const saved = slide.buttons[index];
      return (
        button.label !== saved.label ||
        button.href !== saved.href ||
        button.variant !== saved.variant
      );
    })
  )
    changes.buttons = content.buttons;
  return changes;
}

export function HeroSlideEditor({ id, tenant, nextOrder, onClose, onCloseAutoFocus }: EditorProps) {
  const { query } = useOne<HeroSlide>({
    resource: HERO_SLIDES_RESOURCE,
    id,
    meta: { tenant },
    queryOptions: {
      enabled: !!id,
      gcTime: 0,
      retry: false,
      refetchOnWindowFocus: false,
      refetchOnReconnect: false,
    },
  });
  const [committed, setCommitted] = useState<HeroSlide>();
  const slide = committed ?? query.data?.data;
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  const invalidate = useInvalidate();
  const { open } = useNotification();

  const save = async (content: HeroSlideContent, file: File | null) => {
    if (saving.current) return;
    saving.current = true;
    setBusy(true);
    setError(null);
    let saved = slide;
    let uploading = false;
    try {
      if (!saved) {
        saved = await heroSlidesApi.create(content, nextOrder);
      } else {
        const changes = contentChanges(saved, content);
        if (Object.keys(changes).length) saved = await heroSlidesApi.update(saved.id, changes);
      }
      // Uploads require a persisted ID. Keep it even if R2 rejects the file.
      setCommitted(saved);
      if (file) {
        uploading = true;
        setProgress(0);
        saved = await heroSlidesApi.uploadImage(saved.id, file, ({ loaded, total }) => {
          setProgress(Math.min(100, Math.round((100 * loaded) / (total || file.size))));
        });
        setCommitted(saved);
      }
    } catch (cause) {
      const message = toApiError(cause).message;
      const context = uploading
        ? id
          ? "Slide details are saved. Retry the image upload."
          : "Your inactive draft is saved. Retry the image upload."
        : "Could not save slide details.";
      setError(`${context} ${message}`);
      open?.({ type: "error", message: context, description: message });
      return;
    } finally {
      await invalidate({ resource: HERO_SLIDES_RESOURCE, invalidates: ["list"] });
      setProgress(null);
      setBusy(false);
      saving.current = false;
    }
    open?.({
      type: "success",
      message: id ? "Slide updated" : "Slide created",
      description: id ? undefined : "Activate the slide when you are ready to publish it.",
    });
    onClose();
  };

  const close = () => {
    if (!saving.current) onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent
        className="sm:max-w-2xl"
        showCloseButton={!busy}
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogHeader>
          <DialogTitle>{id ? "Edit slide" : "Add New Slide"}</DialogTitle>
          <DialogDescription>
            {id
              ? "Update the content or replace the background image."
              : "New slides stay inactive until you publish them from the list."}
          </DialogDescription>
        </DialogHeader>
        {id && query.isFetching && !query.isFetchedAfterMount ? (
          <Skeleton role="status" aria-label="Loading slide details" className="h-40 w-full" />
        ) : id && query.isError ? (
          <QueryErrorState
            message="Could not load slide details."
            description={query.error.message}
            onRetry={() => void query.refetch()}
          />
        ) : id && !slide ? (
          <QueryErrorState
            message="Slide not found."
            description="Close the editor and reload the list."
          />
        ) : (
          <HeroSlideForm
            slide={slide}
            onSubmit={save}
            onCancel={close}
            busy={busy}
            progress={progress}
            error={error}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
