import { describe, expect, it } from 'vitest';
import {
  createArgumentBodySchema,
  createDebateBodySchema,
  LIMITS,
  patchDebateBodySchema,
  reportBodySchema,
  text,
} from '../src';

/** Field path → first message, as a form resolver shows it. */
function messages(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  const out: Record<string, string> = {};
  for (const i of result.error?.issues ?? []) out[i.path.join('.')] ??= i.message;
  return out;
}

describe('friendly form messages', () => {
  it('create debate: empty fields', () => {
    const r = createDebateBodySchema.safeParse({ title: ' ', sideALabel: '', sideBLabel: '', categoryId: 1 });
    expect(messages(r)).toEqual({ title: 'Write a question', sideALabel: 'Name side A', sideBLabel: 'Name side B' });
  });

  it('create + edit debate: too long', () => {
    const long = (n: number) => 'x'.repeat(n + 1);
    const body = {
      title: long(LIMITS.title),
      description: long(LIMITS.description),
      sideALabel: long(LIMITS.sideLabel),
      sideBLabel: 'B',
      categoryId: 1,
    };
    expect(messages(createDebateBodySchema.safeParse(body))).toEqual({
      title: `Max ${LIMITS.title} characters`,
      description: `Max ${LIMITS.description} characters`,
      sideALabel: `Max ${LIMITS.sideLabel} characters`,
    });
    expect(messages(patchDebateBodySchema.safeParse({ title: '' }))).toEqual({ title: 'Write a question' });
  });

  it('argument / reply body', () => {
    expect(messages(createArgumentBodySchema.safeParse({ body: '  ' }))).toEqual({ body: 'Write something first' });
    expect(messages(createArgumentBodySchema.safeParse({ body: 'x'.repeat(LIMITS.body + 1) }))).toEqual({
      body: `Max ${LIMITS.body} characters`,
    });
  });

  it('other callers keep Zod defaults', () => {
    const r = messages(reportBodySchema.safeParse({ targetType: 'user', targetId: crypto.randomUUID(), reason: '' }));
    expect(r.reason).toMatch(/too small/i);
    expect(text(5).safeParse('').error?.issues[0]?.message).toMatch(/too small/i);
  });
});
