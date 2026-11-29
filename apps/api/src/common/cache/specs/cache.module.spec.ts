import { ConfigModule } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import Redis from 'ioredis';
import { LoggerModule } from 'nestjs-pino';
import { buildEnv } from '../../config/env.mode';
import { CacheModule } from '../cache.module';
import { CACHE_STORE, type CacheStore, REDIS_CLIENT } from '../cache.types';

jest.mock('ioredis', () => jest.fn());

describe('CacheModule', () => {
  afterEach(() => jest.restoreAllMocks());

  it.each(['true', 'false'])(
    'exports the existing command client with CACHE_ENABLED=%s',
    async (enabled) => {
      jest.replaceProperty(process, 'env', {
        ...process.env,
        CACHE_ENABLED: enabled,
      });
      const command = {
        status: 'ready',
        on: jest.fn(),
        ping: jest.fn().mockResolvedValue('PONG'),
        quit: jest.fn(),
      };
      const subscriber = {
        on: jest.fn(),
        subscribe: jest.fn().mockResolvedValue(1),
        quit: jest.fn(),
      };
      jest
        .mocked(Redis)
        .mockReset()
        .mockReturnValueOnce(command as unknown as Redis)
        .mockReturnValueOnce(subscriber as unknown as Redis);

      const consumer = Symbol('consumer');
      const moduleRef = await Test.createTestingModule({
        imports: [
          ConfigModule.forRoot({
            isGlobal: true,
            ignoreEnvFile: true,
            load: [buildEnv],
          }),
          LoggerModule.forRoot(),
          CacheModule,
        ],
        providers: [{ provide: consumer, useExisting: REDIS_CLIENT }],
      }).compile();

      try {
        await moduleRef.init();
        expect(moduleRef.get<Redis>(consumer)).toBe(command);
        const store = moduleRef.get<CacheStore>(CACHE_STORE);
        await expect(store.pingRedis()).resolves.toBe(true);
        expect(command.ping).toHaveBeenCalledTimes(1);
        expect(subscriber.subscribe).toHaveBeenCalledWith('cache:invalidate');
        expect(Redis).toHaveBeenCalledTimes(2);
        expect(Redis).toHaveBeenNthCalledWith(
          1,
          expect.any(String),
          expect.objectContaining({
            autoResendUnfulfilledCommands: false,
            maxRetriesPerRequest: 0,
          }),
        );
      } finally {
        await moduleRef.close();
      }
      expect(command.quit).toHaveBeenCalledTimes(1);
      expect(subscriber.quit).toHaveBeenCalledTimes(1);
    },
  );
});
