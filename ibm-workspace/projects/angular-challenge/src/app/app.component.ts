import { Component, ChangeDetectionStrategy } from '@angular/core';
import { MainLayoutComponent } from '@app/layout';

@Component({
  selector: 'ibm-root',
  imports: [MainLayoutComponent],
  changeDetection: ChangeDetectionStrategy.Eager,
  template: ` <ibm-main-layout></ibm-main-layout> `,
})
export class AppComponent {}
