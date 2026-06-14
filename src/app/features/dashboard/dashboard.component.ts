import { Component, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { TripService } from '../../core/services/trip.service';
import { AuthService } from '../../core/services/auth.service';
import { toSignal } from '@angular/core/rxjs-interop';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css'
})
export class DashboardComponent {
  private tripService = inject(TripService);
  private authService = inject(AuthService);

  trips = toSignal(this.tripService.getTrips(), { initialValue: [] });
  currentUser = this.authService.currentUser;

  upcomingTrips = computed(() =>
    this.trips().filter(t => t.status === 'upcoming' || t.status === 'ongoing')
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
  );

  pastTripsCount = computed(() =>
    this.trips().filter(t => t.status === 'completed').length
  );

  totalBudget = computed(() =>
    this.trips().reduce((acc, curr) => acc + (curr.budget || 0), 0)
  );
}
