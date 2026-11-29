import { getHeroSlides } from "@/api/heroSlidesApi";
import ApiErrorFallback from "@/components/ApiErrorFallback";
import { HeroCarousel } from "./HeroCarousel";

export async function HeroSection({
  tenantParam,
}: {
  tenantParam: string | null;
}) {
  const slides = await getHeroSlides().catch(() => null);
  if (!slides) {
    return (
      <ApiErrorFallback compact title="Couldn't load featured promotions" />
    );
  }
  if (!slides.length) return null;
  return <HeroCarousel slides={slides} tenantParam={tenantParam} />;
}

export function HeroSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading featured promotions"
      aria-busy="true"
      className="overflow-hidden rounded-3xl border border-border/80 bg-card shadow-sm dark:shadow-none"
    >
      <div className="h-[80dvh] animate-pulse bg-muted motion-reduce:animate-none" />
    </div>
  );
}
