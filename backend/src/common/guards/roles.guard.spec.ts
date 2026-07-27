import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedUser } from '../../auth/types/authenticated-user.type';
import { Role } from '../enums';
import { RolesGuard } from './roles.guard';

type ReflectorMock = jest.Mocked<Pick<Reflector, 'getAllAndOverride'>>;

function createContext(role: Role): ExecutionContext {
  const user: Pick<AuthenticatedUser, 'role'> = { role };

  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user }),
      getResponse: jest.fn(),
      getNext: jest.fn(),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows a request when no role is required', () => {
    const reflector: ReflectorMock = {
      getAllAndOverride: jest.fn().mockReturnValue(undefined),
    };
    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(guard.canActivate(createContext(Role.USER))).toBe(true);
  });

  it('allows an admin when ADMIN is required', () => {
    const reflector: ReflectorMock = {
      getAllAndOverride: jest.fn().mockReturnValue([Role.ADMIN]),
    };
    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(guard.canActivate(createContext(Role.ADMIN))).toBe(true);
  });

  it('rejects a user when ADMIN is required', () => {
    const reflector: ReflectorMock = {
      getAllAndOverride: jest.fn().mockReturnValue([Role.ADMIN]),
    };
    const guard = new RolesGuard(reflector as unknown as Reflector);

    expect(() => guard.canActivate(createContext(Role.USER))).toThrow(
      ForbiddenException,
    );
  });
});
