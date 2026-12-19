import {
  ChangeDetectionStrategy,
  Component,
  OnDestroy,
  computed,
  inject,
  signal,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { InspectionService } from '../inspection.service';
import { DOCUMENT_SAMPLES, DocumentType } from '../structure/document.structure';
import { DocumentScanService } from './document-scan.service';
import { ScanSceneComponent } from './scan-scene.component';

@Component({
  selector: 'app-document-scan',
  imports: [ScanSceneComponent],
  providers: [DocumentScanService],
  templateUrl: './document-scan.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DocumentScanComponent implements OnDestroy {
  private readonly inspectionService = inject(InspectionService);
  private readonly documentScanService = inject(DocumentScanService);
  readonly inspection = toSignal(this.inspectionService.viewModel$, { requireSync: true });
  readonly scan = toSignal(this.documentScanService.scan$, { requireSync: true });
  readonly documentSamples = DOCUMENT_SAMPLES;
  readonly options = Object.entries(DOCUMENT_SAMPLES).map(([id, sample]) => ({
    id: id as DocumentType,
    title: sample.title,
  }));
  readonly type = signal<DocumentType>('identity');
  readonly sample = computed(() => DOCUMENT_SAMPLES[this.type()]);
  readonly file = signal<File | null>(null);
  readonly filePreview = signal<string | null>(null);
  readonly preview = computed(() => this.filePreview() ?? this.sample().image);
  readonly fileError = signal('');
  readonly busy = computed(() => ['loading', 'recognizing'].includes(this.scan().stage));
  readonly canApply = computed(
    () =>
      this.scan().stage === 'review' &&
      this.scan().fields.some((field) => field.value.trim()) &&
      !this.inspection().complete,
  );

  selectType(type: DocumentType): void {
    if (type === this.type()) return;
    this.resetView();
    this.type.set(type);
  }

  selectImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (
      !['image/png', 'image/jpeg', 'image/webp'].includes(file.type) ||
      file.size > 12 * 1024 * 1024
    ) {
      this.fileError.set('Choose a PNG, JPEG or WebP image up to 12 MB.');
      return;
    }
    this.resetView();
    this.file.set(file);
    this.filePreview.set(URL.createObjectURL(file));
  }

  startScan(): void {
    if (this.busy() || this.inspection().complete) return;
    this.fileError.set('');
    const source = this.file() ?? new URL(this.sample().image, document.baseURI).href;
    this.documentScanService.scan(this.type(), source);
  }

  editField(key: string, event: Event): void {
    this.documentScanService.editField(key, (event.target as HTMLInputElement).value);
  }

  apply(): void {
    if (!this.canApply()) return;
    this.inspectionService.applyDocument(this.type(), this.scan().fields);
    this.documentScanService.markApplied();
    this.clearImage();
  }

  cancelScan(): void {
    this.documentScanService.reset();
  }

  resetView(): void {
    this.documentScanService.reset();
    this.clearImage();
    this.fileError.set('');
  }

  private clearImage(): void {
    const preview = this.filePreview();
    if (preview) URL.revokeObjectURL(preview);
    this.file.set(null);
    this.filePreview.set(null);
  }

  ngOnDestroy(): void {
    this.clearImage();
  }
}
