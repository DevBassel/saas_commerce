import { apiClient } from "./apiClient";

export interface HeroSlideButton {
  label: string;
  href: string;
  variant: "default" | "outline";
}

export interface HeroSlide {
  id: string;
  title: string;
  paragraph: string;
  backgroundImage: string;
  buttons: HeroSlideButton[];
  sortOrder: number;
}

export async function getHeroSlides(): Promise<HeroSlide[]> {
  // The API caches by tenant and feed revision. A second cache in Next would
  // keep serving deactivated or reordered slides after a dashboard update.
  const { data } = await apiClient.get<{ data: HeroSlide[] }>(
    "/storefront/hero-slides",
    { timeout: 15_000 },
  );
  return data.data;
}
