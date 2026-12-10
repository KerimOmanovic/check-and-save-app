import { DecimalPipe } from '@angular/common';
import { Component, inject, Input } from '@angular/core';
import { CurrentUserService } from '../../../core/services/auth/current-user.service';

@Component({
  selector: 'app-catalog-price',
  imports: [DecimalPipe],
  template: `
    @if (!isAuthenticated()) {
      <span class="locked" role="img" aria-label="Cijena dostupna nakon prijave">
        <span class="lock" aria-hidden="true"></span>
        <span class="blur" aria-hidden="true">••,•• KM</span>
      </span>
    } @else if (amount !== null) {
      <strong>{{ amount | number:'1.2-2' }} KM</strong>
    } @else {
      <span class="muted">Nema cijene</span>
    }
  `,
  styles: `
    :host { color: var(--app-primary-color); white-space: nowrap; }
    .locked { display: inline-flex; align-items: center; gap: 7px; font-weight: 700; }
    .lock {
      position: relative; display: inline-block; box-sizing: border-box;
      width: 12px; height: 9px; margin-top: 4px; border: 1.5px solid currentColor; border-radius: 2px;
    }
    .lock::before {
      content: ''; position: absolute; width: 5px; height: 6px; left: 50%; bottom: 100%;
      transform: translateX(-50%); border: 1.5px solid currentColor;
      border-bottom: 0; border-radius: 4px 4px 0 0;
    }
    .blur { filter: blur(3px); user-select: none; }
    .muted { color: var(--app-muted-text-color); font-size: 0.875rem; }
  `,
})
export class CatalogPriceComponent {
  @Input() amount: number | null = null;
  protected readonly isAuthenticated = inject(CurrentUserService).isAuthenticated;
}
