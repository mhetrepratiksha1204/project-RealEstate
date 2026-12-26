import { AfterViewInit, Component, ElementRef, Input, OnChanges, OnDestroy, ViewChild } from '@angular/core';
import { BarController, BarElement, CategoryScale, Chart, LinearScale, Tooltip } from 'chart.js';
import { MoneyPipe } from '../pipes';

Chart.register(BarController, BarElement, CategoryScale, LinearScale, Tooltip);

/** Single-series bar chart. One hue, since length alone carries the value. */
@Component({
  selector: 'ep-bar-chart',
  template: `
    <div class="chart" aria-hidden="true"><canvas #canvas></canvas></div>
    <table class="sr-only">
      <caption>{{ caption }}</caption>
      <tr *ngFor="let label of labels; let i = index"><th scope="row">{{ label }}</th><td>{{ show(values[i]) }}</td></tr>
    </table>
  `,
})
export class BarChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() labels: string[] = [];
  @Input() values: number[] = [];
  @Input() caption = '';
  @Input() horizontal = false;
  /** Formats values as rupees. */
  @Input() money = false;
  @ViewChild('canvas') canvas!: ElementRef<HTMLCanvasElement>;
  private chart?: Chart;

  show(value: number): string { return this.money ? new MoneyPipe().transform(value) : value.toLocaleString('en-IN'); }

  ngAfterViewInit(): void { this.draw(); }
  ngOnChanges(): void { if (this.chart) this.draw(); }
  ngOnDestroy(): void { this.chart?.destroy(); }

  private draw(): void {
    this.chart?.destroy();
    const font = { family: 'Manrope', size: 12 };
    const valueAxis = { beginAtZero: true, suggestedMax: this.money ? undefined : 4, grid: { color: '#E8EDF4', drawBorder: false }, ticks: { precision: 0, maxTicksLimit: 5, color: '#64748B', font, callback: (v: string | number) => this.show(Number(v)) } };
    const nameAxis = { grid: { display: false, drawBorder: false }, ticks: { color: '#334155', font } };
    this.chart = new Chart(this.canvas.nativeElement, {
      type: 'bar',
      data: { labels: this.labels, datasets: [{ label: this.caption, data: this.values, backgroundColor: '#2563EB', hoverBackgroundColor: '#172554', borderRadius: 4, maxBarThickness: this.horizontal ? 16 : 32 }] },
      options: {
        indexAxis: this.horizontal ? 'y' : 'x',
        maintainAspectRatio: false,
        animation: false,
        interaction: { mode: 'index', axis: this.horizontal ? 'y' : 'x', intersect: false },
        plugins: { tooltip: { callbacks: { label: (item) => `${this.caption}: ${this.show(Number(item.raw))}` }, displayColors: false, backgroundColor: '#172554', padding: 10, titleFont: font, bodyFont: font } },
        scales: this.horizontal ? { x: valueAxis, y: nameAxis } : { x: nameAxis, y: valueAxis },
      },
    });
  }
}
