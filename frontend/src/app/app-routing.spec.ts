import { Route } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { APP_BASE_HREF } from '@angular/common';
import { Router } from '@angular/router';
import { AppRoutingModule } from './app-routing.module';
import { NAVIGATION, ROLE_HOME } from './core/constants';
import { RoleKey } from './core/models';

describe('routes', () => {
  let config: Route[];
  const area = (role: RoleKey) => config.find((r) => `/${r.path}` === ROLE_HOME[role]) as Route;

  beforeEach(() => {
    TestBed.configureTestingModule({ imports: [AppRoutingModule], providers: [{ provide: APP_BASE_HREF, useValue: '/' }] });
    config = TestBed.inject(Router).config;
  });

  (Object.keys(NAVIGATION) as RoleKey[]).forEach((role) => {
    it(`has a page for every ${role} menu item, and guards the area`, () => {
      const paths = (area(role).children ?? []).map((r) => r.path);
      expect(NAVIGATION[role].map((item) => item.path.split('/')[0]).filter((p) => !paths.includes(p))).toEqual([]);
      expect(area(role).canActivate?.length).toBe(2);
      expect(area(role).data?.['role']).toBe(role);
      expect(paths[paths.length - 1]).toBe('**');
    });
  });

  it('loads every page on demand without error', async () => {
    const pages = config.flatMap((r) => [r, ...(r.children ?? [])]).filter((r) => r.loadChildren);
    const modules = await Promise.all(pages.map((r) => (r.loadChildren as () => Promise<unknown>)()));
    expect(modules.every(Boolean)).toBeTrue();
    expect(modules.length).toBeGreaterThan(40);
  });
});
