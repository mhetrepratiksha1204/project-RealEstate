import { Pipe, PipeTransform } from '@angular/core';
import { environment } from '../../../environments/environment';
import { Address, PropertyImage } from '../../core/models';

const trim = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** Rupees, shortened to lakh and crore for large amounts: ₹52,000 · ₹11.8 L · ₹4.85 Cr */
@Pipe({ name: 'money' })
export class MoneyPipe implements PipeTransform {
  transform(value: number | null | undefined, listingType?: string): string {
    const n = value ?? 0;
    const text = n >= 1e7 ? `${trim(n / 1e7)} Cr` : n >= 1e5 && listingType !== 'RENT' ? `${trim(n / 1e5)} L` : Math.round(n).toLocaleString('en-IN');
    return `₹${text}${listingType === 'RENT' ? ' / month' : ''}`;
  }
}

/** SITE_VISIT -> Site visit. UPI is an abbreviation, so it stays in capitals. */
@Pipe({ name: 'label' })
export class LabelPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (value === 'UPI') return value;
    const text = (value ?? '').replace(/_/g, ' ').toLowerCase();
    return text.charAt(0).toUpperCase() + text.slice(1);
  }
}

@Pipe({ name: 'place' })
export class PlacePipe implements PipeTransform {
  transform(address: Address | undefined): string { return address ? `${address.locality}, ${address.city}` : ''; }
}

@Pipe({ name: 'photo' })
export class PhotoPipe implements PipeTransform {
  transform(images: PropertyImage[] | undefined): string {
    const image = images?.find((i) => i.isCover) ?? images?.[0];
    return image ? environment.apiBase + image.url : 'assets/no-photo.svg';
  }
}

@Pipe({ name: 'fileUrl' })
export class FileUrlPipe implements PipeTransform {
  transform(url: string): string { return environment.apiBase + url; }
}

@Pipe({ name: 'timeAgo' })
export class TimeAgoPipe implements PipeTransform {
  transform(value: string): string {
    const minutes = Math.round((Date.now() - new Date(value).getTime()) / 60_000);
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes} min ago`;
    if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
    if (minutes < 43_200) return `${Math.floor(minutes / 1440)} d ago`;
    return new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  }
}

export const PIPES = [MoneyPipe, LabelPipe, PlacePipe, PhotoPipe, FileUrlPipe, TimeAgoPipe];
