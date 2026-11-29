import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MulterModule } from '@nestjs/platform-express';
import { IENV } from '../../common/config/env.interface';
import { CategoriesModule } from '../categories/categories.module';
import { TenantModule } from '../tenants/tenant.module';
import { HeroSlideImageCleanupWorker } from './hero-slide-image-cleanup.worker';
import { HeroSlideImagesService } from './hero-slide-images.service';
import { HeroSlidesService } from './hero-slides.service';
import { ManageHeroSlidesController } from './manage-hero-slides.controller';
import { PublicHeroSlidesController } from './public-hero-slides.controller';
import { StorefrontController } from './storefront.controller';

@Module({
  imports: [
    CategoriesModule,
    TenantModule,
    MulterModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<IENV>) => ({
        limits: {
          fileSize: config.getOrThrow<IENV['files']>('files').maxFileSize,
          files: 1,
          fields: 1,
          fieldSize: 64,
          parts: 3,
        },
      }),
    }),
  ],
  controllers: [
    StorefrontController,
    ManageHeroSlidesController,
    PublicHeroSlidesController,
  ],
  providers: [
    HeroSlidesService,
    HeroSlideImagesService,
    HeroSlideImageCleanupWorker,
  ],
})
export class StorefrontModule {}
