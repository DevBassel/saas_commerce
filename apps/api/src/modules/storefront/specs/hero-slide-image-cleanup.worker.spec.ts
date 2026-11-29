import { Logger } from '@nestjs/common';
import { TenantService } from '../../tenants/tenant.service';
import { HeroSlideImageCleanupWorker } from '../hero-slide-image-cleanup.worker';
import { HeroSlideImagesService } from '../hero-slide-images.service';

describe('HeroSlideImageCleanupWorker', () => {
  it('continues with other tenants after one tenant fails and does not overlap sweeps', async () => {
    const schemas = [{ schemaName: 'tenant_a' }, { schemaName: 'tenant_b' }];
    const list = jest.fn().mockResolvedValue(schemas);
    const reconcile = jest
      .fn()
      .mockRejectedValueOnce(new Error('tenant unavailable'))
      .mockResolvedValue(1);
    const log = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
    try {
      const worker = new HeroSlideImageCleanupWorker(
        { findProvisionedSchemas: list } as unknown as TenantService,
        { reconcile } as unknown as HeroSlideImagesService,
      );
      await Promise.all([worker.reconcile(), worker.reconcile()]);
      expect(list).toHaveBeenCalledTimes(1);
      expect(reconcile.mock.calls).toEqual(schemas.map((tenant) => [tenant]));
      expect(log).toHaveBeenCalledTimes(1);
    } finally {
      log.mockRestore();
    }
  });
});
