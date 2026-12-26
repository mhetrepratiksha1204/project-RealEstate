import { Directive, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { BehaviorSubject, catchError, combineLatest, debounceTime, distinctUntilChanged, Observable, of, Subject, switchMap, takeUntil } from 'rxjs';
import { AppError, Page, PageMeta } from '../../core/models';

/**
 * Base for list pages. Filters live in the URL, so they survive reload, can be linked to,
 * and work with the back button. Subclasses only say how to fetch a page.
 */
@Directive()
export abstract class PagedList<T> implements OnInit, OnDestroy {
  items: T[] = [];
  meta: PageMeta = { page: 1, limit: 10, total: 0, pages: 1 };
  filters: Params = {};
  loading = true;
  error = '';

  protected readonly destroy$ = new Subject<void>();
  private readonly refresh$ = new BehaviorSubject<void>(undefined);
  private readonly search$ = new Subject<string>();

  constructor(protected route: ActivatedRoute, protected router: Router) {}

  protected abstract fetch(filters: Params): Observable<Page<T>>;

  ngOnInit(): void {
    combineLatest([this.route.queryParams, this.refresh$])
      .pipe(
        switchMap(([params]) => {
          this.filters = params;
          this.loading = true;
          this.error = '';
          return this.fetch(params).pipe(
            catchError((err: AppError) => {
              this.error = err.message;
              return of(null);
            })
          );
        }),
        takeUntil(this.destroy$)
      )
      .subscribe((page) => {
        this.loading = false;
        this.items = page?.items ?? [];
        if (page) this.meta = page.meta;
      });

    this.search$.pipe(debounceTime(350), distinctUntilChanged(), takeUntil(this.destroy$)).subscribe((q) => this.setFilter({ q }));
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  reload(): void { this.refresh$.next(); }
  search(event: Event): void { this.search$.next((event.target as HTMLInputElement).value.trim()); }
  pick(key: string, event: Event): void { this.setFilter({ [key]: (event.target as HTMLSelectElement).value }); }
  goTo(page: number): void { this.navigate({ page }); }
  /** Changes filters and returns to the first page; empty values leave the URL. */
  setFilter(change: Params): void { this.navigate({ ...change, page: null }); }

  private navigate(change: Params): void {
    const queryParams = Object.fromEntries(Object.entries(change).map(([k, v]) => [k, v === '' ? null : v]));
    this.router.navigate([], { relativeTo: this.route, queryParams, queryParamsHandling: 'merge' });
  }
}
