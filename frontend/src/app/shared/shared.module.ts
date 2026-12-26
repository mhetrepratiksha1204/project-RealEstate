import { CommonModule } from '@angular/common';
import { NgModule } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { BarChartComponent } from './components/bar-chart.component';
import { FieldErrorComponent } from './components/field-error.component';
import { ModalComponent } from './components/modal.component';
import { PageHeaderComponent } from './components/page-header.component';
import { PaginationComponent } from './components/pagination.component';
import { PropertyCardComponent } from './components/property-card.component';
import { StarInputComponent, StarsComponent } from './components/stars.component';
import { StateComponent } from './components/state.component';
import { StatusComponent } from './components/status.component';
import { DIRECTIVES } from './directives';
import { PIPES } from './pipes';

const COMPONENTS = [
  BarChartComponent, FieldErrorComponent, ModalComponent, PageHeaderComponent, PaginationComponent, PropertyCardComponent, StarInputComponent, StarsComponent, StateComponent, StatusComponent,
];

@NgModule({
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  declarations: [COMPONENTS, PIPES, DIRECTIVES],
  exports: [CommonModule, RouterModule, ReactiveFormsModule, COMPONENTS, PIPES, DIRECTIVES],
})
export class SharedModule {}
