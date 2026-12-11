import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { RolesGuard } from './guards/roles.guard.js';

describe('AuthService & RolesGuard', () => {
  const mockUser = {
    id: '11111111-1111-1111-1111-111111111111',
    email: 'seller@kasithreads.co.za',
    name: 'Tshepo Modise',
    phone: '+27821110001',
    role: Role.SELLER,
    store_name: 'Kasi Threads SA',
    password: '',
  };

  let prismaMock: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  let jwtService: JwtService;
  let authService: AuthService;

  beforeEach(async () => {
    mockUser.password = await bcrypt.hash('Ubuntu2025!', 10);
    prismaMock = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    };
    jwtService = new JwtService({
      secret: 'test-secret',
      signOptions: { expiresIn: '1h' },
    });
    authService = new AuthService(
      prismaMock as unknown as PrismaService,
      jwtService,
    );
  });

  it('validates correct credentials and rejects invalid password', async () => {
    prismaMock.user.findUnique.mockResolvedValue(mockUser);

    const valid = await authService.validateUser(
      'seller@kasithreads.co.za',
      'Ubuntu2025!',
    );
    expect(valid).toEqual({
      id: mockUser.id,
      email: mockUser.email,
      name: mockUser.name,
      role: mockUser.role,
      store_name: mockUser.store_name,
    });

    const invalid = await authService.validateUser(
      'seller@kasithreads.co.za',
      'WrongPassword!',
    );
    expect(invalid).toBeNull();
  });

  it('returns access_token and sanitized user on login', () => {
    const result = authService.login({
      id: mockUser.id,
      email: mockUser.email,
      name: mockUser.name,
      role: mockUser.role,
      store_name: mockUser.store_name,
    });

    expect(result.access_token).toBeTruthy();
    expect(result.user).toEqual({
      id: mockUser.id,
      email: mockUser.email,
      name: mockUser.name,
      role: mockUser.role,
      store_name: mockUser.store_name,
    });
    const decoded = jwtService.verify<{ sub: string; role: Role }>(
      result.access_token,
    );
    expect(decoded.sub).toBe(mockUser.id);
    expect(decoded.role).toBe(Role.SELLER);
  });

  it('supports quickLogin for preset demo roles and throws when unseeded', async () => {
    prismaMock.user.findUnique.mockResolvedValueOnce({
      id: mockUser.id,
      email: mockUser.email,
      name: mockUser.name,
      role: mockUser.role,
      store_name: mockUser.store_name,
    });

    const res = await authService.quickLogin('SELLER');
    expect(prismaMock.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'seller@kasithreads.co.za' },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        store_name: true,
      },
    });
    expect(res.user.role).toBe(Role.SELLER);

    prismaMock.user.findUnique.mockResolvedValueOnce(null);
    await expect(authService.quickLogin('RUNNER_1')).rejects.toThrow(
      NotFoundException,
    );

    await expect(
      authService.quickLogin('UNKNOWN' as 'SELLER'),
    ).rejects.toThrow(BadRequestException);
  });

  it('enforces @Roles metadata via RolesGuard', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['SELLER']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    const makeContext = (role?: Role): ExecutionContext =>
      ({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({
          getRequest: () => ({ user: role ? { role } : undefined }),
        }),
      }) as unknown as ExecutionContext;

    expect(guard.canActivate(makeContext(Role.SELLER))).toBe(true);
    expect(() => guard.canActivate(makeContext(Role.RUNNER))).toThrow(
      ForbiddenException,
    );
    expect(() => guard.canActivate(makeContext(undefined))).toThrow(
      ForbiddenException,
    );
  });
});
