import { Component, inject, input, output } from '@angular/core';
import { ProductImageUpload } from './product-image-upload';

@Component({
  selector: 'app-product-image-picker',
  template: `
    <fieldset [disabled]="disabled() || image.uploading()" [attr.aria-busy]="image.checking() || image.uploading()">
      <legend>Slika proizvoda <span>(opcionalno)</span></legend>

      @if (image.previewUrl(); as preview) {
        <figure>
          <img [src]="preview" alt="Pregled odabrane slike proizvoda" />
          <figcaption>{{ image.file()?.name }}</figcaption>
        </figure>
      } @else if (currentImage(); as current) {
        <figure><img [src]="current" alt="Trenutna slika proizvoda" /></figure>
      }

      <label>
        Odaberite sliku
        <input type="file" accept=".jpg,.jpeg,.png,.webp" (change)="select($event)" />
      </label>
      <p>JPG, PNG ili WEBP do 10 MB</p>
      @if (image.checking()) { <p role="status">Provjera slike…</p> }
      @if (image.uploading()) { <p role="status">Učitavanje slike…</p> }
      @if (image.validationError() || image.uploadError()) {
        <p class="error" role="alert">{{ image.validationError() || image.uploadError() }}</p>
      }
      <div class="actions">
        @if (image.file() || image.validationError() || image.checking()) {
          <button type="button" (click)="image.clear()">Ukloni odabir</button>
        }
        @if (canUpload() && image.file()) {
          <button type="button" class="primary" (click)="uploadRequested.emit()">
            {{ image.uploadError() ? 'Pokušaj ponovo' : 'Učitaj sliku' }}
          </button>
        }
      </div>
    </fieldset>
  `,
  styles: `
    :host { display: block; margin-block: 16px; }
    fieldset { margin: 0; padding: 16px; min-inline-size: 0; border: 1px solid var(--app-border-color); border-radius: 12px; }
    legend { padding: 0 6px; font-weight: 700; }
    legend span, p, figcaption { font-size: .875rem; color: var(--app-muted-text-color); }
    p { margin: 6px 0; }
    figure { margin: 0 0 12px; }
    img { display: block; max-inline-size: 100%; max-block-size: 180px; border-radius: 8px; object-fit: contain; }
    figcaption { margin-top: 4px; overflow-wrap: anywhere; }
    label, input { display: block; max-inline-size: 100%; }
    input { margin-top: 6px; }
    .error { color: var(--app-error-text-color, #b3261e); }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 8px; }
    button { padding: 8px 12px; border: 1px solid var(--app-border-color); border-radius: 8px; font: inherit;
      color: var(--app-primary-color); background: var(--app-surface-color); cursor: pointer; }
    .primary { background: var(--app-primary-color); color: var(--app-on-primary-color); }
    button:disabled { opacity: .55; cursor: default; }
  `,
})
export class ProductImagePickerComponent {
  readonly image = inject(ProductImageUpload);
  readonly disabled = input(false);
  readonly currentImage = input<string | null>(null);
  readonly canUpload = input(false);
  readonly uploadRequested = output<void>();

  select(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (file) void this.image.select(file);
  }
}
