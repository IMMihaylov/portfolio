import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { CLIENT_WORKFLOWS, ClientType } from '../showcase/structure/inspection.structure';

type ArchitectureNode = ClientType | 'core' | 'web' | 'android' | 'ios';

@Component({
  selector: 'app-about',
  standalone: true,
  templateUrl: './about.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutComponent {
  readonly clients = Object.entries(CLIENT_WORKFLOWS).map(([id, workflow]) => ({
    id: id as ClientType,
    title: workflow.label,
    detail:
      workflow.description +
      ' Client configuration selects ' +
      workflow.fields.join(' and ').toLowerCase() +
      ' fields and the ' +
      workflow.action.toLowerCase() +
      ' action.',
  }));
  readonly core = {
    id: 'core' as const,
    title: 'Shared Angular application',
    detail:
      'Feature components use one typed domain model, RxJS state and shared services. Client configuration defines workflow fields and actions while common components handle responsive layouts and data capture.',
  };
  readonly platforms: readonly { id: 'web' | 'android' | 'ios'; title: string; detail: string }[] =
    [
      {
        id: 'web',
        title: 'Web browser',
        detail: 'Responsive Angular SPA, enterprise API integration and desktop workflows.',
      },
      {
        id: 'android',
        title: 'Android · Cordova',
        detail:
          'Shared Angular code packaged with native Android camera, local storage and device APIs.',
      },
      {
        id: 'ios',
        title: 'iOS · Cordova',
        detail:
          'Shared Angular code packaged with native iOS camera, local storage and device APIs.',
      },
    ];
  readonly selectedNode = signal<ArchitectureNode>('core');
  readonly selectedDetail = computed(
    () =>
      [...this.clients, this.core, ...this.platforms].find(
        (node) => node.id === this.selectedNode(),
      )!,
  );
  readonly principles = [
    {
      title: 'Scalable frontend architecture',
      description:
        'Modular Angular features, reusable components and typed client configuration for complex SaaS platforms.',
    },
    {
      title: 'Predictable state',
      description:
        'Observable-first orchestration, RxJS and NgRx, clear data ownership and maintainable asynchronous workflows.',
    },
    {
      title: 'End-to-end integration',
      description:
        'Node.js and Express microservices, REST APIs, native Cordova capabilities and OCR-based document capture.',
    },
    {
      title: 'Engineering practices',
      description:
        'Architecture decisions, technical roadmaps, code review, developer mentoring, test harnesses and agentic development workflows.',
    },
  ];
}
