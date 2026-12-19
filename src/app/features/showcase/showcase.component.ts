import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  CLIENT_WORKFLOWS,
  ClientType,
  DamageType,
  DeviceType,
  VehiclePart,
} from './structure/inspection.structure';
import { DamageInspectionComponent } from './damage/damage-inspection.component';
import { TireInspectionComponent } from './tires/tire-inspection.component';
import { DocumentScanComponent } from './documents/document-scan.component';
import { InspectionService } from './inspection.service';

type InspectionView = 'damage' | 'tires' | 'documents';

@Component({
  selector: 'app-showcase',
  imports: [DamageInspectionComponent, TireInspectionComponent, DocumentScanComponent],
  providers: [InspectionService],
  templateUrl: './showcase.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShowcaseComponent {
  private readonly inspectionService = inject(InspectionService);
  readonly inspection = toSignal(this.inspectionService.viewModel$, { requireSync: true });
  readonly clients = Object.entries(CLIENT_WORKFLOWS).map(([id, config]) => ({
    id: id as ClientType,
    label: config.label,
  }));
  readonly devices: readonly { id: DeviceType; label: string; width: string }[] = [
    { id: 'desktop', label: 'Web', width: '100%' },
    { id: 'tablet', label: 'Tablet', width: '600px' },
    { id: 'phone', label: 'Phone', width: '360px' },
  ];
  readonly views: readonly { id: InspectionView; label: string; description: string }[] = [
    { id: 'damage', label: 'Damage inspection', description: '3D vehicle and component findings' },
    {
      id: 'tires',
      label: 'Tire inspection',
      description: 'Axles, configurations and measurements',
    },
    {
      id: 'documents',
      label: 'AI document scan',
      description: 'Local OCR and structured data extraction',
    },
  ];
  readonly device = signal<DeviceType>('desktop');
  readonly view = signal<InspectionView>('damage');
  private readonly tireInspection = viewChild(TireInspectionComponent);
  private readonly documentScan = viewChild(DocumentScanComponent);
  readonly width = computed(
    () => this.devices.find((device) => device.id === this.device())!.width,
  );
  readonly selectedPart = signal<VehiclePart>('Front bumper');
  readonly damageType = signal<DamageType>('Scratch');

  readonly status = computed(() => {
    const inspection = this.inspection();
    if (inspection.complete) return 'Sample report completed';
    if (inspection.pendingCount) return inspection.pendingCount + ' finding(s) waiting for sync';
    if (inspection.tires.pending) return 'Tire changes waiting for sync';
    if (inspection.documentsPending) return 'Document changes waiting for sync';
    return 'Ready to review';
  });

  selectClient(client: ClientType): void {
    if (client === this.inspection().client) return;
    this.inspectionService.selectClient(client);
    this.resetSelection();
  }

  toggleConnection(): void {
    this.inspectionService.toggleConnection();
  }

  complete(): void {
    this.inspectionService.complete();
    if (this.inspection().complete) {
      this.tireInspection()?.closeEditor();
      this.documentScan()?.cancelScan();
    }
  }

  reset(): void {
    this.inspectionService.reset();
    this.resetSelection();
  }

  private resetSelection(): void {
    this.selectedPart.set('Front bumper');
    this.damageType.set('Scratch');
    this.tireInspection()?.resetView();
    this.documentScan()?.resetView();
  }
}
