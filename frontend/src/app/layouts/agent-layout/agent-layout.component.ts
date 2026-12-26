import { Component } from '@angular/core';
import { NAVIGATION } from '../../core/constants';

@Component({ selector: 'ep-agent-layout', template: '<ep-shell [nav]="nav"></ep-shell>' })
export class AgentLayoutComponent {
  readonly nav = NAVIGATION.AGENT;
}
