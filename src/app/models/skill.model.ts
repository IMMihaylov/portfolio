export interface Skill {
  name: string;
  category: SkillCategory;
}

export type SkillCategory =
  | 'frontend'
  | 'state-management'
  | 'backend'
  | 'mobile'
  | 'data'
  | 'ai'
  | 'tools'
  | 'engineering-practices';
