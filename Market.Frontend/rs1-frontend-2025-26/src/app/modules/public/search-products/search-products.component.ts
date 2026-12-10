import { afterNextRender, Component, DestroyRef, inject, OnInit } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, forkJoin, of } from 'rxjs';
import { ToasterService } from '../../../core/services/toaster.service';
import { CurrentUserService } from '../../../core/services/auth/current-user.service';
import { FavoritesService } from '../../shared/services/favorites.services';
import { ProductsApiService } from '../../../api-services/products/products-api.service';
import { ListProductsQuery } from '../../../api-services/products/products-api.models';
import { CategoriesApiService } from '../../../api-services/category/category-api.service';
import { allItemsPaging } from '../../../core/models/paging/paging-utils';
import { ComparisonService } from '../services/comparison.service';

interface ProductCard {
  id: number;
  name: string;
  categoryId: number;
  category: string;
  store: string;
  price: number | null;
  image: string | null;
}

@Component({
  selector: 'app-search-products',
  standalone: false,
  templateUrl: './search-products.component.html',
  styleUrl: './search-products.component.scss',
})
export class SearchProductsComponent implements OnInit {
  private readonly destroyRef = inject(DestroyRef);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly productsApi = inject(ProductsApiService);
  private readonly categoriesApi = inject(CategoriesApiService);
  private readonly favorites = inject(FavoritesService);
  private readonly toaster = inject(ToasterService);
  private readonly comparison = inject(ComparisonService);

  protected readonly isAuthenticated = inject(CurrentUserService).isAuthenticated;
  protected readonly selectedIds$ = this.comparison.selectedProductIds$;
  protected readonly loginParams = { returnUrl: '/#katalog' };
  protected query = '';
  protected categoryId: number | null = null;
  protected categories: { id: number; name: string }[] = [];
  protected filteredProducts: ProductCard[] = [];
  protected loading = true;
  protected loadError = false;
  private products: ProductCard[] = [];

  constructor() {
    afterNextRender(() => {
      if (this.route.snapshot.fragment === 'katalog') {
        document.getElementById('katalog')?.scrollIntoView();
      }
    });
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  protected setCategory(id: number | null): void {
    this.categoryId = id;
    this.filterProducts();
  }

  protected filterProducts(): void {
    const term = this.query.trim().toLocaleLowerCase('bs');
    this.filteredProducts = this.products.filter((product) =>
      (this.categoryId === null || product.categoryId === this.categoryId) &&
      product.name.toLocaleLowerCase('bs').includes(term),
    );
  }

  protected openProduct(id: number, event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      this.toggleComparison(id);
    }
  }

  protected toggleComparison(id: number): void {
    this.comparison.toggleProduct(id);
  }

  protected showComparison(): void {
    document.getElementById('poredjenje')?.scrollIntoView({ block: 'start' });
  }

  protected isFavorite(name: string): boolean {
    return this.favorites.isFavorite(name);
  }

  protected toggleFavorite(product: ProductCard): void {
    if (!this.isAuthenticated()) {
      this.router.navigate(['/auth/login'], { queryParams: this.loginParams });
      return;
    }

    this.favorites.toggle(product.name, {
      publicId: String(product.id),
      price: product.price,
      imageUrl: product.image,
    });
    this.toaster.success(this.isFavorite(product.name)
      ? 'Proizvod je dodan u omiljene.'
      : 'Proizvod je uklonjen iz omiljenih.');
  }

  protected loadProducts(): void {
    this.loading = true;
    this.loadError = false;
    const request = new ListProductsQuery();
    request.paging = allItemsPaging;

    forkJoin({
      products: this.productsApi.list(request),
      categories: this.categoriesApi.list({ paging: allItemsPaging }).pipe(
        catchError(() => of({ items: [] })),
      ),
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: ({ products, categories }) => {
        const categoryNames = new Map(categories.items.map(({ id, name }) => [id, name]));
        this.products = products.items.map((item) => {
          const image = (item.imageURL ?? item.imageUrl)?.trim();
          return {
            id: item.id,
            name: item.name,
            categoryId: item.categoryEntityId,
            category: categoryNames.get(item.categoryEntityId) ?? '',
            store: item.storeLabel || 'Nepoznata prodavnica',
            price: item.lowestPrice ?? null,
            image: image && image !== 'placeholder' ? image : null,
          };
        });
        const categoryIds = new Set(this.products.map((product) => product.categoryId));
        this.categories = categories.items.filter(({ id }) => categoryIds.has(id));
        this.filterProducts();
        this.loading = false;
      },
      error: () => {
        this.loading = false;
        this.loadError = true;
      },
    });
  }
}
