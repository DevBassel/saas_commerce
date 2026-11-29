import {
  Injectable,
  Logger,
  OnApplicationBootstrap,
  OnModuleDestroy,
} from '@nestjs/common';
import { TenantService } from '../tenants/tenant.service';
import { HeroSlideImagesService } from './hero-slide-images.service';

@Injectable()
export class HeroSlideImageCleanupWorker
  implements OnApplicationBootstrap, OnModuleDestroy
{
  private readonly logger = new Logger(HeroSlideImageCleanupWorker.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;

  constructor(
    private readonly tenants: TenantService,
    private readonly images: HeroSlideImagesService,
  ) {}

  onApplicationBootstrap(): void {
    if (process.env.SEED_CLI === 'true') return;
    this.timer = setInterval(() => void this.reconcile(), 5 * 60_000);
    this.timer.unref();
  }

  onModuleDestroy(): void {
    if (this.timer) clearInterval(this.timer);
  }

  async reconcile(): Promise<void> {
    if (this.running) return;
    this.running = true;
    try {
      // Inactive stores can still own pending objects. Skip incomplete schemas only.
      for (const tenant of await this.tenants.findProvisionedSchemas()) {
        try {
          await this.images.reconcile(tenant);
        } catch (error) {
          this.logger.error(
            `Image cleanup failed for ${tenant.schemaName}`,
            error instanceof Error ? error.stack : undefined,
          );
        }
      }
    } catch (error) {
      this.logger.error(
        'Could not list tenants for image cleanup',
        error instanceof Error ? error.stack : undefined,
      );
    } finally {
      this.running = false;
    }
  }
}
