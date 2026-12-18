import { describe, expect, it } from 'vitest';
import { actionsFor } from './adminRules';

describe('actionsFor', () => {
  it('offers only moves the API accepts', () => {
    expect(actionsFor('debate', 'open')).toEqual(['lock', 'hide']);
    expect(actionsFor('debate', 'closed')).toEqual(['hide']);
    expect(actionsFor('debate', 'locked')).toEqual(['unlock', 'hide']);
    expect(actionsFor('debate', 'removed')).toEqual(['restore']);
    expect(actionsFor('reply', 'visible')).toEqual(['hide']);
    expect(actionsFor('argument', 'hidden')).toEqual(['restore']);
    expect(actionsFor('argument', 'deleted')).toEqual([]);
    expect(actionsFor('user', 'active')).toEqual(['suspend']);
    expect(actionsFor('user', 'suspended')).toEqual(['unsuspend']);
    expect(actionsFor('user', 'deleted')).toEqual([]);
  });
});
