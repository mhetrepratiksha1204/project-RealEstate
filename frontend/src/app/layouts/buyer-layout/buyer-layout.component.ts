import { Component } from '@angular/core';
import { NAVIGATION } from '../../core/constants';

@Component({ selector: 'ep-buyer-layout', template: '<ep-shell [nav]="nav"></ep-shell>' })
export class BuyerLayoutComponent {
  readonly nav = NAVIGATION.BUYER;
}
