import { Logger } from '@nestjs/common';
import { EmailService } from '../email.service';
import { LogEmailTransport } from '../transports/log-email.transport';
import { MemoryEmailTransport } from '../transports/memory-email.transport';
import { SmtpEmailTransport } from '../transports/smtp-email.transport';
import { buildOtpEmail } from '../templates/otp-email.template';

const mockSendMail = jest.fn();
jest.mock('nodemailer', () => ({
  createTransport: () => ({ sendMail: mockSendMail }),
}));

const buildConfig = (appName = 'saas_store', fromName = 'Acme Store') =>
  ({
    getOrThrow: jest.fn((key: string) => {
      if (key === 'email')
        return {
          provider: 'memory',
          fromAddress: 'no-reply@example.invalid',
          fromName,
          smtp: { host: 'smtp.example.invalid', port: 2525, secure: false },
        };
      if (key === 'app') return { name: appName };
      throw new Error(`unexpected config key ${key}`);
    }),
  }) as never;

describe('EmailService', () => {
  it('sends a message containing the code, expiry and store name', async () => {
    const transport = new MemoryEmailTransport();
    const service = new EmailService(transport, buildConfig());

    await service.sendOtpEmail({
      to: 'jane@test.dev',
      code: '135790',
      purpose: 'EMAIL_VERIFICATION',
      expiresInSeconds: 600,
      storeName: 'Nike Store',
    });

    expect(transport.sent).toHaveLength(1);
    const message = transport.sent[0];
    expect(message.to).toBe('jane@test.dev');
    expect(message.subject).toContain('Nike Store');
    expect(message.subject).not.toContain('135790');
    expect(message.text).toContain('135790');
    expect(message.html).toContain('135790');
    expect(message.text).toContain('10 minutes');
  });

  it('falls back to the configured from name when no store name is given', async () => {
    const transport = new MemoryEmailTransport();
    const service = new EmailService(transport, buildConfig());

    await service.sendOtpEmail({
      to: 'jane@test.dev',
      code: '111111',
      purpose: 'PASSWORD_RESET',
      expiresInSeconds: 600,
    });

    expect(transport.sent[0].subject).toContain('Acme Store');
  });

  it('falls back to APP_NAME when no from name is configured', async () => {
    const transport = new MemoryEmailTransport();
    const service = new EmailService(transport, buildConfig('saas_store', ''));

    await service.sendOtpEmail({
      to: 'jane@test.dev',
      code: '222222',
      purpose: 'EMAIL_VERIFICATION',
      expiresInSeconds: 600,
    });

    expect(transport.sent[0].subject).toContain('saas_store');
  });
});

describe('email transports', () => {
  const message = Object.freeze({
    to: 'recipient@example.invalid',
    ...buildOtpEmail({
      code: 'test-only-otp-marker',
      purpose: 'EMAIL_VERIFICATION',
      expiresInSeconds: 600,
      displayName: 'Acme Store',
    }),
  });
  let log: jest.SpyInstance;
  let errorLog: jest.SpyInstance;

  beforeEach(() => {
    log = jest.spyOn(Logger.prototype, 'log').mockImplementation();
    errorLog = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mockSendMail.mockReset();
  });

  it('logs only the queue event in the development transport', async () => {
    await new LogEmailTransport().send(message);

    expect(log.mock.calls).toStrictEqual([['email queued']]);
    expect(errorLog).not.toHaveBeenCalled();
  });

  it('logs only the SMTP failure event and rethrows the provider error', async () => {
    const failure = new Error(`DATA rejected: ${message.text}`);
    mockSendMail.mockRejectedValueOnce(failure);

    await expect(
      new SmtpEmailTransport(buildConfig()).send(message),
    ).rejects.toBe(failure);

    expect(errorLog.mock.calls).toStrictEqual([['email delivery failed']]);
    expect(log).not.toHaveBeenCalled();
  });

  it('delivers the original message via SMTP without logging it', async () => {
    mockSendMail.mockResolvedValueOnce({ accepted: [message.to] });

    await expect(
      new SmtpEmailTransport(buildConfig()).send(message),
    ).resolves.toBeUndefined();

    expect(mockSendMail.mock.calls).toStrictEqual([
      [{ from: '"Acme Store" <no-reply@example.invalid>', ...message }],
    ]);
    expect(log).not.toHaveBeenCalled();
    expect(errorLog).not.toHaveBeenCalled();
  });
});

describe('buildOtpEmail', () => {
  it('labels the purpose in the subject', () => {
    const content = buildOtpEmail({
      code: '000000',
      purpose: 'PASSWORD_RESET',
      expiresInSeconds: 600,
      displayName: 'Acme Store',
    });
    expect(content.subject.toLowerCase()).toContain('reset your password');
  });
});
