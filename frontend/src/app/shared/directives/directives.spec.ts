import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { PhoneInputDirective } from '.';

@Component({ template: '<input type="tel" [formControl]="phone">' })
class HostComponent {
  phone = new FormControl('');
}

describe('PhoneInputDirective', () => {
  it('keeps everything but digits out of the field and the form', () => {
    TestBed.configureTestingModule({ imports: [ReactiveFormsModule], declarations: [HostComponent, PhoneInputDirective] });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.detectChanges();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const enter = (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      expect(fixture.componentInstance.phone.value).toBe(input.value);
      return input.value;
    };
    expect(enter('98abc765')).toBe('98765');
    expect(enter('+91 98765 43210')).toBe('919876543210');
    expect(enter('98765-43210')).toBe('9876543210');
    expect(enter('98+76')).toBe('9876');
    expect(enter('abc')).toBe('');
  });
});
