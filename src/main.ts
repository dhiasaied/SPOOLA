import '@fontsource-variable/schibsted-grotesk/index.css';
import './styles.css';
import { provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withHashLocation, withInMemoryScrolling } from '@angular/router';
import { provideNgtRenderer } from 'angular-three/dom';
import { AppComponent } from './app/app.component';
import { routes } from './app/app.routes';

// Ribbons are printed on canvases, so the typeface has to be ready first.
document.fonts.load('620 80px "Schibsted Grotesk Variable"')
  .catch(() => undefined)
  .then(() => bootstrapApplication(AppComponent, {
    providers: [
      provideZonelessChangeDetection(),
      provideRouter(routes, withHashLocation(), withComponentInputBinding(), withInMemoryScrolling({ scrollPositionRestoration: 'enabled' })),
      provideNgtRenderer(),
    ],
  }))
  .catch((error: unknown) => console.error(error));
