import { ChangeDetectionStrategy, Component, input } from '@angular/core';

@Component({
  selector: 'app-tire-glyph',
  template: `
    <span
      aria-hidden="true"
      class="relative inline-flex h-14 w-6 shrink-0 overflow-hidden rounded-[7px] border border-black/10 shadow-sm"
      [class.bg-teal]="recorded()"
      [class.bg-slate-400]="!recorded()"
    >
      <span
        class="w-1/2 border-r border-white/60 bg-[repeating-linear-gradient(45deg,transparent_0px,transparent_5px,rgba(255,255,255,0.65)_5px,rgba(255,255,255,0.65)_7px)]"
      ></span>
      <span
        class="w-1/2 bg-[repeating-linear-gradient(-45deg,transparent_0px,transparent_5px,rgba(255,255,255,0.65)_5px,rgba(255,255,255,0.65)_7px)]"
      ></span>
    </span>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TireGlyphComponent {
  readonly recorded = input(false);
}
