import { TestBed } from '@angular/core/testing';
import { provideStore } from '@ngrx/store';
import { vi } from 'vitest';
import { App } from './app';
import { uiReducer } from './store/ui/ui.reducer';

describe('App', () => {
  beforeEach(async () => {
    // jsdom does not expose IntersectionObserver. The real viewport trigger is browser-tested.
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
      },
    );
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideStore({ ui: uiReducer })],
    }).compileComponents();
  });

  afterEach(() => vi.unstubAllGlobals());

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('should render the portfolio and inspection showcase', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Ivan Mihaylov');
    expect(compiled.querySelector('#work')?.textContent).toContain('Vehicle handover');
  });

  it('navigates to tire inspection and edits the axle configuration', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const click = (label: string) => {
      const button = Array.from(compiled.querySelectorAll('button')).find(
        (item) => item.textContent?.trim() === label || item.getAttribute('aria-label') === label,
      );
      expect(button).toBeTruthy();
      button!.click();
      fixture.detectChanges();
    };
    click('Tire inspection');
    expect(compiled.querySelector('app-tire-inspection')?.textContent).toContain('Axle 2');
    compiled
      .querySelector<HTMLButtonElement>('[aria-label="Axle 2 Left outer, unmeasured"]')!
      .click();
    fixture.detectChanges();
    const depth = compiled.querySelector<HTMLInputElement>('input[formControlName="treadDepth"]')!;
    depth.value = '5.2';
    depth.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    click('Save tire');
    expect(compiled.querySelector('app-tire-inspection')?.textContent).toContain('5.2 mm');
    click('Twin tires');
    expect(compiled.querySelector('app-tire-inspection')?.textContent).toContain('Twin wheels');
    click('Damage inspection');
    expect(compiled.querySelector('app-tire-inspection')).toBeNull();
    click('Tire inspection');
    expect(compiled.querySelector('app-tire-inspection')?.textContent).toContain('Twin wheels');
  });

  it('opens the document scan view and selects a different document type', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const click = (label: string) => {
      Array.from(compiled.querySelectorAll('button'))
        .find(
          (button) =>
            button.textContent?.trim() === label || button.getAttribute('aria-label') === label,
        )!
        .click();
      fixture.detectChanges();
    };
    click('AI document scan');
    expect(compiled.querySelector('app-document-scan')?.textContent).toContain('Full name');
    click('Vehicle registration');
    expect(compiled.querySelector('app-document-scan')?.textContent).toContain('VIN');
    click('Work order');
    expect(compiled.querySelector('app-document-scan')?.textContent).toContain('Odometer');
  });

  it('explains the selected client architecture and preserves damage findings across views', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    const architecture = compiled.querySelector('#about')!;
    Array.from(architecture.querySelectorAll('button'))
      .find((button) => button.textContent?.trim() === 'Fleet')!
      .click();
    fixture.detectChanges();
    expect(architecture.querySelector('[aria-live="polite"]')?.textContent).toContain(
      'return location',
    );
    const work = compiled.querySelector('#work')!;
    const click = (label: string) => {
      Array.from(work.querySelectorAll('button'))
        .find(
          (button) =>
            button.getAttribute('aria-label') === label || button.textContent?.trim() === label,
        )!
        .click();
      fixture.detectChanges();
    };
    click('Left door');
    click('+ Save finding');
    click('Tire inspection');
    click('Damage inspection');
    expect(work.querySelector('app-damage-inspection')?.textContent).toContain('Left door');
    expect(work.querySelector('app-damage-inspection')?.textContent).toContain('1 findings');
  });
});
