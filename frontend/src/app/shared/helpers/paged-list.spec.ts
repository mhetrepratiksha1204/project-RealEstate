import { fakeAsync, tick } from '@angular/core/testing';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { Page } from '../../core/models';
import { PagedList } from './paged-list';

class TestList extends PagedList<string> {
  calls: Params[] = [];
  reply: Observable<Page<string>> = of({ items: ['a'], meta: { page: 1, limit: 10, total: 1, pages: 1 } });
  protected fetch(filters: Params) { this.calls.push(filters); return this.reply; }
}

describe('PagedList', () => {
  let params: BehaviorSubject<Params>;
  const router = jasmine.createSpyObj<Router>('Router', ['navigate']);
  let list: TestList;

  beforeEach(() => {
    router.navigate.calls.reset();
    params = new BehaviorSubject<Params>({ status: 'DUE' });
    list = new TestList({ queryParams: params } as unknown as ActivatedRoute, router);
    list.ngOnInit();
  });
  afterEach(() => list.ngOnDestroy());

  it('loads with the filters in the address', () => {
    expect(list.calls).toEqual([{ status: 'DUE' }]);
    expect(list.items).toEqual(['a']);
    expect(list.loading).toBeFalse();
  });

  it('shows an error, then recovers on retry', () => {
    const good = list.reply;
    list.reply = throwError(() => ({ status: 500, message: 'Broken' }));
    list.reload();
    expect([list.error, list.items.length]).toEqual(['Broken', 0]);
    list.reply = good;
    list.reload();
    expect([list.error, list.items.length]).toEqual(['', 1]);
  });

  it('returns to the first page when a filter changes, and drops empty filters', () => {
    list.setFilter({ status: '' });
    expect(router.navigate.calls.mostRecent().args[1]?.queryParams).toEqual({ status: null, page: null });
  });

  it('waits for typing to stop before searching', fakeAsync(() => {
    const type = (value: string) => list.search({ target: { value } } as unknown as Event);
    type('p'); tick(100); type('pune '); tick(400);
    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(router.navigate.calls.mostRecent().args[1]?.queryParams).toEqual({ q: 'pune', page: null });
  }));

  it('stops listening once destroyed', () => {
    list.ngOnDestroy();
    params.next({ status: 'PAID' });
    expect(list.calls.length).toBe(1);
  });
});
