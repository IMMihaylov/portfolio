import type { Education } from '../models/education.model';

export const EDUCATIONS: Education[] = [
  {
    id: 'haw',
    degree: 'B.Sc.',
    field: 'Information Engineering',
    institution: 'Hamburg University of Applied Sciences (HAW Hamburg)',
    location: 'Hamburg, Germany',
    period: '2013 – 2019',
  },
  {
    id: 'essex',
    degree: 'B.Sc.',
    field: 'Management Economics',
    institution: 'University of Essex',
    location: 'Colchester, UK',
    period: '2007 – 2010',
    grade: 'First Class Honours',
  },
];
