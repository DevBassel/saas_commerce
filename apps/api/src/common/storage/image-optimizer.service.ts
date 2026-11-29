import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import sharp from 'sharp';

const MAX_OUTPUT_BYTES = 500 * 1024;
const MAX_INPUT_PIXELS = 40_000_000;
const MIN_DIMENSION = 320;
export const HERO_SLIDE_MIME_TYPES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const QUALITY_LEVELS = [84, 78, 72, 66, 60];
const SCALE_LEVELS = [1, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4];

interface ImagePreset {
  maxWidth: number;
  maxHeight: number;
}

export interface OptimizedImage {
  body: Buffer;
  contentType: string;
  extension: string;
  optimized: boolean;
}

@Injectable()
export class R2ImageOptimizerService {
  private readonly logger = new Logger(R2ImageOptimizerService.name);

  private readonly presets: Record<string, ImagePreset> = {
    product: {
      maxWidth: 2000,
      maxHeight: 2000,
    },
    category: {
      maxWidth: 1600,
      maxHeight: 1600,
    },
    banner: {
      maxWidth: 1920,
      maxHeight: 1080,
    },
    logo: {
      maxWidth: 800,
      maxHeight: 800,
    },
    default: {
      maxWidth: 1600,
      maxHeight: 1600,
    },
  };

  async optimize(
    key: string,
    body: Buffer,
    contentType: string,
    mode?: 'hero-slide',
  ): Promise<OptimizedImage> {
    const heroSlide = mode === 'hero-slide';
    if (heroSlide && !HERO_SLIDE_MIME_TYPES.has(contentType)) {
      throw new BadRequestException(
        'Hero slides require a JPEG, PNG, or WebP image',
      );
    }
    if (!heroSlide && !contentType.toLowerCase().startsWith('image/')) {
      return {
        body,
        contentType,
        extension: this.getExtension(key),
        optimized: false,
      };
    }

    if (!body?.length) throw new BadRequestException('Image cannot be empty');

    try {
      const image = sharp(body, {
        failOn: 'error',
        limitInputPixels: MAX_INPUT_PIXELS,
        animated: true,
      });

      const metadata = await image.metadata();

      if (!metadata.width || !metadata.height || !metadata.format)
        throw new BadRequestException('Invalid image dimensions');

      if (heroSlide) {
        if (`image/${metadata.format}` !== contentType) {
          throw new BadRequestException(
            'Image content does not match the declared MIME type',
          );
        }
        if (
          !Number.isSafeInteger(metadata.width) ||
          !Number.isSafeInteger(metadata.height) ||
          metadata.width < 1 ||
          metadata.height < 1 ||
          metadata.width * metadata.height > MAX_INPUT_PIXELS
        ) {
          throw new BadRequestException('Invalid hero slide image dimensions');
        }
        if (
          (metadata.pages ?? 1) !== 1 ||
          (metadata.format === 'png' && this.isAnimatedPng(body))
        ) {
          throw new BadRequestException(
            'Hero slides require a single-frame image',
          );
        }
      } else if (metadata.format === 'svg') {
        // Preserve vector graphics for callers that do not require a raster image.
        return {
          body,
          contentType: 'image/svg+xml',
          extension: 'svg',
          optimized: false,
        };
      } else if ((metadata.pages ?? 1) > 1) {
        // Preserve the animation instead of converting only its first frame.
        return {
          body,
          contentType,
          extension: this.getExtension(key),
          optimized: false,
        };
      }

      const preset = heroSlide ? this.presets.banner : this.getPreset(key);
      const { width: originalWidth, height: originalHeight } = heroSlide
        ? metadata.autoOrient
        : metadata;

      const maxScale = Math.min(
        1,
        preset.maxWidth / originalWidth,
        preset.maxHeight / originalHeight,
      );

      for (const scale of SCALE_LEVELS) {
        const effectiveScale = maxScale * scale;

        const width = Math.max(1, Math.round(originalWidth * effectiveScale));

        const height = Math.max(1, Math.round(originalHeight * effectiveScale));

        // Avoid excessive degradation for small images.
        if (scale < 1 && Math.max(width, height) < MIN_DIMENSION) {
          break;
        }

        for (const quality of QUALITY_LEVELS) {
          const output = await sharp(body, {
            failOn: 'error',
            limitInputPixels: MAX_INPUT_PIXELS,
          })
            .rotate()
            .resize({
              width,
              height,
              fit: 'inside',
              withoutEnlargement: true,
            })
            .webp({
              quality,
              effort: 5,
              smartSubsample: true,
            })
            .toBuffer();

          if (output.length <= MAX_OUTPUT_BYTES) {
            this.logger.debug(
              `Optimized ${key}: ${body.length} -> ${output.length} bytes`,
            );

            return {
              body: output,
              contentType: 'image/webp',
              extension: 'webp',
              optimized: true,
            };
          }
        }
      }

      throw new BadRequestException(
        'Unable to optimize image below 500 KB without excessive quality loss. Please upload a smaller image.',
      );
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      this.logger.warn(`Image optimization failed: ${String(error)}`);

      throw new BadRequestException('Invalid or unsupported image file');
    }
  }

  private isAnimatedPng(body: Buffer): boolean {
    // Sharp does not report APNG pages. The acTL frame count precedes the first IDAT.
    for (let offset = 8; offset + 12 <= body.length;) {
      const length = body.readUInt32BE(offset);
      if (offset + 12 + length > body.length) {
        throw new BadRequestException('Invalid PNG chunk length');
      }
      const type = body.toString('latin1', offset + 4, offset + 8);
      if (type === 'IDAT') break;
      if (type === 'acTL') {
        return length !== 8 || body.readUInt32BE(offset + 8) !== 1;
      }
      offset += length + 12;
    }
    return false;
  }

  private getPreset(key: string): ImagePreset {
    const folder = key
      .split('/')
      .filter(Boolean)
      .slice(-2, -1)[0]
      ?.toLowerCase();

    if (!folder) return this.presets.default;

    if (/products?/.test(folder)) return this.presets.product;

    if (/categories?/.test(folder)) return this.presets.category;

    if (/banners?/.test(folder)) return this.presets.banner;

    if (/logos?/.test(folder)) return this.presets.logo;

    return this.presets.default;
  }

  private getExtension(key: string): string {
    const filename = key.split('/').pop() ?? '';
    const extension = filename.split('.').pop() ?? '';

    return extension.toLowerCase() || 'bin';
  }
}
