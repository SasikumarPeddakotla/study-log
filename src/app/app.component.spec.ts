import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AppComponent } from './app.component';

describe('AppComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(AppComponent);
    const app = fixture.componentInstance;

    expect(app).toBeTruthy();
  });

  it('renders the StudyLog brand and primary navigation', () => {
    const fixture = TestBed.createComponent(AppComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const navigationLabels = Array.from(
      compiled.querySelectorAll('.nav-label'),
      (element) => element.textContent?.trim(),
    );

    expect(compiled.querySelector('.brand-name')?.textContent).toContain(
      'StudyLog',
    );
    expect(navigationLabels).toEqual(['Log', 'History', 'Analysis', 'Settings']);
  });
});
