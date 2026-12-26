import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'SPOOLA', loadComponent: () => import('./views/welcome.component').then((m) => m.WelcomeComponent) },
  {
    path: '', loadComponent: () => import('./ui/shell.component').then((m) => m.ShellComponent),
    children: [
      { path: 'feed', title: 'Feed · SPOOLA', loadComponent: () => import('./views/feed.component').then((m) => m.FeedComponent) },
      { path: 'post/:id', title: 'SPOOLA', loadComponent: () => import('./views/spoola.component').then((m) => m.SpoolaComponent) },
      { path: 'search', title: 'Search · SPOOLA', loadComponent: () => import('./views/search.component').then((m) => m.SearchComponent) },
      { path: 'activity', title: 'Activity · SPOOLA', loadComponent: () => import('./views/activity.component').then((m) => m.ActivityComponent) },
      { path: 'spool/:handle', title: 'Spool · SPOOLA', loadComponent: () => import('./views/profile.component').then((m) => m.ProfileComponent) },
    ],
  },
  { path: '**', redirectTo: 'feed' },
];
