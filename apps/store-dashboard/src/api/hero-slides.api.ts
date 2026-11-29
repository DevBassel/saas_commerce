import type { AxiosProgressEvent } from "axios";

import type { HeroSlide, HeroSlideContent } from "@/types/hero-slide";
import { apiClient } from "./client";

export const HERO_SLIDES_RESOURCE = "store/hero-slides";

// Refine's data provider handles the unpaginated list and UUID detail reads.
export const heroSlidesApi = {
  async create(content: HeroSlideContent, sortOrder: number) {
    return (await apiClient.post<HeroSlide>(HERO_SLIDES_RESOURCE, { ...content, sortOrder })).data;
  },
  async update(id: string, changes: Partial<HeroSlideContent>) {
    return (await apiClient.patch<HeroSlide>(`${HERO_SLIDES_RESOURCE}/${id}`, changes)).data;
  },
  async uploadImage(id: string, file: File, onUploadProgress: (event: AxiosProgressEvent) => void) {
    const body = new FormData();
    body.append("slideId", id);
    body.append("file", file);
    return (
      await apiClient.post<HeroSlide>(`${HERO_SLIDES_RESOURCE}/upload-image`, body, {
        onUploadProgress,
      })
    ).data;
  },
  async reorder(slideIds: string[]) {
    return (await apiClient.patch<HeroSlide[]>(`${HERO_SLIDES_RESOURCE}/reorder`, { slideIds }))
      .data;
  },
  async setStatus(id: string, isActive: boolean) {
    return (await apiClient.patch<HeroSlide>(`${HERO_SLIDES_RESOURCE}/${id}/status`, { isActive }))
      .data;
  },
  async removeImage(id: string) {
    return (await apiClient.delete<HeroSlide>(`${HERO_SLIDES_RESOURCE}/${id}/image`)).data;
  },
  async remove(id: string) {
    return (await apiClient.delete<{ deleted: true }>(`${HERO_SLIDES_RESOURCE}/${id}`)).data;
  },
};
