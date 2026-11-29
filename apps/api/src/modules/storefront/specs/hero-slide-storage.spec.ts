import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import type { IENV } from '../../../common/config/env.interface';
import { R2ImageOptimizerService } from '../../../common/storage/image-optimizer.service';
import { R2Service } from '../../../common/storage/r2.service';

const SLIDE_ID = '12345678-1234-4abc-8234-123456789abc';
const WEBP_FILENAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.webp$/;

// Two 1x1 RGBA frames, red then blue. Sharp does not expose APNG page counts.
const ANIMATED_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAACGFjVEwAAAACAAAAAPONk3A' +
    'AAAAaZmNUTAAAAAAAAAABAAAAAQAAAAAAAAAAAAEACgAAWn8w0AAAAA1JREFUeJxj+M/A' +
    '8B8ABQAB/4mZPR0AAAAaZmNUTAAAAAEAAAABAAAAAQAAAAAAAAAAAAEACgAAwQzaBAAAAB' +
    'FmZEFUAAAAAnicY2Bg+P8fAAMCAf/1e6XXAAAAAElFTkSuQmCC',
  'base64',
);

const solid = (width: number, height: number) =>
  sharp({ create: { width, height, channels: 3, background: '#5276aa' } });
const smallPng = () => solid(24, 16).png().toBuffer();
const animatedWebp = () =>
  sharp(Buffer.from([255, 0, 0, 0, 0, 255]), {
    raw: { width: 1, height: 2, channels: 3, pageHeight: 1 },
  })
    .webp({ lossless: true, delay: [100, 100] })
    .toBuffer();

describe('Hero slide R2 storage', () => {
  const storage = new R2Service(
    new ConfigService<IENV>({
      r2: {
        accountId: 'test',
        accessKeyId: 'test',
        secretAccessKey: 'test',
        bucket: 'hero-test',
        publicUrl: 'https://images.example.test',
      },
    }),
    new R2ImageOptimizerService(),
  );
  const transport: { send(command: PutObjectCommand): Promise<unknown> } =
    S3Client.prototype;
  let send: jest.SpiedFunction<typeof transport.send>;
  const buildKey = () =>
    storage.buildObjectKey(
      'tenant_alpha',
      ['storefront', 'hero-slides', SLIDE_ID],
      'hero.webp',
    );

  beforeEach(() => {
    send = jest.spyOn(transport, 'send').mockResolvedValue({});
  });
  afterEach(() => {
    jest.restoreAllMocks();
  });
  afterAll(() => storage.onModuleDestroy());

  async function expectRejected(body: Buffer, mime: string) {
    await expect(
      storage.upload(buildKey(), body, mime, 'hero-slide'),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(send).not.toHaveBeenCalled();
  }

  it('generates a distinct v4 WebP key in the tenant and slide directory', () => {
    const key = buildKey();
    const parts = key.split('/');
    expect(parts.slice(0, -1)).toEqual([
      'tenants',
      'tenant_alpha',
      'storefront',
      'hero-slides',
      SLIDE_ID,
    ]);
    expect(parts.at(-1)).toMatch(WEBP_FILENAME);
    expect(buildKey()).not.toBe(key);
    expect(storage.publicUrl(key)).toBe(`https://images.example.test/${key}`);
  });

  it.each([
    [
      'jpeg',
      () =>
        solid(1200, 2400).withMetadata({ orientation: 6 }).jpeg().toBuffer(),
      1920,
      960,
    ],
    [
      'png',
      () => solid(800, 1600).png({ compressionLevel: 0 }).toBuffer(),
      540,
      1080,
    ],
    ['webp', () => solid(24, 16).webp({ lossless: true }).toBuffer(), 24, 16],
  ] as const)(
    'PUTs only the optimized %s as a correctly sized WebP',
    async (format, fixture, width, height) => {
      const source = await fixture();
      const key = buildKey();
      const result = await storage.upload(
        key,
        source,
        `image/${format}`,
        'hero-slide',
      );

      expect(send).toHaveBeenCalledTimes(1);
      const [[command]] = send.mock.calls;
      expect(command).toBeInstanceOf(PutObjectCommand);
      expect(command.input).toMatchObject({
        Bucket: 'hero-test',
        Key: key,
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=31536000, immutable',
      });
      expect(command.input.Body).toBeInstanceOf(Buffer);
      const stored = command.input.Body as Buffer;
      expect(stored.equals(source)).toBe(false);
      expect(stored.length).toBeLessThanOrEqual(500 * 1024);
      expect(result).toEqual({ key, sizeBytes: stored.length });
      await expect(sharp(stored).metadata()).resolves.toMatchObject({
        format: 'webp',
        width,
        height,
        autoOrient: { width, height },
      });
    },
  );

  it.each([
    ['unapproved MIME', 'application/octet-stream', smallPng],
    ['unsupported GIF', 'image/gif', () => solid(24, 16).gif().toBuffer()],
    ['mismatched JPEG declaration', 'image/jpeg', smallPng],
    [
      'SVG content',
      'image/png',
      () =>
        Buffer.from(
          '<svg xmlns="http://www.w3.org/2000/svg" width="2" height="2"/>',
        ),
    ],
    ['empty input', 'image/png', () => Buffer.alloc(0)],
    ['damaged header', 'image/webp', () => Buffer.from('not an image')],
  ] as const)('rejects %s before PUT', async (_description, mime, fixture) => {
    await expectRejected(await fixture(), mime);
  });

  it.each([
    ['png', () => ANIMATED_PNG],
    ['webp', animatedWebp],
  ] as const)(
    'rejects a decodable two-frame %s before PUT',
    async (format, fixture) => {
      const source = await fixture();
      await expect(
        sharp(source).ensureAlpha().raw().toBuffer(),
      ).resolves.toEqual(Buffer.from([255, 0, 0, 255]));
      await expectRejected(source, `image/${format}`);
    },
  );

  it('rejects truncated pixels even when the JPEG header still parses', async () => {
    const jpeg = await solid(64, 48).jpeg().toBuffer();
    const truncated = jpeg.subarray(0, -16);
    await expect(sharp(truncated).metadata()).resolves.toMatchObject({
      width: 64,
      height: 48,
    });
    await expectRejected(truncated, 'image/jpeg');
  });

  it.each([
    ['missing width', undefined, 16],
    ['negative height', 24, -1],
    ['fractional width', 1.5, 16],
    ['over 40 million pixels', 8001, 5000],
  ] as const)(
    'rejects decoder dimensions with %s before PUT',
    async (_description, width, height) => {
      const png = await smallPng();
      const metadata = await sharp(png).metadata();
      // Substitute only the reported dimensions; no invalid or huge raster is allocated.
      jest
        .spyOn(sharp.prototype as sharp.Sharp, 'metadata')
        .mockResolvedValueOnce({
          ...metadata,
          width,
          height,
        } as sharp.Metadata);
      await expectRejected(png, 'image/png');
    },
  );
});
