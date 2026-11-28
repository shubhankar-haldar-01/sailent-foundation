import { createHash } from 'node:crypto';

import { Reflector } from '@nestjs/core';
import type { ExecutionContext } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';

import { TokenService } from '../../modules/auth/token.service.js';
import { StaffGateThrottle } from '../decorators/staff-gate-throttle.decorator.js';
import { ClientThrottlerGuard } from './client-throttler.guard.js';

/*
  The gate screens count per signed-in phone (owner, 2026-11-28).

  A real TokenService signs and verifies, so "the token verifies" is real.
  The storage is a spy: each request must increment exactly ONE counter — the
  session's on a marked route with a valid staff token, the address's
  otherwise — at the right limit, and the staff allowance sends no headers.
*/

const SECRET = 's'.repeat(40);

class Probe {
  @StaffGateThrottle()
  gate() {}

  plain() {}
}

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

/** `secret: null` = no signing secret configured (a default parameter would swallow `undefined`). */
function setUp(options: { secret?: string | null } = {}) {
  const secret = options.secret === null ? undefined : (options.secret ?? SECRET);
  const tokens = new TokenService({
    env: { JWT_ACCESS_SECRET: secret, JWT_ACCESS_TTL: '15m' },
  } as never);
  const increment = vi.fn(
    async (_key: string, _ttl: number, _limit: number, _block: number, _name: string) => ({
      totalHits: 1,
      timeToExpire: 60,
      isBlocked: false,
      timeToBlockExpire: 0,
    }),
  );
  const guard = new ClientThrottlerGuard(
    { throttlers: [{ ttl: 60_000, limit: 100 }] },
    { increment } as never,
    new Reflector(),
  );
  Object.assign(guard, {
    appConfig: { env: { INTERNAL_API_SECRET: undefined, JWT_ACCESS_SECRET: secret } },
    tokens,
  });
  return { guard, tokens, increment };
}

function context(handler: 'gate' | 'plain', authorization?: string) {
  const req = { headers: authorization ? { authorization } : {}, ip: '203.0.113.7' };
  const res = { header: vi.fn() };
  const ctx = {
    getHandler: () => Probe.prototype[handler],
    getClass: () => Probe,
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ExecutionContext;
  return { ctx, res };
}

describe('ClientThrottlerGuard — the gate screens count per signed-in phone', () => {
  it('counts a verified staff session on a gate route against that session, at 600, with no headers', async () => {
    const { guard, tokens, increment } = setUp();
    await guard.onModuleInit();
    const token = tokens.issueAccessToken({
      subject: 'user-1',
      audience: 'staff',
      sessionId: 'sess-1',
    });
    const { ctx, res } = context('gate', `Bearer ${token}`);

    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(increment).toHaveBeenCalledTimes(1);
    expect(increment).toHaveBeenCalledWith(
      sha256('Probe-gate-default-staff-session:sess-1'),
      60_000,
      600,
      60_000,
      'default',
    );
    expect(res.header).not.toHaveBeenCalled();
  });

  it('gives two phones on one account two allowances', async () => {
    const { guard, tokens, increment } = setUp();
    await guard.onModuleInit();
    for (const session of ['phone-a', 'phone-b']) {
      const token = tokens.issueAccessToken({
        subject: 'user-1',
        audience: 'staff',
        sessionId: session,
      });
      await guard.canActivate(context('gate', `Bearer ${token}`).ctx);
    }
    expect(increment.mock.calls.map((call) => call[0])).toEqual([
      sha256('Probe-gate-default-staff-session:phone-a'),
      sha256('Probe-gate-default-staff-session:phone-b'),
    ]);
  });

  it.each([
    ['no token', undefined],
    ['a garbage token', 'Bearer not-a-token'],
    [
      'a token signed with another key',
      `Bearer ${new TokenService({ env: { JWT_ACCESS_SECRET: 'x'.repeat(40), JWT_ACCESS_TTL: '15m' } } as never).issueAccessToken({ subject: 'u', audience: 'staff', sessionId: 'forged' })}`,
    ],
  ])('counts %s on a gate route per address, at 100', async (_label, authorization) => {
    const { guard, increment } = setUp();
    await guard.onModuleInit();
    const { ctx, res } = context('gate', authorization);

    await guard.canActivate(ctx);
    expect(increment).toHaveBeenCalledWith(
      sha256('Probe-gate-default-direct:203.0.113.7'),
      60_000,
      100,
      60_000,
      'default',
    );
    expect(res.header).toHaveBeenCalled();
  });

  it("counts a donor's token on a gate route per address", async () => {
    const { guard, tokens, increment } = setUp();
    await guard.onModuleInit();
    const donor = tokens.issueAccessToken({
      subject: 'donor-1',
      audience: 'donor',
      sessionId: 'd-1',
    });
    await guard.canActivate(context('gate', `Bearer ${donor}`).ctx);
    expect(increment.mock.calls[0]?.[0]).toBe(sha256('Probe-gate-default-direct:203.0.113.7'));
    expect(increment.mock.calls[0]?.[2]).toBe(100);
  });

  it('counts a verified staff session on any OTHER route per address, as before', async () => {
    const { guard, tokens, increment } = setUp();
    await guard.onModuleInit();
    const token = tokens.issueAccessToken({
      subject: 'user-1',
      audience: 'staff',
      sessionId: 'sess-1',
    });
    await guard.canActivate(context('plain', `Bearer ${token}`).ctx);
    expect(increment.mock.calls[0]?.[0]).toBe(sha256('Probe-plain-default-direct:203.0.113.7'));
    expect(increment.mock.calls[0]?.[2]).toBe(100);
  });

  it('offers no allowance without a configured signing secret: a token could be minted', async () => {
    const { guard, tokens, increment } = setUp({ secret: null });
    await guard.onModuleInit();
    const token = tokens.issueAccessToken({
      subject: 'user-1',
      audience: 'staff',
      sessionId: 'sess-1',
    });
    await guard.canActivate(context('gate', `Bearer ${token}`).ctx);
    expect(increment.mock.calls[0]?.[0]).toBe(sha256('Probe-gate-default-direct:203.0.113.7'));
    expect(increment.mock.calls[0]?.[2]).toBe(100);
  });
});
