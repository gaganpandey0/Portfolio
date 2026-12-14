type Entry = Record<string, unknown>;

export function projectHasSkill(project: Entry, skillId: string): boolean {
  if (!Array.isArray(project.skills)) return false;
  return project.skills.some((relation: unknown) => {
    if (!relation || typeof relation !== 'object') return false;
    const entry = relation as Entry;
    const skill = entry.skill;
    const linkedId =
      skill && typeof skill === 'object'
        ? ((skill as Entry).id ?? entry.skillId)
        : (entry.skillId ?? entry.id);
    return linkedId === skillId;
  });
}
