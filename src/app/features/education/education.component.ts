import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EDUCATIONS } from '../../data/education.data';
import type { Education } from '../../models/education.model';

@Component({
  selector: 'app-education',
  standalone: true,
  imports: [],
  templateUrl: './education.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EducationComponent {
  readonly educations: Education[] = EDUCATIONS;
}
