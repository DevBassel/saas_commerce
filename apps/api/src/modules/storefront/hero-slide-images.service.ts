import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
  PayloadTooLargeException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DataSource, EntityManager, LessThanOrEqual } from 'typeorm';
import { IENV, IFiles } from '../../common/config/env.interface';
import { HERO_SLIDE_MIME_TYPES } from '../../common/storage/image-optimizer.service';
import { R2Upload } from '../../common/storage/interfaces/r2.interface';
import { R2Service } from '../../common/storage/r2.service';
import { TenantManagerService } from '../tenants/services/tenant-manager.service';
import { TenantService } from '../tenants/tenant.service';
import { TenantRef } from '../tenants/utils/tenant.utils';
import { HeroSlideImageCleanup } from './entities/hero-slide-image-cleanup.entity';
import { HeroSlide } from './entities/hero-slide.entity';

type Marker = Pick<HeroSlideImageCleanup, 'objectKey' | 'slideId'>;
const UUID = '[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}';
const OBJECT_UUID =
  '[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}';
const IMAGE_KEY = new RegExp(
  `^tenants/(tenant_[a-z0-9_]{1,56})/storefront/hero-slides/(${UUID})/${OBJECT_UUID}\\.webp$`,
);
const PUT_GRACE_MS = 60 * 60_000;
// Only this state permits a PUT. Nonnegative values count failed deletions.
const PUT_RESERVED = -1;
const afterPutGrace = () => new Date(Date.now() + PUT_GRACE_MS);

function ownsKey(tenant: TenantRef, { objectKey, slideId }: Marker): boolean {
  const match = IMAGE_KEY.exec(objectKey);
  return (
    match !== null && match[1] === tenant.schemaName && match[2] === slideId
  );
}

@Injectable()
export class HeroSlideImagesService {
  private readonly logger = new Logger(HeroSlideImagesService.name);

  constructor(
    private readonly tenantManager: TenantManagerService,
    private readonly tenantService: TenantService,
    private readonly config: ConfigService<IENV>,
    private readonly r2: R2Service,
  ) {}

  async upload(
    id: string,
    file: Express.Multer.File | undefined,
    tenant: TenantRef,
  ): Promise<HeroSlide> {
    if (
      !file ||
      !Buffer.isBuffer(file.buffer) ||
      !file.buffer.length ||
      !Number.isSafeInteger(file.size) ||
      file.size <= 0
    ) {
      throw new BadRequestException('A nonempty image file is required');
    }
    const { maxFileSize } = this.config.getOrThrow<IFiles>('files');
    if (file.size > maxFileSize || file.buffer.length > maxFileSize) {
      throw new PayloadTooLargeException(`Image exceeds ${maxFileSize} bytes`);
    }
    if (!HERO_SLIDE_MIME_TYPES.has(file.mimetype)) {
      throw new BadRequestException('Expected a JPEG, PNG, or WebP image');
    }

    const ds = await this.tenantManager.getDataSource(tenant);
    const dbSlide = await ds.manager.findOne(HeroSlide, {
      select: { id: true },
      where: { id },
    });
    if (!dbSlide) throw new NotFoundException('Hero slide not found');
    const objectKey = this.r2.buildObjectKey(
      tenant.schemaName,
      ['storefront', 'hero-slides', dbSlide.id],
      'hero.webp',
    );
    const candidate = { objectKey, slideId: dbSlide.id };
    if (!ownsKey(tenant, candidate))
      throw new Error('Invalid generated hero image key');

    // Autocommit before the first external write; a crash must leave a discoverable key.
    await ds.manager.insert(HeroSlideImageCleanup, {
      ...candidate,
      attempts: PUT_RESERVED,
      retryAt: afterPutGrace(),
    });
    let putConfirmed = false;
    try {
      const result = await ds.transaction(async (manager) => {
        const marker = await manager.findOne(HeroSlideImageCleanup, {
          where: candidate,
          lock: { mode: 'pessimistic_write' },
        });
        if (marker?.attempts !== PUT_RESERVED) {
          throw new ConflictException('Image upload reservation expired');
        }
        const slide = await this.lockSlide(manager, dbSlide.id);
        if (slide.backgroundImageKey === objectKey) {
          throw new ConflictException('Image key is already in use');
        }

        let uploaded: R2Upload;
        try {
          uploaded = await this.r2.upload(
            objectKey,
            file.buffer,
            file.mimetype,
            'hero-slide',
          );
        } catch (error: unknown) {
          // Invalid input is rejected by the optimizer before R2 receives a PUT.
          if (error instanceof BadRequestException) {
            await manager.delete(HeroSlideImageCleanup, candidate);
            return { uploadError: error };
          }
          // A rejected PUT can still land. Commit its grace before releasing the lock.
          await manager.update(HeroSlideImageCleanup, candidate, {
            attempts: 0,
            retryAt: afterPutGrace(),
          });
          this.logger.warn(
            `Hero image upload unavailable for ${tenant.schemaName}/${dbSlide.id}`,
          );
          return {
            uploadError: new ServiceUnavailableException({
              code: 'HERO_IMAGE_UPLOAD_UNAVAILABLE',
              message: 'Image storage is unavailable. Retry the upload.',
            }),
          };
        }
        if (uploaded.key !== objectKey)
          throw new Error('Unexpected uploaded hero image key');
        putConfirmed = true;
        if (
          !Number.isSafeInteger(uploaded.sizeBytes) ||
          uploaded.sizeBytes <= 0
        ) {
          throw new Error('Invalid optimized hero image size');
        }
        const displaced = await this.displace(
          manager,
          tenant,
          slide,
          uploaded.sizeBytes,
        );
        slide.backgroundImageKey = objectKey;
        slide.backgroundImage = this.r2.publicUrl(objectKey);
        slide.imageSizeBytes = uploaded.sizeBytes;
        await manager.save(HeroSlide, slide);
        await manager.delete(HeroSlideImageCleanup, candidate);
        return { slide, displaced };
      });
      if (result.uploadError) throw result.uploadError;
      if (result.displaced) await this.clean(ds, tenant, result.displaced);
      return result.slide;
    } catch (error) {
      // The commit may actually have succeeded. Never compensate from memory alone.
      if (putConfirmed) await this.clean(ds, tenant, candidate, true);
      throw error;
    }
  }

  deleteImage(id: string, tenant: TenantRef): Promise<HeroSlide> {
    return this.detach(id, tenant, false);
  }

  async remove(id: string, tenant: TenantRef): Promise<{ deleted: true }> {
    await this.detach(id, tenant, true);
    return { deleted: true };
  }

  async reconcile(tenant: TenantRef): Promise<number> {
    return this.tenantManager.withMaintenanceDataSource(tenant, async (ds) => {
      const due = await ds.manager.find(HeroSlideImageCleanup, {
        select: { objectKey: true, slideId: true },
        where: { retryAt: LessThanOrEqual(new Date()) },
        order: { retryAt: 'ASC', objectKey: 'ASC' },
        take: 50,
      });
      let cleaned = 0;
      for (const { objectKey, slideId } of due) {
        if (await this.clean(ds, tenant, { objectKey, slideId })) cleaned++;
      }
      return cleaned;
    });
  }

  private async lockSlide(
    manager: EntityManager,
    id: string,
  ): Promise<HeroSlide> {
    const slide = await manager.findOne(HeroSlide, {
      where: { id },
      lock: { mode: 'pessimistic_write' },
    });
    if (!slide) throw new NotFoundException('Hero slide not found');
    return slide;
  }

  private async detach(
    id: string,
    tenant: TenantRef,
    remove: boolean,
  ): Promise<HeroSlide> {
    const ds = await this.tenantManager.getDataSource(tenant);
    const { slide, displaced } = await ds.transaction(async (manager) => {
      const slide = await this.lockSlide(manager, id);
      const displaced = await this.displace(manager, tenant, slide, 0);
      if (remove) {
        await manager.delete(HeroSlide, { id: slide.id });
      } else {
        slide.backgroundImageKey = null;
        slide.backgroundImage = null;
        slide.imageSizeBytes = 0;
        slide.isActive = false;
        await manager.save(HeroSlide, slide);
      }
      return { slide, displaced };
    });
    if (displaced) await this.clean(ds, tenant, displaced);
    return slide;
  }

  private async displace(
    manager: EntityManager,
    tenant: TenantRef,
    slide: HeroSlide,
    newBytes: number,
  ): Promise<Marker | null> {
    const delta = newBytes - slide.imageSizeBytes;
    if (delta !== 0) {
      if (!manager.queryRunner)
        throw new Error('Missing hero image transaction');
      await this.tenantService.adjustStorageUsedBytes(
        tenant.schemaName,
        delta,
        manager.queryRunner,
      );
    }
    if (slide.backgroundImageKey === null) return null;
    const marker = { objectKey: slide.backgroundImageKey, slideId: slide.id };
    const row = { ...marker, attempts: 0, retryAt: new Date() };
    if (ownsKey(tenant, marker)) {
      await manager.upsert(HeroSlideImageCleanup, row, ['objectKey']);
    } else {
      // Retain corrupt references for inspection, without overwriting another slide's marker.
      await manager
        .createQueryBuilder()
        .insert()
        .into(HeroSlideImageCleanup)
        .values(row)
        .orIgnore()
        .execute();
    }
    return marker;
  }

  private async clean(
    ds: DataSource,
    tenant: TenantRef,
    key: Marker,
    confirmedPut = false,
  ): Promise<boolean> {
    try {
      return await ds.transaction(async (manager) => {
        const marker = await manager.findOne(HeroSlideImageCleanup, {
          where: confirmedPut
            ? key
            : { ...key, retryAt: LessThanOrEqual(new Date()) },
          lock: {
            mode: 'pessimistic_write',
            onLocked: confirmedPut ? undefined : 'skip_locked',
          },
        });
        if (!marker) return false;
        if (!confirmedPut && marker.attempts === PUT_RESERVED) {
          // Fence an abandoned writer and start a full grace AFTER its lock was released.
          await manager.update(HeroSlideImageCleanup, key, {
            attempts: 0,
            retryAt: afterPutGrace(),
          });
          return false;
        }
        try {
          if (!ownsKey(tenant, marker))
            throw new Error('Refusing non-owned hero image key');
          if (
            await manager.existsBy(HeroSlide, {
              backgroundImageKey: marker.objectKey,
            })
          ) {
            await manager.update(HeroSlideImageCleanup, key, {
              attempts: 0,
              retryAt: afterPutGrace(),
            });
            return false;
          }
          await this.r2.deleteMany([marker.objectKey]);
        } catch (error) {
          const attempts = Math.max(0, marker.attempts) + 1;
          const delay = Math.min(
            PUT_GRACE_MS,
            60_000 * 2 ** Math.min(attempts - 1, 6),
          );
          await manager.update(HeroSlideImageCleanup, key, {
            attempts,
            retryAt: new Date(Date.now() + delay),
          });
          this.logger.warn(
            `Hero image cleanup deferred for ${tenant.schemaName}/${key.slideId}: ${String(error)}`,
          );
          return false;
        }
        await manager.delete(HeroSlideImageCleanup, key);
        return true;
      });
    } catch (error) {
      this.logger.warn(
        `Hero image cleanup unavailable for ${tenant.schemaName}/${key.slideId}: ${String(error)}`,
      );
      return false;
    }
  }
}
