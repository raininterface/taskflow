import { describe, expect, it } from 'vitest';
import {
  createTaskSchema, emailSchema, labelsSchema, passwordSchema, prioritySchema, registerSchema, statusSchema, titleSchema,
} from '@taskflow/shared';

describe('AUTH-01 validation', () => {
  it('U-01 rejects an invalid email', () => {
    for (const bad of ['', 'plain', 'a@', '@b.com', 'a b@c.com']) {
      expect(emailSchema.safeParse(bad).success, bad).toBe(false);
    }
    expect(registerSchema.safeParse({ name: 'A', email: 'nope', password: 'x'.repeat(12) }).success).toBe(false);
  });

  it('U-02 trims and lower-cases the email', () => {
    expect(emailSchema.parse('  Alice@Example.TEST  ')).toBe('alice@example.test');
  });

  it('U-03 enforces password length 12..128', () => {
    expect(passwordSchema.safeParse('x'.repeat(11)).success).toBe(false);
    expect(passwordSchema.safeParse('x'.repeat(12)).success).toBe(true);
    expect(passwordSchema.safeParse('x'.repeat(128)).success).toBe(true);
    expect(passwordSchema.safeParse('x'.repeat(129)).success).toBe(false);
  });
});

describe('TASK-01 validation', () => {
  it('U-04 rejects a blank title after trim', () => {
    expect(titleSchema.safeParse('   \t ').success).toBe(false);
    expect(titleSchema.parse('  Hello  ')).toBe('Hello');
  });

  it('U-05 accepts a 120-char title and rejects 121', () => {
    expect(titleSchema.safeParse('a'.repeat(120)).success).toBe(true);
    expect(titleSchema.safeParse('a'.repeat(121)).success).toBe(false);
  });

  it('U-06 rejects status and priority outside the enums', () => {
    expect(statusSchema.safeParse('BLOCKED').success).toBe(false);
    expect(statusSchema.safeParse('todo').success).toBe(false);
    expect(prioritySchema.safeParse('URGENT').success).toBe(false);
    const r = createTaskSchema.safeParse({ projectId: crypto.randomUUID(), title: 'x', status: 'NOPE' });
    expect(r.success).toBe(false);
    const ok = createTaskSchema.parse({ projectId: crypto.randomUUID(), title: 'x' });
    expect(ok.status).toBe('TODO');
    expect(ok.priority).toBe('NORMAL');
  });

  it('U-14 normalizes labels, enforces uniqueness and limits', () => {
    expect(labelsSchema.parse([' Auth ', 'auth', 'AUTH', 'Backend', ''])).toEqual(['auth', 'backend']);
    expect(labelsSchema.safeParse(['a', 'b', 'c', 'd', 'e']).success).toBe(true);
    expect(labelsSchema.safeParse(['a', 'b', 'c', 'd', 'e', 'f']).success).toBe(false);
    expect(labelsSchema.safeParse(['x'.repeat(24)]).success).toBe(true);
    expect(labelsSchema.safeParse(['x'.repeat(25)]).success).toBe(false);
  });
});
