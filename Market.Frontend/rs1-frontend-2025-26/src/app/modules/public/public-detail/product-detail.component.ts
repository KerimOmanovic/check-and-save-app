import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { ProductsApiService } from '../../../api-services/products/products-api.service';
import { CurrentUserService } from '../../../core/services/auth/current-user.service';

@Component({
  selector: 'app-product-detail',
  standalone: false,
  templateUrl: './product-detail.component.html',
  styleUrl: './product-detail.component.scss',
})
export class ProductDetailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly productsApi = inject(ProductsApiService);
  private readonly router = inject(Router);
  protected readonly isAuthenticated = inject(CurrentUserService).isAuthenticated;
  protected get loginParams() { return { returnUrl: this.router.url }; }

  protected readonly productState$ = this.route.paramMap.pipe(
    switchMap((params) => {
      const id = Number(params.get('id'));
      if (!Number.isSafeInteger(id) || id <= 0) {
        return of({ status: 'error' as const, message: 'Proizvod nije pronađen.' });
      }

      return this.productsApi.compare([id]).pipe(
        map(({ products }) => {
          const product = products.find((item) => item.id === id);
          if (!product) return { status: 'error' as const, message: 'Proizvod nije pronađen.' };

          const imageUrl = product.imageURL?.trim();
          const prices = product.prices.flatMap(({ amount }) => amount == null ? [] : [amount]);
          return {
            status: 'ready' as const,
            product,
            images: imageUrl && imageUrl !== 'placeholder' ? [imageUrl] : [],
            price: prices.length > 0 ? Math.min(...prices) : null,
          };
        }),
        startWith({ status: 'loading' as const }),
        catchError((error) => of({
          status: 'error' as const,
          message: error.status === 404 ? 'Proizvod nije pronađen.' : 'Greška pri učitavanju proizvoda.',
        })),
      );
    }),
  );
}
