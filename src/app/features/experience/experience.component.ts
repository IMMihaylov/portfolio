import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EXPERIENCES } from '../../data/experience.data';
import type { Experience } from '../../models/experience.model';

@Component({
  selector: 'app-experience',
  standalone: true,
  imports: [],
  templateUrl: './experience.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExperienceComponent {
  readonly experiences: Experience[] = EXPERIENCES;
}
