export type HeroSlideButton = {
  label: string;
  href: string;
  variant: "default" | "outline";
};

export type HeroSlideContent = {
  title: string;
  paragraph: string;
  buttons: HeroSlideButton[];
};

export type HeroSlide = HeroSlideContent & {
  id: string;
  backgroundImage: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};
