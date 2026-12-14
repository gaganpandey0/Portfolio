import { describe, expect, it } from 'vitest';
import { projectHasSkill } from './projectFilters';

describe('project skill filtering', () => {
  it('matches linked skill IDs exactly rather than matching similar names', () => {
    const project = {
      skills: [{ skill: { id: 'javascript-id', name: 'JavaScript', slug: 'javascript' } }],
    };

    expect(projectHasSkill(project, 'javascript-id')).toBe(true);
    expect(projectHasSkill(project, 'java-id')).toBe(false);
  });

  it('supports flat skill associations', () => {
    expect(projectHasSkill({ skills: [{ skillId: 'react-id' }] }, 'react-id')).toBe(true);
  });
});
