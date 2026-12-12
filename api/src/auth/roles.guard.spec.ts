import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { vi } from 'vitest';
import type { RoleName } from './decorators/roles.decorator.js';
import { RolesGuard } from './guards/roles.guard.js';

describe('RolesGuard', () => {
  const createContext = (role?: Role): ExecutionContext =>
    ({
      getHandler: () => ({}),
      getClass: () => ({}),
      switchToHttp: () => ({
        getRequest: () => ({
          user: role
            ? {
                id: 'user-1',
                email: 'user@ubuntu.co.za',
                name: 'Test User',
                role,
                store_name: role === Role.SELLER ? 'Kasi Threads SA' : null,
              }
            : undefined,
        }),
      }),
    }) as unknown as ExecutionContext;

  it('rejects requests without matching user or role when @Roles is required', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['SELLER'] satisfies RoleName[]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext(undefined))).toThrow(
      ForbiddenException,
    );
  });

  it('allows access when no @Roles decorator metadata is present', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext(Role.SELLER))).toBe(true);
    expect(guard.canActivate(createContext(Role.RUNNER))).toBe(true);
  });

  it('prevents SELLER from accessing @Roles(RUNNER) routes', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['RUNNER'] satisfies RoleName[]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext(Role.SELLER))).toThrow(
      ForbiddenException,
    );
    expect(guard.canActivate(createContext(Role.RUNNER))).toBe(true);
  });

  it('prevents RUNNER from accessing @Roles(SELLER) routes', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['SELLER'] satisfies RoleName[]),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext(Role.RUNNER))).toThrow(
      ForbiddenException,
    );
    expect(guard.canActivate(createContext(Role.SELLER))).toBe(true);
  });
});
