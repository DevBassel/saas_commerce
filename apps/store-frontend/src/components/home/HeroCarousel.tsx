"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, ShoppingCart } from "lucide-react";
import type { HeroSlide } from "@/api/heroSlidesApi";
import {
  Carousel,
  type CarouselApi,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
} from "@/components/ui/carousel";
import { buttonVariants } from "@/components/ui/button";
import { withTenantParam } from "@/lib/tenant/url";
import { cn } from "@/lib/utils";

interface HeroCarouselProps {
  slides: HeroSlide[];
  tenantParam: string | null;
}

export function HeroCarousel({ slides, tenantParam }: HeroCarouselProps) {
  const [api, setApi] = useState<CarouselApi>();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateMotionPreference = () => setReduceMotion(mediaQuery.matches);

    updateMotionPreference();
    mediaQuery.addEventListener("change", updateMotionPreference);
    return () =>
      mediaQuery.removeEventListener("change", updateMotionPreference);
  }, []);

  useEffect(() => {
    if (!api) return;

    const updateCurrentSlide = () => setCurrentSlide(api.selectedScrollSnap());
    updateCurrentSlide();
    api.on("select", updateCurrentSlide);
    api.on("reInit", updateCurrentSlide);

    return () => {
      api.off("select", updateCurrentSlide);
      api.off("reInit", updateCurrentSlide);
    };
  }, [api]);

  const activeIndex = Math.min(currentSlide, slides.length - 1);
  const hasControls = slides.length > 1;

  return (
    <Carousel
      setApi={setApi}
      opts={{ loop: hasControls, duration: reduceMotion ? 0 : 24 }}
      className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm dark:shadow-none"
      aria-label="Featured store promotions"
    >
      <CarouselContent className="ml-0">
        {slides.map((slide, index) => (
          <CarouselItem
            key={slide.id}
            className="pl-0 text-2xl!"
            aria-label={`${index + 1} of ${slides.length}`}
          >
            <section className="relative isolate grid h-[80dvh] overflow-hidden bg-card lg:grid-cols-[minmax(0,42%)_minmax(0,58%)]">
              <Image
                src={slide.backgroundImage}
                alt=""
                fill
                unoptimized
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : undefined}
                className="h-full w-full object-cover lg:object-center"
              />
              <div className="pointer-events-none absolute inset-0 bg-linear-to-b from-card via-card/95 to-transparent lg:hidden" />
              <div className="pointer-events-none absolute inset-0 hidden bg-linear-to-r from-card via-card/95 to-transparent lg:block" />
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/30 via-transparent to-transparent" />

              <div className="relative z-10 flex min-h-0 min-w-0 flex-col overflow-y-auto px-6 pt-10 pb-20 wrap-anywhere sm:px-10 sm:pt-12 lg:justify-center-safe lg:px-12 lg:py-16">
                <h2 className="mt-5 max-w-xl text-balance text-4xl leading-[1.05] font-bold tracking-tight text-card-foreground">
                  {slide.title}
                </h2>

                <p className="mt-5 max-w-lg text-base leading-7 text-muted-foreground sm:text-lg">
                  {slide.paragraph}
                </p>

                {slide.buttons.length > 0 && (
                  <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
                    {slide.buttons.map((button, buttonIndex) => (
                      <Link
                        key={buttonIndex}
                        href={withTenantParam(button.href, tenantParam)}
                        className={cn(
                          buttonVariants({ variant: button.variant, size: "lg" }),
                          "h-auto min-h-11 w-full max-w-full gap-2 px-5 py-2 text-center whitespace-normal motion-reduce:transition-none sm:w-auto",
                          button.variant === "default"
                            ? "shadow-sm shadow-primary/20"
                            : "border-border/80 bg-background/80 backdrop-blur-sm dark:bg-background/55",
                        )}
                      >
                        {button.href.startsWith("/cart") && (
                          <ShoppingCart className="size-4" aria-hidden="true" />
                        )}
                        {button.label}
                        {!button.href.startsWith("/cart") && (
                          <ArrowRight className="size-4" aria-hidden="true" />
                        )}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </CarouselItem>
        ))}
      </CarouselContent>

      {hasControls && (
        <>
          <div className="absolute bottom-5 left-3 z-20 flex max-w-[calc(100%-9rem)] items-center overflow-x-auto sm:left-5 lg:left-7">
            {slides.map((slide, index) => (
              <button
                key={slide.id}
                type="button"
                onClick={() => api?.scrollTo(index)}
                className="group flex size-10 shrink-0 touch-manipulation cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
                aria-label={`Go to slide ${index + 1}: ${slide.title}`}
                aria-current={activeIndex === index ? "true" : undefined}
              >
                <span
                  className={cn(
                    "h-2.5 rounded-full bg-white/45 shadow-sm transition-[width,background-color] group-hover:bg-white/75 motion-reduce:transition-none",
                    activeIndex === index ? "w-8 bg-primary" : "w-2.5",
                  )}
                />
              </button>
            ))}
          </div>
          <CarouselPrevious className="top-auto bottom-5 left-auto right-16 z-20 size-10 translate-y-0 border-white/20 bg-black/35 text-white backdrop-blur-sm hover:bg-black/55 hover:text-white disabled:opacity-40" />
          <CarouselNext className="top-auto right-5 bottom-5 z-20 size-10 translate-y-0 border-white/20 bg-black/35 text-white backdrop-blur-sm hover:bg-black/55 hover:text-white disabled:opacity-40" />
        </>
      )}

      <p className="sr-only" aria-live="polite">
        Slide {activeIndex + 1} of {slides.length}: {slides[activeIndex].title}
      </p>
    </Carousel>
  );
}
