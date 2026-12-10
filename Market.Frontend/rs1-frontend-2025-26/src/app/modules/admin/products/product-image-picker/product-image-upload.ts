import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { finalize, tap } from 'rxjs';
import { ProductsApiService } from '../../../../api-services/products/products-api.service';

const maxImageBytes = 10 * 1024 * 1024;

@Injectable()
export class ProductImageUpload implements OnDestroy {
  private readonly api = inject(ProductsApiService);
  private objectUrl: string | null = null;
  readonly file = signal<File | null>(null);
  readonly previewUrl = signal<string | null>(null);
  readonly validationError = signal<string | null>(null);
  readonly uploadError = signal<string | null>(null);
  readonly checking = signal(false);
  readonly uploading = signal(false);

  async select(file: File): Promise<void> {
    this.clear();
    const extension = file.name.match(/\.(jpe?g|png|webp)$/i)?.[1].toLowerCase();
    if (!extension) {
      this.validationError.set('Odaberite sliku u formatu JPG, PNG ili WEBP.');
      return;
    }
    if (!file.size || file.size > maxImageBytes) {
      this.validationError.set('Slika mora biti veća od 0 i manja ili jednaka 10 MB.');
      return;
    }

    const url = URL.createObjectURL(file);
    this.objectUrl = url;
    this.checking.set(true);
    try {
      const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      if (!this.matchesFormat(bytes, extension)) throw new Error('Invalid image signature');
      if (this.objectUrl !== url) return;

      const image = new Image();
      image.src = url;
      await image.decode();

      if (this.objectUrl === url) {
        this.file.set(file);
        this.previewUrl.set(url);
        this.checking.set(false);
      }
    } catch {
      if (this.objectUrl === url) {
        this.clear();
        this.validationError.set('Datoteka je oštećena ili njen sadržaj ne odgovara formatu slike.');
      }
    }
  }

  clear(): void {
    if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    this.objectUrl = null;
    this.file.set(null);
    this.previewUrl.set(null);
    this.validationError.set(null);
    this.uploadError.set(null);
    this.checking.set(false);
  }

  upload(productId: number, file: File) {
    this.uploading.set(true);
    this.uploadError.set(null);
    return this.api.uploadImage(productId, file).pipe(
      tap({
        next: () => this.clear(),
        error: () => {
          this.uploadError.set('Slika nije učitana. Pokušajte ponovo ili odaberite drugu sliku.');
        },
      }),
      finalize(() => { this.uploading.set(false); }),
    );
  }

  ngOnDestroy(): void {
    this.clear();
  }

  private matchesFormat(bytes: Uint8Array, extension: string): boolean {
    if (extension === 'png') {
      return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
    }
    if (extension === 'webp') {
      const tag = (start: number) => String.fromCharCode(...bytes.slice(start, start + 4));
      return tag(0) === 'RIFF' && tag(8) === 'WEBP';
    }
    return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  }
}
