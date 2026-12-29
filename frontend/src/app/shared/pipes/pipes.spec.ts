import { environment } from '../../../environments/environment';
import { LabelPipe, MoneyPipe, PhotoPipe, PlacePipe, TimeAgoPipe } from '.';

describe('pipes', () => {
  it('shortens rupees to lakh and crore', () => {
    const money = new MoneyPipe();
    expect(money.transform(48_500_000)).toBe('₹4.85 Cr');
    expect(money.transform(1_180_000)).toBe('₹11.8 L');
    expect(money.transform(52_000)).toBe('₹52,000');
    expect(money.transform(null)).toBe('₹0');
  });

  it('keeps rent exact, even above a lakh', () => expect(new MoneyPipe().transform(125_000, 'RENT')).toBe('₹1,25,000 / month'));

  it('turns codes into words', () => {
    expect(new LabelPipe().transform('SITE_VISIT')).toBe('Site visit');
    expect(new LabelPipe().transform('UPI')).toBe('UPI');
    expect(new LabelPipe().transform(undefined)).toBe('');
  });

  it('shows the cover photo, then the first photo, then a placeholder', () => {
    const photo = new PhotoPipe();
    const first = { id: '1', url: '/uploads/a.jpg', isCover: false };
    expect(photo.transform([first, { id: '2', url: '/uploads/b.jpg', isCover: true }])).toBe(`${environment.apiBase}/uploads/b.jpg`);
    expect(photo.transform([first])).toBe(`${environment.apiBase}/uploads/a.jpg`);
    expect(photo.transform([])).toBe('assets/no-photo.svg');
  });

  it('formats places', () => {
    expect(new PlacePipe().transform({ line: '', locality: 'Baner', city: 'Pune', state: '', pincode: '' })).toBe('Baner, Pune');
    expect(new PlacePipe().transform(undefined)).toBe('');
  });

  it('describes elapsed time', () => {
    const ago = (minutes: number) => new TimeAgoPipe().transform(new Date(Date.now() - minutes * 60_000).toISOString());
    expect([ago(0), ago(5), ago(125), ago(3000)]).toEqual(['Just now', '5 min ago', '2 h ago', '2 d ago']);
  });
});
