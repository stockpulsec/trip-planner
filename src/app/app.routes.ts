import { Routes } from '@angular/router';
import { HomeComponent } from './features/home/home.component';
import { LoginComponent } from './features/auth/login/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { TripListComponent } from './features/trips/trip-list/trip-list.component';

export const routes: Routes = [
    { path: '', component: HomeComponent },
    { path: 'login', component: LoginComponent },
    { path: 'dashboard', component: DashboardComponent },
    { path: 'trips', component: TripListComponent },
    { path: 'trips/new', loadComponent: () => import('./features/trips/trip-create/trip-create.component').then(m => m.TripCreateComponent) },
    { path: 'trips/edit/:id', loadComponent: () => import('./features/trips/trip-create/trip-create.component').then(m => m.TripCreateComponent) },
    { path: 'ai-planner', loadComponent: () => import('./features/ai-trip-generator/ai-trip-generator.component').then(m => m.AiTripGeneratorComponent) },
    { path: 'trips/:id', loadComponent: () => import('./features/trips/trip-detail/trip-detail.component').then(m => m.TripDetailComponent) },
    { path: 'profile', loadComponent: () => import('./features/user-profile/user-profile.component').then(m => m.UserProfileComponent) },
    { path: '**', redirectTo: '' }
];
