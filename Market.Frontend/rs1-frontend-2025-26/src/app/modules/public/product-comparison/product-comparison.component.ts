import { Component, inject, Input, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { ProductsApiService } from '../../../api-services/products/products-api.service';
import { CompareProductDto, CompareStorePriceDto } from '../../../api-services/products/products-api.models';
import { CurrentUserService } from '../../../core/services/auth/current-user.service';
import { ComparisonService } from '../services/comparison.service';

interface ComparisonRow {
  product: CompareProductDto;
  offer: CompareStorePriceDto;
  image: string | null;
}

@Component({
  selector: 'app-product-comparison',
  standalone: false,
  templateUrl: './product-comparison.component.html',
  styleUrl: './product-comparison.component.scss',
})
export class ProductComparisonComponent implements OnInit {
  @Input() embedded = false;
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly comparison = inject(ComparisonService);
  private readonly productsApi = inject(ProductsApiService);

  protected readonly isAuthenticated = inject(CurrentUserService).isAuthenticated;
  protected get returnUrl(): string { return this.embedded ? '/#katalog' : this.router.url; }

  protected readonly state$ = this.comparison.selectedProductIds$.pipe(
    switchMap((ids) => {
      if (!ids.length) return of({ status: 'empty' as const, ids });
      return this.productsApi.compare(ids).pipe(
        map(({ products }) => {
          const rows: ComparisonRow[] = products.flatMap((product) => {
            const image = product.imageURL?.trim();
            return product.prices.map((offer) => ({
              product, offer, image: image && image !== 'placeholder' ? image : null,
            }));
          });
          if (this.isAuthenticated()) {
            rows.sort((a, b) => (a.offer.amount ?? Infinity) - (b.offer.amount ?? Infinity));
          }
          const best = this.isAuthenticated() ? rows.find((row) => row.offer.amount != null) : undefined;
          return { status: 'ready' as const, ids, rows, best };
        }),
        startWith({ status: 'loading' as const, ids }),
        catchError(() => of({ status: 'error' as const, ids })),
      );
    }),
  );

  ngOnInit(): void {
    if (this.embedded) return;
    const ids = ['leftId', 'rightId'].map((key) => Number(this.route.snapshot.paramMap.get(key)));
    const routeIds = ids.filter((id) => Number.isSafeInteger(id) && id > 0);
    if (routeIds.length) this.comparison.setSelectedProductIds(routeIds);
  }

  protected clear(): void {
    this.comparison.clear();
    if (!this.embedded) this.router.navigate(['/']);
  }
}
