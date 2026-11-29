import { randomUUID } from 'node:crypto';
import { setTimeout as delay } from 'node:timers/promises';
import { DeleteObjectsCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import { DataSource, In } from 'typeorm';
import { PostgresQueryRunner } from 'typeorm/driver/postgres/PostgresQueryRunner';
import { IENV } from 'src/common/config/env.interface';
import { R2ImageOptimizerService } from 'src/common/storage/image-optimizer.service';
import { R2Service } from 'src/common/storage/r2.service';
import { buildPlatformDataSourceOptions } from 'src/database/data-source-options';
import { tenantStorage } from 'src/modules/auth/tenant-context';
import { Tenant } from 'src/modules/tenants/entities/tenant.entity';
import { TenantManagerService } from 'src/modules/tenants/services/tenant-manager.service';
import { TenantMigrationService } from 'src/modules/tenants/services/tenant-migration.service';
import { TenantProvisionerService } from 'src/modules/tenants/services/tenant-provisioner.service';
import { TenantService } from 'src/modules/tenants/tenant.service';
import { HeroSlideImageCleanup } from '../../entities/hero-slide-image-cleanup.entity';
import { HeroSlide, HeroSlideButton } from '../../entities/hero-slide.entity';
import { HeroSlideImagesService } from '../../hero-slide-images.service';
import { HeroSlidesService } from '../../hero-slides.service';

const mockSend = jest.fn<Promise<object>, [unknown]>();
jest.mock('@aws-sdk/client-s3', () => ({
  ...jest.requireActual<typeof import('@aws-sdk/client-s3')>(
    '@aws-sdk/client-s3',
  ),
  S3Client: class {
    send = mockSend;
    destroy = jest.fn();
  },
}));

const databaseUrl = process.env.HERO_SLIDES_TEST_DATABASE_URL;
const describePostgres = databaseUrl ? describe : describe.skip;
const limit = 4096;
const epoch = new Date(0);
const inTenant = <T>(tenant: Tenant, run: () => T) =>
  tenantStorage.run({ tenant, tenantSchema: tenant.schemaName }, run);

async function png(width: number): Promise<Express.Multer.File> {
  const buffer = await sharp({
    create: { width, height: width, channels: 3, background: '#884422' },
  })
    .png()
    .toBuffer();
  return {
    buffer,
    size: buffer.length,
    mimetype: 'image/png',
    originalname: 'browser.png',
  } as Express.Multer.File;
}

describePostgres('hero slide lifecycle (isolated PostgreSQL)', () => {
  const scratch = `hero_lifecycle_${randomUUID().replaceAll('-', '')}`;
  let created = false;
  let admin: DataSource, platform: DataSource, aDb: DataSource, bDb: DataSource;
  let manager: TenantManagerService, registry: TenantService, r2: R2Service;
  let slides: HeroSlidesService, images: HeroSlideImagesService;
  let a: Tenant,
    b: Tenant,
    small: Express.Multer.File,
    large: Express.Multer.File;
  const objects = new Map<string, Buffer>();
  const puts: string[] = [],
    deletes: string[] = [];
  const refuseDelete = new Set<string>();
  let afterPut: (() => Promise<void>) | undefined;
  const rows = () => aDb.getRepository(HeroSlide);
  const queue = () => aDb.getRepository(HeroSlideImageCleanup);
  const usage = async (tenant = a) =>
    BigInt((await registry.findById(tenant.id)).storageUsedBytes);
  const create = (title: string) =>
    slides.create({ title, paragraph: 'Hero copy' });

  async function waitForBlockedTransaction() {
    const deadline = Date.now() + 4000;
    for (;;) {
      const [{ blocked }] = await platform.query<Array<{ blocked: boolean }>>(
        'SELECT EXISTS (SELECT FROM pg_stat_activity WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0) AS blocked',
      );
      if (blocked) return;
      if (Date.now() >= deadline)
        throw new Error('Expected a blocked transaction');
      await delay(10);
    }
  }

  beforeAll(async () => {
    if (!databaseUrl || !URL.canParse(databaseUrl))
      throw new Error('Invalid HERO_SLIDES_TEST_DATABASE_URL');
    const url = new URL(databaseUrl);
    if (
      !['postgres:', 'postgresql:'].includes(url.protocol) ||
      !url.hostname ||
      !url.username ||
      !url.password ||
      url.pathname.length < 2
    ) {
      throw new Error(
        'Test URL must explicitly identify a PostgreSQL host, user, password and maintenance database',
      );
    }
    const connection = {
      host: url.hostname.replace(/^\[|\]$/g, ''),
      port: Number(url.port || 5432),
      username: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      ssl: ['require', 'verify-ca', 'verify-full'].includes(
        url.searchParams.get('sslmode') ?? '',
      ),
    };
    admin = new DataSource({
      type: 'postgres',
      ...connection,
      database: decodeURIComponent(url.pathname.slice(1)),
    });
    await admin.initialize();
    await admin.query(`CREATE DATABASE "${scratch}" TEMPLATE template0`);
    created = true;
    const config = new ConfigService<IENV>({
      db: {
        ...connection,
        name: scratch,
        synchronize: false,
        syncTenants: false,
        logging: false,
        tenantPoolSize: 5,
        tenantStorageCapacityBytes: limit,
        tenantDbCapacityBytes: limit,
        statementTimeoutMs: 10_000,
      },
      files: { maxFileSize: limit, maxProductImages: 5 },
      r2: {
        accountId: 'test',
        accessKeyId: 'test',
        secretAccessKey: 'test',
        bucket: 'test',
        publicUrl: 'https://cdn.example.test',
      },
    } satisfies Pick<IENV, 'db' | 'files' | 'r2'>);
    platform = new DataSource(buildPlatformDataSourceOptions(config));
    await platform.initialize();
    await platform.runMigrations();
    manager = new TenantManagerService(config);
    const migrations = new TenantMigrationService(manager, platform);
    registry = new TenantService(
      platform.getRepository(Tenant),
      manager,
      platform,
      config,
      migrations,
    );
    const provisioner = new TenantProvisionerService(manager, migrations);
    a = await registry.create({ name: 'Alpha', slug: 'hero-a' });
    b = await registry.create({ name: 'Beta', slug: 'hero-b' });
    aDb = await provisioner.provision(a);
    bDb = await provisioner.provision(b);
    r2 = new R2Service(config, new R2ImageOptimizerService());
    images = new HeroSlideImagesService(manager, registry, config, r2);
    slides = new HeroSlidesService(manager, images);
    [small, large] = await Promise.all([png(8), png(160)]);

    mockSend.mockImplementation(async (command) => {
      if (command instanceof PutObjectCommand) {
        const { Key, Body, ContentType } = command.input;
        if (
          !Key ||
          !Buffer.isBuffer(Body) ||
          ContentType !== 'image/webp' ||
          puts.includes(Key)
        )
          throw new Error('Invalid or reused PUT key/body');
        puts.push(Key);
        objects.set(Key, Body);
        await afterPut?.();
        return {};
      }
      if (command instanceof DeleteObjectsCommand) {
        for (const { Key } of command.input.Delete?.Objects ?? []) {
          if (!Key) throw new Error('Missing DELETE key');
          deletes.push(Key);
          if (refuseDelete.has(Key))
            return { Errors: [{ Key, Code: 'ServiceUnavailable' }] };
          objects.delete(Key);
        }
        return {};
      }
      throw new Error('Unexpected R2 command');
    });
  }, 90_000);

  afterAll(async () => {
    try {
      try {
        await manager?.onModuleDestroy();
      } finally {
        if (platform?.isInitialized) await platform.destroy();
      }
    } finally {
      try {
        if (created)
          await admin.query(`DROP DATABASE "${scratch}" WITH (FORCE)`);
      } finally {
        r2?.onModuleDestroy();
        if (admin?.isInitialized) await admin.destroy();
      }
    }
  }, 30_000);

  beforeEach(async () => {
    for (const ds of [aDb, bDb]) {
      await ds.getRepository(HeroSlideImageCleanup).clear();
      await ds.getRepository(HeroSlide).clear();
    }
    await platform
      .getRepository(Tenant)
      .update(
        { id: In([a.id, b.id]) },
        { storageUsedBytes: 0n, storageCapacityBytes: BigInt(limit) },
      );
    objects.clear();
    refuseDelete.clear();
    puts.length = deletes.length = 0;
    afterPut = undefined;
  });

  it('provisions migrated, empty tenant feeds and refuses a missing ALS context', async () => {
    await expect(slides.findAll()).rejects.toMatchObject({ status: 403 });
    await expect(slides.findActive()).rejects.toMatchObject({ status: 403 });
    await expect(create('Unscoped')).rejects.toMatchObject({ status: 403 });
    for (const [tenant, ds] of [
      [a, aDb],
      [b, bDb],
    ] as const) {
      expect(await ds.showMigrations()).toBe(false);
      await inTenant(tenant, async () => {
        expect(await slides.findAll()).toEqual([]);
        expect(await slides.findActive()).toEqual({ data: [] });
        await expect(slides.findOne(randomUUID())).rejects.toMatchObject({
          status: 404,
        });
      });
    }
    expect(await inTenant(a, () => slides.reorder([]))).toEqual([]);
    const draft = await inTenant(a, () => create('Committed'));
    expect(await inTenant(a, () => slides.findAll())).toEqual([draft]);
    expect(await inTenant(b, () => slides.findAll())).toEqual([]);
  });

  it('edits buttons, returns exact active-only projections, and reorders only full permutations', () =>
    inTenant(a, async () => {
      const first = await create('First'),
        second = await create('Second');
      const draft = await slides.create({
        title: 'Draft',
        paragraph: 'Not public',
        sortOrder: 8,
      });
      const tied = [first.id, second.id].sort();
      expect((await slides.findAll()).map((s) => s.id)).toEqual([
        ...tied,
        draft.id,
      ]);
      expect(first).toMatchObject({
        buttons: [],
        sortOrder: 0,
        isActive: false,
        backgroundImage: null,
      });
      const buttons: HeroSlideButton[] = [
        { label: 'Shop', href: '/products', variant: 'default' },
        { label: 'More', href: '/about', variant: 'outline' },
      ];
      await slides.update(first.id, {
        title: 'Edited',
        paragraph: 'New copy',
        buttons,
      });
      expect((await slides.findOne(first.id)).buttons).toEqual(buttons);
      expect(() => slides.update(first.id, {})).toThrow('at least one');
      await expect(slides.setStatus(first.id, true)).rejects.toMatchObject({
        status: 409,
        response: { code: 'HERO_SLIDE_IMAGE_REQUIRED' },
      });
      const one = await slides.uploadImage(first.id, small),
        two = await slides.uploadImage(second.id, small);
      for (const id of [first.id, second.id]) await slides.setStatus(id, true);
      expect((await slides.findActive()).data.map((s) => s.id)).toEqual(tied);
      const order = [second.id, draft.id, first.id];
      const ordered = await slides.reorder(order);
      expect(ordered.map((s) => [s.id, s.sortOrder])).toEqual(
        order.map((id, i) => [id, i]),
      );
      expect(await slides.reorder(order)).toEqual(ordered);
      expect(await slides.findActive()).toEqual({
        data: [
          {
            id: second.id,
            title: 'Second',
            paragraph: 'Hero copy',
            backgroundImage: two.backgroundImage,
            buttons: [],
            sortOrder: 0,
          },
          {
            id: first.id,
            title: 'Edited',
            paragraph: 'New copy',
            backgroundImage: one.backgroundImage,
            buttons,
            sortOrder: 2,
          },
        ],
      });
      const foreign = await inTenant(b, () => create('Beta only'));
      for (const invalid of [
        [],
        order.slice(1),
        [first.id, second.id, first.id],
        [draft.id, second.id, foreign.id],
      ]) {
        await expect(slides.reorder(invalid)).rejects.toMatchObject({
          status: 400,
        });
      }
      expect(await slides.findAll()).toEqual(ordered);
      await slides.setStatus(second.id, false);
      expect((await slides.findActive()).data.map((s) => s.id)).toEqual([
        first.id,
      ]);
      expect((await slides.update(first.id, { buttons: [] })).buttons).toEqual(
        [],
      );
    }));

  it.each([0, 2])(
    'rejects a stale reorder of %i slides when a concurrent insert commits',
    (count) =>
      inTenant(a, async () => {
        const ids: string[] = [];
        for (let i = 0; i < count; i++)
          ids.unshift((await create(`Slide ${i}`)).id);
        let reorder!: Promise<PromiseSettledResult<unknown>[]>;
        await aDb.transaction(async (manager) => {
          await manager.insert(HeroSlide, {
            title: 'Concurrent',
            paragraph: 'Body',
          });
          reorder = Promise.allSettled([slides.reorder(ids)]);
          await waitForBlockedTransaction();
        });
        expect(await reorder).toMatchObject([
          { status: 'rejected', reason: { status: 400 } },
        ]);
        expect(
          (await slides.findAll()).map(({ sortOrder }) => sortOrder),
        ).toEqual(Array<number>(count + 1).fill(0));
      }),
  );

  it('accounts for optimized net bytes through attach, replacement, detach and slide deletion', () =>
    inTenant(a, async () => {
      const { id } = await create('Images');
      const attached = await slides.uploadImage(id, small);
      const [oldKey] = puts;
      expect(attached).toMatchObject({
        isActive: false,
        backgroundImage: r2.publicUrl(oldKey),
      });
      expect(attached).not.toHaveProperty('backgroundImageKey');
      const initialBytes = objects.get(oldKey)!.length;
      expect(await usage()).toBe(BigInt(initialBytes));
      await slides.setStatus(id, true);
      const replacement = await slides.uploadImage(id, large);
      const newKey = puts[1];
      const stored = objects.get(newKey)!.length;
      expect(stored).toBeGreaterThan(initialBytes);
      expect(stored).not.toBe(large.size);
      expect(replacement).toMatchObject({
        isActive: true,
        backgroundImage: r2.publicUrl(newKey),
      });
      expect([...objects.keys()]).toEqual([newKey]);
      expect(await rows().findOneByOrFail({ id })).toMatchObject({
        backgroundImageKey: newKey,
        imageSizeBytes: stored,
      });
      expect(await usage()).toBe(BigInt(stored));
      await registry.setStorageCapacity(a.id, BigInt(stored));
      await slides.uploadImage(id, large); // A zero-delta replacement is valid at capacity.
      expect(await usage()).toBe(BigInt(stored));
      expect(await slides.deleteImage(id)).toMatchObject({
        isActive: false,
        backgroundImage: null,
      });
      expect(await slides.findActive()).toEqual({ data: [] });
      expect(await rows().findOneByOrFail({ id })).toMatchObject({
        backgroundImageKey: null,
        imageSizeBytes: 0,
      });
      expect(await usage()).toBe(0n);
      await slides.uploadImage(id, small);
      expect(await slides.remove(id)).toEqual({ deleted: true });
      await expect(slides.findOne(id)).rejects.toMatchObject({ status: 404 });
      expect(objects.size).toBe(0);
      expect(await queue().count()).toBe(0);
      expect(await usage()).toBe(0n);
    }));

  it('rejects missing, oversized and unsupported input or a nonexistent slide before PUT', () =>
    inTenant(a, async () => {
      const { id } = await create('Validation');
      for (const [file, status] of [
        [undefined, 400],
        [{ ...small, buffer: Buffer.alloc(0) }, 400],
        [{ ...small, size: limit + 1 }, 413],
        [{ ...small, size: 1, buffer: Buffer.alloc(limit + 1) }, 413],
        [{ ...small, mimetype: 'image/svg+xml' }, 400],
        [{ ...small, mimetype: 'image/jpeg' }, 400],
      ] as const) {
        await expect(slides.uploadImage(id, file)).rejects.toMatchObject({
          status,
        });
      }
      await expect(
        slides.uploadImage(randomUUID(), small),
      ).rejects.toMatchObject({ status: 404 });
      expect(puts).toEqual([]);
      expect(await queue().count()).toBe(0);
    }));

  it('immediately compensates confirmed PUTs on quota rejection and rolls back quota on a later SQL failure', () =>
    inTenant(a, async () => {
      const { id } = await create('Rollback');
      const original = await slides.uploadImage(id, small);
      const [key] = puts;
      const charged = await usage();
      await registry.setStorageCapacity(a.id, charged);
      await expect(slides.uploadImage(id, large)).rejects.toThrow(
        'Storage capacity exceeded',
      );
      await registry.setStorageCapacity(a.id, BigInt(limit));
      // NOT VALID leaves the original row intact but rejects the attach after quota adjustment.
      await aDb.query(
        'ALTER TABLE tenant_hero_a.hero_slides ADD CONSTRAINT test_reject_attach CHECK (background_image_key IS NULL) NOT VALID',
      );
      try {
        await expect(slides.uploadImage(id, large)).rejects.toMatchObject({
          driverError: { code: '23514', constraint: 'test_reject_attach' },
        });
      } finally {
        await aDb.query(
          'ALTER TABLE tenant_hero_a.hero_slides DROP CONSTRAINT test_reject_attach',
        );
      }
      expect(puts).toHaveLength(3);
      expect(deletes).toEqual(puts.slice(1));
      expect([...objects.keys()]).toEqual([key]);
      expect(await slides.findOne(id)).toEqual(original);
      expect(await usage()).toBe(charged);
      expect(await queue().count()).toBe(0);
    }));

  it('returns 503 on a lost PUT acknowledgement and honors the grace marker before cleanup', () =>
    inTenant(a, async () => {
      const { id } = await create('Uncertain PUT');
      afterPut = () => Promise.reject(new Error('lost PUT acknowledgement'));
      await expect(slides.uploadImage(id, small)).rejects.toMatchObject({
        status: 503,
        response: { code: 'HERO_IMAGE_UPLOAD_UNAVAILABLE' },
      });
      const [key] = puts;
      const marker = await queue().findOneByOrFail({
        objectKey: key,
        slideId: id,
      });
      expect(marker.retryAt.getTime()).toBeGreaterThan(
        Date.now() + 55 * 60_000,
      );
      expect(await images.reconcile(a)).toBe(0);
      expect(deletes).toEqual([]);
      expect(objects.has(key)).toBe(true);
      expect((await slides.findOne(id)).backgroundImage).toBeNull();
      expect(await usage()).toBe(0n);
      await queue().update(key, { retryAt: epoch });
      expect(await images.reconcile(a)).toBe(1);
      expect(await images.reconcile(a)).toBe(0);
      expect(objects.size).toBe(0);
    }));

  it('does not compensate a committed attachment when the COMMIT acknowledgement is lost', () =>
    inTenant(a, async () => {
      const { id } = await create('Lost COMMIT acknowledgement');
      // eslint-disable-next-line @typescript-eslint/unbound-method -- The spy calls the real method on its original runner.
      const commit = PostgresQueryRunner.prototype.commitTransaction;
      const acknowledgement = jest
        .spyOn(PostgresQueryRunner.prototype, 'commitTransaction')
        .mockImplementationOnce(async function (this: PostgresQueryRunner) {
          await commit.call(this);
          throw new Error('Lost COMMIT acknowledgement');
        });
      try {
        await expect(slides.uploadImage(id, small)).rejects.toThrow(
          'Lost COMMIT acknowledgement',
        );
      } finally {
        acknowledgement.mockRestore();
      }
      const [key] = puts;
      expect((await slides.findOne(id)).backgroundImage).toBe(
        r2.publicUrl(key),
      );
      expect(await usage()).toBe(BigInt(objects.get(key)!.length));
      expect(await queue().count()).toBe(0);
      expect(deletes).toEqual([]);
    }));

  it('commits detach on DELETE outage, backs off, and counts only retired unreferenced keys', () =>
    inTenant(a, async () => {
      const { id } = await create('Retry DELETE');
      await slides.uploadImage(id, small);
      const [old] = puts;
      refuseDelete.add(old);
      expect(await slides.deleteImage(id)).toMatchObject({
        backgroundImage: null,
        isActive: false,
      });
      expect(await usage()).toBe(0n);
      const first = await queue().findOneByOrFail({ objectKey: old });
      expect(first.attempts).toBe(1);
      expect(first.retryAt.getTime()).toBeGreaterThan(Date.now() + 50_000);
      expect(await images.reconcile(a)).toBe(0);
      expect(deletes).toEqual([old]);
      await queue().update(old, { retryAt: epoch });
      expect(await images.reconcile(a)).toBe(0);
      const second = await queue().findOneByOrFail({ objectKey: old });
      expect(second.attempts).toBe(2);
      expect(second.retryAt.getTime()).toBeGreaterThan(first.retryAt.getTime());
      expect(objects.has(old)).toBe(true);
      refuseDelete.clear();
      await slides.uploadImage(id, small);
      const live = puts[1];
      await queue().insert({ objectKey: live, slideId: id, retryAt: epoch });
      await queue().update(old, { retryAt: epoch });
      expect(await images.reconcile(a)).toBe(1);
      expect([...objects.keys()]).toEqual([live]);
      expect(deletes).not.toContain(live);
      expect(await queue().countBy({ objectKey: old })).toBe(0);
    }));

  it('isolates identical slide IDs and never submits a forged cross-tenant key for deletion', async () => {
    const { id } = await inTenant(a, () => create('Alpha'));
    await bDb
      .getRepository(HeroSlide)
      .insert({ id, title: 'Beta', paragraph: 'Beta' });
    await inTenant(b, () => slides.uploadImage(id, small));
    await inTenant(b, () => slides.setStatus(id, true));
    const [foreign] = puts;
    const bytes = objects.get(foreign)!.length;
    await rows().update(
      { id },
      {
        backgroundImageKey: foreign,
        backgroundImage: r2.publicUrl(foreign),
        imageSizeBytes: bytes,
      },
    );
    await registry.adjustStorageUsedBytes(a.schemaName, bytes);
    await inTenant(a, async () => {
      expect((await slides.findOne(id)).title).toBe('Alpha');
      expect(await slides.findActive()).toEqual({ data: [] });
      await slides.remove(id);
    });
    await queue().update(foreign, { retryAt: epoch });
    expect(await images.reconcile(a)).toBe(0);
    expect(deletes).toEqual([]);
    expect(objects.has(foreign)).toBe(true);
    expect(await usage(a)).toBe(0n);
    expect(await usage(b)).toBe(BigInt(bytes));
    expect((await inTenant(b, () => slides.findActive())).data).toMatchObject([
      { id, title: 'Beta', backgroundImage: r2.publicUrl(foreign) },
    ]);
  });

  it(
    'serializes a replacement and concurrent removal on separate PostgreSQL connections',
    () =>
      inTenant(a, async () => {
        const { id } = await create('Concurrent');
        await slides.uploadImage(id, small);
        let entered!: () => void, release!: () => void;
        const atPut = new Promise<void>((resolve) => {
          entered = resolve;
        });
        const hold = new Promise<void>((resolve) => {
          release = resolve;
        });
        afterPut = () => {
          entered();
          return hold;
        };
        const replacement = slides.uploadImage(id, large);
        let removal:
          Promise<PromiseSettledResult<{ deleted: true }>[]> | undefined;
        try {
          await Promise.race([
            atPut,
            replacement.then(() => {
              throw new Error('Replacement missed PUT gate');
            }),
          ]);
          const { objectKey } = await queue().findOneByOrFail({ slideId: id });
          expect(objectKey).toBe(puts[1]); // Independently visible, but locked until attach commits.
          await expect(
            platform.query(
              'SELECT FROM tenant_hero_a.hero_slide_image_cleanup WHERE object_key = $1 FOR UPDATE NOWAIT',
              [objectKey],
            ),
          ).rejects.toMatchObject({ driverError: { code: '55P03' } });
          removal = Promise.allSettled([slides.remove(id)]);
          await waitForBlockedTransaction();
        } finally {
          release();
          await Promise.allSettled([replacement, removal]);
        }
        await expect(replacement).resolves.toMatchObject({ id });
        await expect(removal).resolves.toEqual([
          { status: 'fulfilled', value: { deleted: true } },
        ]);
        expect(await rows().count()).toBe(0);
        expect(await queue().count()).toBe(0);
        expect(objects.size).toBe(0);
        expect(await usage()).toBe(0n);
      }),
    15_000,
  );
});
