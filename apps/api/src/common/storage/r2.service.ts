import { randomUUID } from 'crypto';
import {
  BadRequestException,
  Injectable,
  Logger,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectsCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';

import { IR2, IENV } from '../config/env.interface';
import { R2Upload } from './interfaces/r2.interface';
import { R2ImageOptimizerService } from './image-optimizer.service';

const R2_DELETE_BATCH_LIMIT = 50;
const R2_HEAD_BATCH_LIMIT = 10;

@Injectable()
export class R2Service implements OnModuleDestroy {
  private readonly logger = new Logger(R2Service.name);

  private readonly client: S3Client;
  private readonly config: IR2;

  constructor(
    config: ConfigService<IENV>,
    private readonly imageOptimizer: R2ImageOptimizerService,
  ) {
    this.config = config.getOrThrow<IR2>('r2');

    this.client = new S3Client({
      region: 'auto',
      endpoint: `https://${this.config.accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: this.config.accessKeyId,
        secretAccessKey: this.config.secretAccessKey,
      },
    });
  }

  async upload(
    key: string,
    body: Buffer,
    contentType: string,
    mode?: 'hero-slide',
  ): Promise<R2Upload> {
    if (!body?.length) {
      if (mode === 'hero-slide') {
        throw new BadRequestException('Image cannot be empty');
      }
      throw new Error('Cannot upload an empty file');
    }

    const optimized = await this.imageOptimizer.optimize(
      key,
      body,
      contentType,
      mode,
    );

    const finalKey = this.replaceExtension(key, optimized.extension);

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: finalKey,
        Body: optimized.body,
        ContentType: optimized.contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    this.logger.debug(`Uploaded ${finalKey} (${optimized.body.length} bytes)`);

    return {
      key: finalKey,
      sizeBytes: optimized.body.length,
    };
  }

  async deleteMany(keys: string[]): Promise<void> {
    const unique = [...new Set(keys)];

    for (let i = 0; i < unique.length; i += R2_DELETE_BATCH_LIMIT) {
      const batch = unique
        .slice(i, i + R2_DELETE_BATCH_LIMIT)
        .map((key) => ({ Key: key }));

      const result = await this.client.send(
        new DeleteObjectsCommand({
          Bucket: this.config.bucket,
          Delete: {
            Objects: batch,
            Quiet: false,
          },
        }),
      );

      if (result.Errors?.length) {
        this.logger.error(
          `Failed to delete ${result.Errors.length} R2 objects`,
        );

        throw new Error('Some R2 objects could not be deleted');
      }
    }

    this.logger.debug(`Deleted ${unique.length} objects`);
  }

  async objectsExist(keys: string[]): Promise<boolean> {
    const unique = [...new Set(keys)];
    let missing = false;
    for (let i = 0; i < unique.length; i += R2_HEAD_BATCH_LIMIT) {
      const results = await Promise.allSettled(
        unique.slice(i, i + R2_HEAD_BATCH_LIMIT).map((key) =>
          this.client.send(
            new HeadObjectCommand({
              Bucket: this.config.bucket,
              Key: key,
            }),
          ),
        ),
      );
      for (const result of results) {
        if (result.status !== 'rejected') continue;
        const reason = result.reason as {
          name?: string;
          $metadata?: { httpStatusCode?: number };
        };
        if (
          reason?.$metadata?.httpStatusCode === 404 ||
          reason?.name === 'NotFound' ||
          reason?.name === 'NoSuchKey'
        ) {
          missing = true;
          continue;
        }
        throw result.reason;
      }
    }
    return !missing;
  }

  publicUrl(key: string): string {
    return `${this.config.publicUrl}/${key}`;
  }

  buildObjectKey(
    schemaName: string,
    folder: string | readonly string[],
    filename: string,
  ): string {
    const tenant = this.sanitizeKeySegment(schemaName);
    const segments = typeof folder === 'string' ? [folder] : folder;
    if (!segments.length) throw new Error('Invalid object key segment');
    const dir = segments
      .map((segment) => this.sanitizeKeySegment(segment))
      .join('/');
    const ext = this.sanitizeExtension(filename);

    return `tenants/${tenant}/${dir}/${randomUUID()}.${ext}`;
  }

  async healthy(): Promise<boolean> {
    try {
      await this.client.send(
        new ListObjectsV2Command({
          Bucket: this.config.bucket,
          MaxKeys: 1,
        }),
      );

      return true;
    } catch (error) {
      this.logger.error(`R2 health check failed: ${String(error)}`);

      return false;
    }
  }

  onModuleDestroy(): void {
    this.client.destroy();
  }

  private replaceExtension(key: string, extension: string): string {
    const lastSlash = key.lastIndexOf('/');
    const lastDot = key.lastIndexOf('.');

    if (lastDot > lastSlash) return `${key.slice(0, lastDot)}.${extension}`;

    return `${key}.${extension}`;
  }

  private sanitizeKeySegment(segment: string): string {
    const sanitized = segment
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '-')
      .slice(0, 63);

    if (!sanitized) throw new Error('Invalid object key segment');

    return sanitized;
  }

  private sanitizeExtension(filename: string): string {
    if (!filename.includes('.')) return 'bin';

    const ext = filename.split('.').pop() ?? '';

    const sanitized = ext
      .toLowerCase()
      .replace(/[^a-z0-9]/g, '')
      .slice(0, 10);

    return sanitized || 'bin';
  }
}
