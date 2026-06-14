import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { TripService } from '../../../core/services/trip.service';

@Component({
  selector: 'app-trip-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './trip-create.component.html',
  styleUrl: './trip-create.component.css'
})
export class TripCreateComponent implements OnInit {
  isEditMode = false;
  tripId: string | null = null;

  trip: {
    title: string;
    destination: string;
    startDate: string;
    endDate: string;
    budget: number;
    imageUrl: string;
    status: 'upcoming' | 'ongoing' | 'completed';
  } = {
      title: '',
      destination: '',
      startDate: '',
      endDate: '',
      budget: 0,
      imageUrl: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&q=80&w=1000', // Default image
      status: 'upcoming'
    };

  constructor(
    private tripService: TripService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit() {
    this.tripId = this.route.snapshot.paramMap.get('id');
    if (this.tripId) {
      this.isEditMode = true;
      this.tripService.getTripById(this.tripId).subscribe(trip => {
        this.trip = {
          title: trip.title,
          destination: trip.destination,
          startDate: new Date(trip.startDate).toISOString().split('T')[0],
          endDate: new Date(trip.endDate).toISOString().split('T')[0],
          budget: trip.budget || 0,
          imageUrl: trip.imageUrl,
          status: trip.status
        };
      });
    }
  }

  onCancel() {
    if (this.isEditMode && this.tripId) {
      this.router.navigate(['/trips', this.tripId]);
    } else {
      this.router.navigate(['/dashboard']);
    }
  }

  onSubmit() {
    const tripData = {
      ...this.trip,
      startDate: new Date(this.trip.startDate),
      endDate: new Date(this.trip.endDate)
    };

    if (this.isEditMode && this.tripId) {
      this.tripService.updateTrip(this.tripId, tripData).subscribe(() => {
        this.router.navigate(['/trips', this.tripId]);
      });
    } else {
      this.tripService.addTrip(tripData).subscribe(() => {
        this.router.navigate(['/dashboard']);
      });
    }
  }
}
