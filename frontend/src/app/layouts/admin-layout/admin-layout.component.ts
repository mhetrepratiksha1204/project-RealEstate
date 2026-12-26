import { Component } from '@angular/core';
import { NAVIGATION } from '../../core/constants';

@Component({ selector: 'ep-admin-layout', template: '<ep-shell [nav]="nav"></ep-shell>' })
export class AdminLayoutComponent {
  readonly nav = NAVIGATION.ADMIN;
}
