import { Component } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormControl, Validators } from '@angular/forms';
import { RouterTestingModule } from '@angular/router/testing';
import { text } from '../../../testing';
import { AuthService } from '../../core/services/auth.service';
import { SharedModule } from '../shared.module';

@Component({
  template: `
    <ep-state [loading]="loading" [error]="error" [empty]="empty" emptyTitle="No homes" (retry)="retried = true"><p class="content">Homes</p></ep-state>
    <ep-pagination [meta]="{ page: 2, limit: 10, total: 25, pages: 3 }" (change)="page = $event"></ep-pagination>
    <ep-field-error [control]="name" label="Name"></ep-field-error>
    <ep-star-input [formControl]="stars"></ep-star-input>
    <ep-status value="IN_PROGRESS"></ep-status>
    <ep-wait-hint [waiting]="waiting"></ep-wait-hint>
    <ep-modal *ngIf="open" heading="Edit" (closed)="open = false"><input id="field"></ep-modal>
    <b *epCan="'leads:manage'" class="allowed"></b><b *epCan="'users:manage'" class="denied"></b>
  `,
})
class HostComponent {
  loading = false; error = ''; empty = false; retried = false; page = 0; open = false; waiting = false;
  name = new FormControl('', [Validators.required, Validators.minLength(3)]);
  stars = new FormControl(0);
}

describe('shared components', () => {
  let fixture: ComponentFixture<HostComponent>;
  const $ = (selector: string) => fixture.nativeElement.querySelector(selector) as HTMLElement;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [SharedModule, RouterTestingModule], declarations: [HostComponent],
      providers: [{ provide: AuthService, useValue: { can: (p: string) => p === 'leads:manage' } }],
    });
    fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
  });

  const update = (change: Partial<HostComponent>) => { Object.assign(fixture.componentInstance, change); fixture.detectChanges(); };

  it('shows exactly one of loading, error, empty or content', () => {
    expect($('.content')).toBeTruthy();
    update({ loading: true });
    expect([!!$('.skeletons'), !!$('.content')]).toEqual([true, false]);
    update({ loading: false, error: 'Server down', empty: true });
    expect(text($('.state'))).toContain('Server down');
    ($('.state button') as HTMLButtonElement).click();
    expect(fixture.componentInstance.retried).toBeTrue();
    update({ error: '' });
    expect(text($('.state'))).toContain('No homes');
  });

  it('pages through results', () => {
    expect(text($('.pager span'))).toBe('11–20 of 25');
    fixture.nativeElement.querySelectorAll('.pager button')[1].click();
    expect(fixture.componentInstance.page).toBe(3);
  });

  it('explains a field error only after the field was visited', () => {
    expect($('.field-error')).toBeNull();
    fixture.componentInstance.name.markAsTouched();
    fixture.detectChanges();
    expect(text($('.field-error'))).toBe('Name is required');
    fixture.componentInstance.name.setValue('A');
    fixture.detectChanges();
    expect(text($('.field-error'))).toBe('Name needs at least 3 characters');
  });

  it('works as a star rating form control', () => {
    fixture.nativeElement.querySelectorAll('.star-input input')[3].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.stars.value).toBe(4);
    expect(fixture.nativeElement.querySelectorAll('.star-input .fa-solid').length).toBe(4);
  });

  it('pairs each status with words, not only colour', () => expect(text($('.status-info'))).toBe('In progress'));

  it('hides what the role may not do', () => expect([!!$('.allowed'), !!$('.denied')]).toEqual([true, false]));

  it('explains long waits only', fakeAsync(() => {
    update({ waiting: true }); tick(3000); fixture.detectChanges();
    expect($('.wait-hint')).toBeNull();
    tick(1500); fixture.detectChanges();
    expect(text($('.wait-hint'))).toContain('starting up');
    update({ waiting: false });
    expect($('.wait-hint')).toBeNull();
  }));

  it('focuses the first field of a dialog and closes on Escape', () => {
    document.body.appendChild(fixture.nativeElement);
    update({ open: true });
    expect(document.activeElement?.id).toBe('field');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect($('[role=dialog]')).toBeNull();
  });
});
