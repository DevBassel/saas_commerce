import { useRef, useState } from "react";
import { useCustom, useList, useNotification } from "@refinedev/core";
import {
  ArrowDown,
  ArrowUp,
  ImageIcon,
  ImageMinus,
  Images,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";

import { toApiError } from "@/api/client";
import { HERO_SLIDES_RESOURCE, heroSlidesApi } from "@/api/hero-slides.api";
import { getTenantHeaderSlug } from "@/api/tenant";
import { HeroSlideEditor } from "@/components/hero-slides/hero-slide-editor";
import { ActiveBadge } from "@/components/refine-ui/data-table/active-badge";
import { ListView } from "@/components/refine-ui/views/list-view";
import { QueryErrorState } from "@/components/refine-ui/views/query-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { canManageCatalog, permissionKeys } from "@/constants/users";
import type { HeroSlide } from "@/types/hero-slide";
import type { UserProfile } from "@/types/user";

export function HeroSlidesPage() {
  const tenant = getTenantHeaderSlug();
  return <HeroSlides key={tenant} tenant={tenant} />;
}

function HeroSlides({ tenant }: { tenant: string | null }) {
  const { query } = useList<HeroSlide>({
    resource: HERO_SLIDES_RESOURCE,
    pagination: { mode: "off" },
    meta: { tenant, omitListParams: true },
    queryOptions: { retry: false },
  });
  const { query: profile } = useCustom<UserProfile>({
    url: "users/profile",
    method: "get",
    meta: { tenant },
    queryOptions: { retry: false },
  });
  const actor = profile.data?.data;
  const canManage =
    canManageCatalog(actor?.role?.key) ||
    permissionKeys(actor?.permissions).includes("hero-slides:manage");
  const slides = query.data?.data ?? [];
  const [editor, setEditor] = useState<{ id?: string } | null>(null);
  const [deletion, setDeletion] = useState<{ slide: HeroSlide; imageOnly: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const changing = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const { open } = useNotification();

  const restoreFocus = (event: Event) => {
    event.preventDefault();
    const button = opener.current;
    (button?.isConnected && !button.disabled ? button : heading.current)?.focus();
  };

  const edit = (button: HTMLButtonElement, id?: string) => {
    opener.current = button;
    setError(null);
    setEditor({ id });
  };

  const change = async (request: () => Promise<unknown>, message: string) => {
    if (changing.current || !canManage) return;
    changing.current = true;
    setBusy(true);
    setError(null);
    try {
      await request();
      setDeletion(null);
      open?.({ type: "success", message });
    } catch (cause) {
      const detail = toApiError(cause).message;
      setError(detail);
      open?.({ type: "error", message: "Could not update hero slides", description: detail });
    } finally {
      // A failed reorder can mean another editor added or removed a slide.
      await query.refetch();
      setBusy(false);
      changing.current = false;
    }
  };

  const move = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= slides.length) return;
    const ids = slides.map(({ id }) => id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    void change(() => heroSlidesApi.reorder(ids), "Display order saved");
  };

  const confirmDelete = (slide: HeroSlide, imageOnly: boolean, button: HTMLButtonElement) => {
    opener.current = button;
    setError(null);
    setDeletion({ slide, imageOnly });
  };

  const cancelDelete = () => {
    if (changing.current) return;
    setDeletion(null);
    setError(null);
  };

  return (
    <ListView>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold">
            Hero Slides
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage the slides displayed on your storefront homepage.
          </p>
        </div>
        {canManage && query.isSuccess && (
          <Button disabled={busy} onClick={(event) => edit(event.currentTarget)}>
            <Plus />
            Add New Slide
          </Button>
        )}
      </header>
      {busy && (
        <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          Updating slides...
        </p>
      )}
      {error && !deletion && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {query.isLoading ? (
        <div role="status" aria-label="Loading hero slides" className="space-y-3">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : query.isError ? (
        <QueryErrorState
          message="Could not load hero slides."
          description={query.error.message}
          onRetry={() => void query.refetch()}
        />
      ) : slides.length === 0 ? (
        <Card className="items-center gap-3 px-4 py-10 text-center">
          <Images aria-hidden="true" className="size-8 text-muted-foreground" />
          <h2 className="font-semibold">No hero slides yet</h2>
          <p className="text-sm text-muted-foreground">
            Active slides appear on your storefront homepage in display order.
          </p>
          {canManage && (
            <Button
              variant="outline"
              disabled={busy}
              onClick={(event) => edit(event.currentTarget)}
            >
              <Plus />
              Create your first slide
            </Button>
          )}
        </Card>
      ) : (
        <ol aria-label="Hero slides in display order" className="space-y-3">
          {slides.map((slide, index) => (
            <li key={slide.id}>
              <Card className="gap-4 p-4 sm:flex-row sm:items-start">
                <div className="flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted sm:w-40">
                  {slide.backgroundImage ? (
                    <img
                      src={slide.backgroundImage}
                      alt=""
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  ) : (
                    <span className="flex items-center gap-2 text-xs text-muted-foreground">
                      <ImageIcon size={16} />
                      No image
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <span>Position {index + 1}</span>
                    <ActiveBadge active={slide.isActive} />
                    {canManage && (
                      <Switch
                        checked={slide.isActive}
                        disabled={busy || !slide.backgroundImage}
                        aria-label={`Show ${slide.title} on storefront`}
                        title={
                          slide.backgroundImage
                            ? "Storefront visibility"
                            : "Upload an image to activate this slide"
                        }
                        onCheckedChange={(active) =>
                          void change(
                            () => heroSlidesApi.setStatus(slide.id, active),
                            active ? "Slide activated" : "Slide deactivated",
                          )
                        }
                      />
                    )}
                    <span>
                      {slide.buttons.length} CTA {slide.buttons.length === 1 ? "button" : "buttons"}
                    </span>
                  </div>
                  <h2 className="font-semibold [overflow-wrap:anywhere]">{slide.title}</h2>
                  <p className="whitespace-pre-line text-sm text-muted-foreground [overflow-wrap:anywhere]">
                    {slide.paragraph}
                  </p>
                  {canManage && (
                    <div className="flex flex-wrap items-center gap-2">
                      <div
                        role="group"
                        aria-label={`Display order for ${slide.title}`}
                        className="flex gap-1"
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Move ${slide.title} up`}
                          disabled={busy || index === 0}
                          onClick={() => move(index, -1)}
                        >
                          <ArrowUp />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={`Move ${slide.title} down`}
                          disabled={busy || index === slides.length - 1}
                          onClick={() => move(index, 1)}
                        >
                          <ArrowDown />
                        </Button>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        aria-label={`Edit ${slide.title}`}
                        onClick={(event) => edit(event.currentTarget, slide.id)}
                      >
                        <Pencil />
                        Edit
                      </Button>
                      {slide.backgroundImage && (
                        <Button
                          size="sm"
                          variant="ghost"
                          disabled={busy}
                          aria-label={`Remove image from ${slide.title}`}
                          onClick={(event) => confirmDelete(slide, true, event.currentTarget)}
                        >
                          <ImageMinus />
                          Remove image
                        </Button>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive"
                        disabled={busy}
                        aria-label={`Delete ${slide.title}`}
                        onClick={(event) => confirmDelete(slide, false, event.currentTarget)}
                      >
                        <Trash2 />
                        Delete slide
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ol>
      )}
      {profile.isError && !query.isError && (
        <QueryErrorState
          message="Could not load your editing permissions."
          description={profile.error.message}
          onRetry={() => void profile.refetch()}
        />
      )}
      {editor && canManage && (
        <HeroSlideEditor
          id={editor.id}
          tenant={tenant}
          nextOrder={Math.min(2147483647, (slides.at(-1)?.sortOrder ?? -1) + 1)}
          onClose={() => setEditor(null)}
          onCloseAutoFocus={restoreFocus}
        />
      )}
      {deletion && (
        <Dialog
          open
          onOpenChange={(next) => {
            if (!next) cancelDelete();
          }}
        >
          <DialogContent showCloseButton={!busy} onCloseAutoFocus={restoreFocus}>
            <DialogHeader>
              <DialogTitle className="[overflow-wrap:anywhere]">
                {deletion.imageOnly ? "Remove the image from" : "Delete"} &quot;
                {deletion.slide.title}&quot;?
              </DialogTitle>
              <DialogDescription>
                {deletion.imageOnly
                  ? "This removes the background image and deactivates the slide. Upload a new image before activating it again."
                  : "This permanently deletes the slide and removes its associated background image. This action cannot be undone."}
              </DialogDescription>
            </DialogHeader>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button variant="outline" disabled={busy} onClick={cancelDelete}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={busy || !canManage}
                onClick={() =>
                  void change(
                    () =>
                      deletion.imageOnly
                        ? heroSlidesApi.removeImage(deletion.slide.id)
                        : heroSlidesApi.remove(deletion.slide.id),
                    deletion.imageOnly ? "Image removed and slide deactivated" : "Slide deleted",
                  )
                }
              >
                {busy && <Loader2 className="animate-spin" />}
                {deletion.imageOnly ? "Remove image" : "Delete slide"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </ListView>
  );
}
