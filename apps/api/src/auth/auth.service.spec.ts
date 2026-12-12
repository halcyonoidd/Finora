import { ConflictException } from '@nestjs/common';
import * as argon2 from 'argon2';

import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';

vi.mock('argon2', () => ({
  argon2id: 2,
  hash: vi.fn(),
  verify: vi.fn(),
}));

describe('AuthService', () => {
  const prisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
    },
  };
  const jwtService = {
    signAsync: vi.fn(),
  };

  const user = {
    id: 'user-1',
    name: 'Finora User',
    email: 'user@example.com',
    passwordHash: 'argon2id-hash',
    preferredCurrency: 'USD',
    locale: 'en',
    emailVerifiedAt: null,
    createdAt: new Date('2026-12-12T00:00:00.000Z'),
    updatedAt: new Date('2026-12-12T00:00:00.000Z'),
  };

  let service: AuthService;

  beforeEach(() => {
    vi.clearAllMocks();
    service = new AuthService(
      prisma as unknown as PrismaService,
      jwtService as never,
    );
  });

  it('normalizes registration details, hashes with Argon2id, and returns a safe user profile', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue(user);
    vi.mocked(argon2.hash).mockResolvedValue('argon2id-hash');
    jwtService.signAsync.mockResolvedValue('signed-jwt');

    const result = await service.register({
      name: '  Finora User  ',
      email: ' USER@EXAMPLE.COM ',
      password: 'StrongPass123',
      preferredCurrency: 'USD',
    });

    expect(prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'user@example.com' },
    });
    expect(argon2.hash).toHaveBeenCalledWith('StrongPass123', {
      type: argon2.argon2id,
    });
    expect(prisma.user.create).toHaveBeenCalledWith({
      data: {
        name: 'Finora User',
        email: 'user@example.com',
        passwordHash: 'argon2id-hash',
        preferredCurrency: 'USD',
      },
    });
    expect(result).toMatchObject({
      accessToken: 'signed-jwt',
      tokenType: 'Bearer',
      user: {
        id: 'user-1',
        name: 'Finora User',
        email: 'user@example.com',
        preferredCurrency: 'USD',
      },
    });
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('rejects an already registered email without hashing or writing', async () => {
    prisma.user.findUnique.mockResolvedValue(user);

    await expect(
      service.register({
        name: 'Other User',
        email: 'USER@example.com',
        password: 'StrongPass123',
      }),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(argon2.hash).not.toHaveBeenCalled();
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('maps a concurrent duplicate email insert to a conflict', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockRejectedValue({ code: 'P2002' });
    vi.mocked(argon2.hash).mockResolvedValue('argon2id-hash');

    await expect(
      service.register({
        name: 'Finora User',
        email: 'user@example.com',
        password: 'StrongPass123',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(jwtService.signAsync).not.toHaveBeenCalled();
  });
});
