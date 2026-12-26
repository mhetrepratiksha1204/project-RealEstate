import { Booking, Property, User } from '../app/core/models';

export const userWith = (key: User['role']['key'], permissions: string[] = []): User => ({
  id: 'u1', name: 'Asha Rao', email: 'asha@x.test', phone: '', isActive: true, createdAt: '2026-01-01', profile: null,
  role: { id: 'r1', key, name: key, description: '', permissions },
});

export const contact = (name: string) => ({ id: name, name, email: `${name}@x.test`, phone: '' });

export const booking = (change: Partial<Booking> = {}): Booking => ({
  id: 'b1', reference: 'BK-1', offerAmount: 5_000_000, status: 'REQUESTED', note: '', decisionReason: '', createdAt: '2026-01-01',
  buyer: contact('Vikram'), owner: contact('Rohan'), property: { id: 'p1', title: 'Lake house', listingType: 'SALE', images: [] } as unknown as Property,
  ...change,
} as Booking);

export const text = (element: HTMLElement): string => (element.textContent ?? '').replace(/\s+/g, ' ').trim();
