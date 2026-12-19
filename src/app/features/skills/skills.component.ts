import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { SKILLS, SKILL_CATEGORY_LABELS } from '../../data/skills.data';
import type { Skill, SkillCategory } from '../../models/skill.model';

interface SkillGroup {
  category: SkillCategory;
  label: string;
  skills: Skill[];
}

@Component({
  selector: 'app-skills',
  standalone: true,
  templateUrl: './skills.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkillsComponent {
  readonly activeFilter = signal<SkillCategory | 'all'>('all');
  readonly allGroups: SkillGroup[] = this.buildGroups();
  readonly filteredGroups = computed(() => {
    const filter = this.activeFilter();
    return filter === 'all'
      ? this.allGroups
      : this.allGroups.filter((group) => group.category === filter);
  });
  readonly filterOptions: Array<{ value: SkillCategory | 'all'; label: string }> = [
    { value: 'all', label: 'All skills' },
    ...this.allGroups.map((group) => ({ value: group.category, label: group.label })),
  ];

  setFilter(index: number): void {
    this.activeFilter.set(this.filterOptions[index].value);
  }

  private buildGroups(): SkillGroup[] {
    const map = new Map<SkillCategory, Skill[]>();
    for (const skill of SKILLS) {
      if (!map.has(skill.category)) map.set(skill.category, []);
      map.get(skill.category)!.push(skill);
    }
    return Array.from(map.entries()).map(([category, skills]) => ({
      category,
      label: SKILL_CATEGORY_LABELS[category],
      skills,
    }));
  }
}
