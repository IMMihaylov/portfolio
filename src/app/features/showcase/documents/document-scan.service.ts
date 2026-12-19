import { DestroyRef, Injectable, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { BehaviorSubject, Observable, Subject, of, switchMap } from 'rxjs';
import type { Worker } from 'tesseract.js';
import {
  DocumentType,
  ExtractedField,
  extractDocumentFields,
} from '../structure/document.structure';

export interface ScanState {
  stage: 'idle' | 'loading' | 'recognizing' | 'review' | 'error' | 'applied';
  progress: number;
  fields: readonly ExtractedField[];
  rawText: string;
  message: string;
}

interface ScanRequest {
  type: DocumentType;
  source: string | File;
}

const initialScan: ScanState = {
  stage: 'idle',
  progress: 0,
  fields: [],
  rawText: '',
  message: '',
};

@Injectable()
export class DocumentScanService {
  private readonly destroyRef = inject(DestroyRef);
  private readonly state = new BehaviorSubject<ScanState>(initialScan);
  private readonly requests = new Subject<ScanRequest | null>();
  readonly scan$ = this.state.asObservable();

  constructor() {
    this.requests
      .pipe(
        switchMap((request) => (request ? this.recognize$(request) : of(initialScan))),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((state) => this.state.next(state));
  }

  scan(type: DocumentType, source: string | File): void {
    this.requests.next({ type, source });
  }

  reset(): void {
    this.requests.next(null);
  }

  editField(key: string, value: string): void {
    const state = this.state.value;
    if (state.stage !== 'review') return;
    this.state.next({
      ...state,
      fields: state.fields.map((field) => (field.key === key ? { ...field, value } : field)),
    });
  }

  markApplied(): void {
    const state = this.state.value;
    if (state.stage === 'review')
      this.state.next({
        ...initialScan,
        stage: 'applied',
        progress: 100,
        message: 'Fields added to the inspection.',
      });
  }

  private recognize$(request: ScanRequest): Observable<ScanState> {
    return new Observable((subscriber) => {
      let worker: Worker | undefined;
      let cancelled = false;
      subscriber.next({ ...initialScan, stage: 'loading', message: 'Loading recognition model…' });
      const recognize = async () => {
        try {
          const { createWorker, OEM, PSM } = await import('tesseract.js');
          if (cancelled) return;
          const root = new URL('ocr/', document.baseURI);
          worker = await createWorker('eng', OEM.LSTM_ONLY, {
            workerPath: new URL('worker.min.js', root).href,
            corePath: new URL('core/', root).href,
            langPath: new URL('lang/', root).href,
            workerBlobURL: false,
            logger: (event) => {
              if (cancelled || event.status !== 'recognizing text') return;
              subscriber.next({
                ...initialScan,
                stage: 'recognizing',
                progress: Math.round(event.progress * 100),
                message: 'Recognizing text…',
              });
            },
          });
          if (cancelled) return;
          await worker.setParameters({ tessedit_pageseg_mode: PSM.AUTO });
          subscriber.next({ ...initialScan, stage: 'recognizing', message: 'Recognizing text…' });
          const { data } = await worker.recognize(request.source);
          if (cancelled) return;
          if (!data.text.trim()) {
            subscriber.next({
              ...initialScan,
              stage: 'error',
              message: 'No readable text detected. Try a clearer image.',
            });
          } else {
            subscriber.next({
              stage: 'review',
              progress: 100,
              fields: extractDocumentFields(request.type, data.text),
              rawText: data.text,
              message: 'Review the extracted details before applying.',
            });
          }
          subscriber.complete();
        } catch {
          if (!cancelled) {
            subscriber.next({
              ...initialScan,
              stage: 'error',
              message: 'The scan could not be completed. Try again or choose another image.',
            });
            subscriber.complete();
          }
        } finally {
          if (worker) {
            await worker.terminate().catch(() => undefined);
            worker = undefined;
          }
        }
      };
      void recognize();
      return () => {
        cancelled = true;
        if (worker) {
          void worker.terminate().catch(() => undefined);
          worker = undefined;
        }
      };
    });
  }
}
