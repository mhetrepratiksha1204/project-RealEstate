import { Component } from '@angular/core';
import { NAVIGATION } from '../../core/constants';

@Component({ selector: 'ep-seller-layout', template: '<ep-shell [nav]="nav"></ep-shell>' })
export class SellerLayoutComponent {
  readonly nav = NAVIGATION.SELLER;
}
