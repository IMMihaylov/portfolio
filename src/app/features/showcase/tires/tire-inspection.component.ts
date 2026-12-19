import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { InspectionService } from '../inspection.service';
import {
  Tire,
  TireDetails,
  TireSeason,
  TIRE_PRESETS,
  TIRE_SEASONS,
  TireSpecification,
} from '../structure/tire.structure';
import { TireGlyphComponent } from './tire-glyph.component';

@Component({
  selector: 'app-tire-inspection',
  imports: [ReactiveFormsModule, TireGlyphComponent],
  templateUrl: './tire-inspection.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TireInspectionComponent {
  private readonly inspectionService = inject(InspectionService);
  private readonly injector = inject(Injector);
  private readonly editor = viewChild<ElementRef<HTMLFormElement>>('editor');
  readonly inspection = toSignal(this.inspectionService.viewModel$, { requireSync: true });
  readonly inventory = computed(() => this.inspection().tires);
  readonly presets = TIRE_PRESETS;
  readonly seasons = TIRE_SEASONS;
  readonly activePreset = signal(0);
  readonly group = signal<'mounted' | 'extras'>('mounted');
  readonly selectedId = signal<string | null>(null);
  readonly allTires = computed(() => [
    ...this.inventory().axles.flatMap((axle) => axle.tires),
    ...this.inventory().extras,
  ]);
  readonly selectedTire = computed(() =>
    this.allTires().find((tire) => tire.id === this.selectedId()),
  );
  readonly selectedAxle = computed(() =>
    this.inventory().axles.find((axle) => axle.tires.some((tire) => tire.id === this.selectedId())),
  );
  readonly count = computed(
    () => this.allTires().filter((tire) => tire.details?.treadDepth != null).length,
  );

  readonly form = new FormGroup({
    manufacturer: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    size: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    season: new FormControl<TireSeason>('Summer', { nonNullable: true }),
    treadDepth: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0),
      Validators.max(30),
    ]),
  });

  resetView(): void {
    this.group.set('mounted');
    this.activePreset.set(0);
    this.closeEditor();
  }

  selectGroup(group: 'mounted' | 'extras'): void {
    this.group.set(group);
    this.closeEditor();
  }

  selectPreset(index: number): void {
    this.activePreset.set(index);
    if (this.selectedTire()) this.applyPreset(this.presets[index]);
  }

  openEditor(tire: Tire): void {
    if (this.inspection().complete) return;
    this.selectedId.set(tire.id);
    this.form.reset(tire.details ?? { ...this.presets[this.activePreset()], treadDepth: null });
    afterNextRender(() => this.editor()?.nativeElement.scrollIntoView?.({ block: 'nearest' }), {
      injector: this.injector,
    });
  }

  closeEditor(): void {
    this.selectedId.set(null);
  }

  private applyPreset(preset: TireSpecification): void {
    this.form.patchValue(preset);
  }

  save(copyToAxle = false): void {
    const tire = this.selectedTire();
    if (!tire || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const details: TireDetails = this.form.getRawValue();
    this.inspectionService.saveTire(tire.id, details, copyToAxle);
    this.closeEditor();
  }

  addAxle(): void {
    this.inspectionService.addAxle();
  }

  removeAxle(id: number): void {
    if (this.selectedAxle()?.id === id) this.closeEditor();
    this.inspectionService.removeAxle(id);
  }

  toggleTwins(id: number): void {
    if (this.selectedAxle()?.id === id) this.closeEditor();
    this.inspectionService.toggleTwinTires(id);
  }

  addExtra(position: 'Spare' | 'Additional'): void {
    this.inspectionService.addExtraTire(position);
  }

  removeExtra(id: string): void {
    if (this.selectedId() === id) this.closeEditor();
    this.inspectionService.removeExtraTire(id);
  }
}
