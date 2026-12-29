import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, of, Subject, switchMap, takeUntil, tap } from 'rxjs';
import { AppError, MonthTotal, NamedTotal, Report } from '../../core/models';
import { InsightService } from '../../core/services/insight.service';
import { downloadBlob, monthName, toCsv } from '../../shared/helpers/download';
import { LabelPipe } from '../../shared/pipes';

interface Series { labels: string[]; values: number[]; }

@Component({ selector: 'ep-reports', templateUrl: './reports.component.html' })
export class ReportsComponent implements OnInit, OnDestroy {
  report?: Report;
  loading = true;
  error = '';
  charts: Record<'approval' | 'categories' | 'stages' | 'leads' | 'bookings' | 'collected', Series> = this.series();
  readonly form = this.fb.nonNullable.group({ from: ['', Validators.required], to: ['', Validators.required] });
  private readonly reload$ = new Subject<void>();
  private readonly destroy$ = new Subject<void>();

  constructor(private fb: FormBuilder, private insight: InsightService, private route: ActivatedRoute, private router: Router) {}

  get leadTotal(): number { return this.sum(this.report?.leads.stages); }
  get conversion(): number {
    const won = this.report?.leads.stages.find((s) => s.name === 'CONVERTED')?.total ?? 0;
    return this.leadTotal ? Math.round((won / this.leadTotal) * 100) : 0;
  }
  get confirmed(): number { return this.sum(this.report?.bookings.monthly); }
  get collected(): number { return this.sum(this.report?.payments?.monthly); }
  invoiceTotal(name: string): number { return this.report?.payments?.invoices.find((i) => i.name === name)?.total ?? 0; }

  ngOnInit(): void {
    this.reload$.pipe(
      tap(() => { this.loading = true; this.error = ''; }),
      switchMap(() => {
        const { from, to } = this.route.snapshot.queryParams;
        return this.insight.report({ from, to }).pipe(catchError((err: AppError) => { this.error = err.message; return of(undefined); }));
      }),
      takeUntil(this.destroy$)
    ).subscribe((report) => {
      this.loading = false;
      if (!report) return;
      this.report = report;
      this.charts = this.series(report);
      this.form.setValue({ from: report.from.slice(0, 10), to: report.to.slice(0, 10) });
    });
    this.route.queryParams.pipe(takeUntil(this.destroy$)).subscribe(() => this.reload$.next());
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  retry(): void { this.reload$.next(); }
  apply(): void { if (this.form.valid) this.router.navigate([], { relativeTo: this.route, queryParams: this.form.getRawValue() }); }

  download(): void {
    const r = this.report;
    if (!r) return;
    const label = new LabelPipe();
    const named = (section: string, list: NamedTotal[]) => list.map((i) => [section, label.transform(i.name), i.total]);
    const months = (section: string, list: MonthTotal[]) => list.map((i) => [section, i.month, i.total]);
    const rows: (string | number)[][] = [
      ['Section', 'Item', 'Value'],
      ['Period', 'From', r.from.slice(0, 10)], ['Period', 'To', r.to.slice(0, 10)],
      ...named('Properties by approval', r.properties.approval), ...r.properties.categories.map((c) => ['Properties by category', c.name, c.total]),
      ...named('Leads by stage', r.leads.stages), ...months('Leads by month', r.leads.monthly),
      ...r.leads.agents.flatMap((a) => [['Agent leads', a.name, a.leads], ['Agent conversions', a.name, a.converted]]),
      ...named('Bookings by status', r.bookings.status), ...months('Bookings confirmed by month', r.bookings.monthly),
      ['Rentals', 'Active', r.rentals.active], ['Rentals', 'Ended', r.rentals.ended],
      ...(r.payments ? [...named('Invoiced by status (INR)', r.payments.invoices), ...months('Collected by month (INR)', r.payments.monthly), ...named('Collected by method (INR)', r.payments.methods)] : []),
    ];
    downloadBlob(new Blob([toCsv(rows)], { type: 'text/csv' }), `real-estate-report-${r.from.slice(0, 10)}-to-${r.to.slice(0, 10)}.csv`);
  }

  private sum(list: { total: number }[] = []): number { return list.reduce((total, item) => total + item.total, 0); }

  private series(r?: Report) {
    const label = new LabelPipe();
    const named = (list: NamedTotal[] = []): Series => ({ labels: list.map((i) => label.transform(i.name)), values: list.map((i) => i.total) });
    const months = (list: MonthTotal[] = []): Series => ({ labels: list.map((i) => monthName(i.month)), values: list.map((i) => i.total) });
    return {
      approval: named(r?.properties.approval), categories: named(r?.properties.categories), stages: named(r?.leads.stages),
      leads: months(r?.leads.monthly), bookings: months(r?.bookings.monthly), collected: months(r?.payments?.monthly),
    };
  }
}
