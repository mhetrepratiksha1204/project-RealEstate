import { Directive, ElementRef, EventEmitter, HostListener, Input, OnInit, Output, TemplateRef, ViewContainerRef } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';

/** Renders the element only if the user's role has the permission: `*epCan="'leads:manage'"`. */
@Directive({ selector: '[epCan]' })
export class CanDirective implements OnInit {
  @Input() epCan = '';

  constructor(private auth: AuthService, private template: TemplateRef<unknown>, private view: ViewContainerRef) {}

  ngOnInit(): void {
    if (this.auth.can(this.epCan)) this.view.createEmbeddedView(this.template);
  }
}

@Directive({ selector: '[epClickOutside]' })
export class ClickOutsideDirective {
  @Output() epClickOutside = new EventEmitter<void>();

  constructor(private host: ElementRef<HTMLElement>) {}

  @HostListener('document:click', ['$event.target'])
  onClick(target: EventTarget | null): void {
    if (!this.host.nativeElement.contains(target as Node)) this.epClickOutside.emit();
  }
}

export const DIRECTIVES = [CanDirective, ClickOutsideDirective];
