import { ChangeDetectionStrategy, Component, inject, model } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { InspectionService } from '../inspection.service';
import {
  DAMAGE_TYPES,
  DamageType,
  VEHICLE_PARTS,
  VehiclePart,
} from '../structure/inspection.structure';
import { VehicleComponent } from '../vehicle/vehicle.component';

@Component({
  selector: 'app-damage-inspection',
  imports: [VehicleComponent],
  templateUrl: './damage-inspection.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DamageInspectionComponent {
  private readonly inspectionService = inject(InspectionService);
  readonly inspection = toSignal(this.inspectionService.viewModel$, { requireSync: true });
  readonly selectedPart = model<VehiclePart>('Front bumper');
  readonly damageType = model<DamageType>('Scratch');
  readonly parts = VEHICLE_PARTS;
  readonly damageTypes = DAMAGE_TYPES;

  addFinding(): void {
    this.inspectionService.saveFinding(this.selectedPart(), this.damageType());
  }

  updateField(field: string, event: Event): void {
    this.inspectionService.updateField(field, (event.target as HTMLInputElement).value);
  }
}
