import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TripService, Trip } from '../../../core/services/trip.service';
import { ItineraryViewComponent } from '../../itinerary/itinerary-view/itinerary-view.component';
import { BookingListComponent } from '../../bookings/booking-list/booking-list.component';
import { PlacesListComponent } from '../../places/places-list/places-list.component';
import { PhotoGalleryComponent } from '../../photos/photo-gallery/photo-gallery.component';
import { ShareTripComponent } from '../share-trip/share-trip.component';

import { TripMembersComponent } from '../trip-members/trip-members.component';
import { ExpenseListComponent } from '../../expenses/expense-list/expense-list.component';
import { ConfirmationDialogService } from '../../../core/services/confirmation-dialog.service';

import { FormsModule } from '@angular/forms';

type TabId = 'overview' | 'itinerary' | 'bookings' | 'places' | 'photos' | 'members' | 'expenses';

@Component({
  selector: 'app-trip-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ItineraryViewComponent, BookingListComponent, PlacesListComponent, PhotoGalleryComponent, ShareTripComponent, TripMembersComponent, ExpenseListComponent],
  templateUrl: './trip-detail.component.html',
  styleUrl: './trip-detail.component.css'
})
export class TripDetailComponent implements OnInit {
  trip = signal<Trip | undefined>(undefined);
  activeTab = signal<TabId>('overview');
  showShareModal = false;

  tabs: { id: TabId; label: string; icon: string }[] = [
    { id: 'overview', label: 'Overview', icon: 'M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
    { id: 'itinerary', label: 'Itinerary', icon: 'M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { id: 'bookings', label: 'Bookings', icon: 'M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z' },
    { id: 'places', label: 'Places', icon: 'M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z' },
    { id: 'photos', label: 'Photos', icon: 'M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z' },
    { id: 'members', label: 'Members', icon: 'M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z' },
    { id: 'expenses', label: 'Expenses', icon: 'M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z' }
  ];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private tripService: TripService,
    private confirmationService: ConfirmationDialogService
  ) { }

  ngOnInit() {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.tripService.getTripById(id).subscribe(trip => {
        this.trip.set(trip);
      });
    }
  }

  async deleteTrip() {
    const t = this.trip();
    if (!t) return;

    const confirmed = await this.confirmationService.confirm(
      'Delete Trip',
      `Are you sure you want to delete "${t.title}"? This action cannot be undone.`,
      'Delete',
      'Cancel',
      'danger'
    );

    if (confirmed) {
      this.tripService.deleteTrip(t.id).subscribe(() => {
        this.router.navigate(['/dashboard']);
      });
    }
  }
}
