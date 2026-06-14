import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AiService, TripGenerationRequest, TripGenerationResponse } from '../../core/services/ai.service';
import { GeocodingService } from '../../core/services/geocoding.service';
import { ClickOutsideDirective } from '../../shared/directives/click-outside.directive';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, map } from 'rxjs/operators';

import { ConfirmationDialogService } from '../../core/services/confirmation-dialog.service';

@Component({
  selector: 'app-ai-trip-generator',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, ClickOutsideDirective],
  templateUrl: './ai-trip-generator.component.html',
  styleUrl: './ai-trip-generator.component.css'
})
export class AiTripGeneratorComponent {
  request: TripGenerationRequest = {
    destination: '',
    destinations: [],
    destinationDetails: [{ name: '', days: undefined }],
    startDate: '',
    endDate: '',
    budget: 'mid-range',
    interests: [],
    useMockData: false
  };

  addDestination() {
    this.request.destinationDetails?.push({ name: '', days: undefined });
  }

  removeDestination(index: number) {
    if (this.request.destinationDetails && this.request.destinationDetails.length > 1) {
      this.request.destinationDetails.splice(index, 1);
    }
  }

  trackByFn(index: number, item: any): number {
    return index;
  }

  get hasValidDestinations(): boolean {
    return this.request.destinationDetails !== undefined &&
      this.request.destinationDetails.some(d => d.name && d.name.trim().length > 0);
  }

  // Autocomplete
  filteredDestinations: string[] = [];
  activeDestinationIndex: number = -1;
  private searchSubject = new Subject<{ index: number, query: string }>();

  constructor(
    private aiService: AiService,
    private geocodingService: GeocodingService,
    private router: Router,
    private confirmationService: ConfirmationDialogService
  ) {
    this.setupSearchSubscription();
  }

  private setupSearchSubscription() {
    this.searchSubject.pipe(
      debounceTime(300),
      distinctUntilChanged((prev, curr) => prev.query === curr.query),
      switchMap(search => {
        if (!search.query || search.query.length < 3) {
          return [];
        }
        return this.geocodingService.searchLocation(search.query).pipe(
          map((results: string[]) => ({ index: search.index, results }))
        );
      })
    ).subscribe((response: any) => {
      // Check if response is array (empty) or object
      if (Array.isArray(response)) {
        this.filteredDestinations = [];
      } else {
        // Only update if we are still on the same input
        if (this.activeDestinationIndex === response.index) {
          this.filteredDestinations = response.results;
        }
      }
    });
  }

  onDestinationInput(index: number, value: string) {
    this.activeDestinationIndex = index;
    if (!value || value.trim() === '') {
      this.filteredDestinations = [];
      return;
    }
    this.searchSubject.next({ index, query: value });
  }

  selectDestination(index: number, destination: string) {
    if (this.request.destinationDetails) {
      this.request.destinationDetails[index].name = destination;
    }
    this.filteredDestinations = [];
    this.activeDestinationIndex = -1;
  }

  closeSuggestions() {
    this.filteredDestinations = [];
    this.activeDestinationIndex = -1;
  }

  availableInterests = [
    { value: 'culture', label: 'Culture & History' },
    { value: 'food', label: 'Food & Dining' },
    { value: 'adventure', label: 'Adventure & Sports' },
    { value: 'nature', label: 'Nature & Wildlife' },
    { value: 'shopping', label: 'Shopping' },
    { value: 'nightlife', label: 'Nightlife' },
    { value: 'relaxation', label: 'Relaxation & Wellness' }
  ];

  loading = false;
  generatedTrip: TripGenerationResponse | null = null;
  error: string | null = null;
  saving = false;

  // Editing state
  editingActivity: { dayIndex: number, activityIndex: number } | null = null;
  editedActivity: any = null;



  toggleInterest(interest: string) {
    const index = this.request.interests.indexOf(interest);
    if (index > -1) {
      this.request.interests.splice(index, 1);
    } else {
      this.request.interests.push(interest);
    }
  }

  isInterestSelected(interest: string): boolean {
    return this.request.interests.includes(interest);
  }

  generateTrip() {
    // Sync destinations to single string and legacy array for backward compatibility
    if (this.request.destinationDetails && this.request.destinationDetails.length > 0) {
      const validDetails = this.request.destinationDetails.filter(d => d.name && d.name.trim() !== '');
      if (validDetails.length > 0) {
        this.request.destination = validDetails.map(d => d.name).join(', ');
        this.request.destinations = validDetails.map(d => d.name);
        this.request.destinationDetails = validDetails;
      }
    }

    this.loading = true;
    this.error = null;
    this.generatedTrip = null;

    this.aiService.generateTrip(this.request).subscribe({
      next: (response: TripGenerationResponse) => {
        this.generatedTrip = response;
        this.loading = false;
      },
      error: (err: any) => {
        this.error = 'Failed to generate trip. Please try again.';
        this.loading = false;
        console.error('AI generation error:', err);
      }
    });
  }

  // Editing methods
  startEditActivity(dayIndex: number, activityIndex: number) {
    this.editingActivity = { dayIndex, activityIndex };
    const activity = this.generatedTrip!.itinerary[dayIndex].activities[activityIndex];
    this.editedActivity = { ...activity }; // Clone the activity
  }

  saveEditActivity() {
    if (this.editingActivity && this.generatedTrip) {
      const { dayIndex, activityIndex } = this.editingActivity;
      this.generatedTrip.itinerary[dayIndex].activities[activityIndex] = this.editedActivity;
      this.cancelEditActivity();
    }
  }

  cancelEditActivity() {
    this.editingActivity = null;
    this.editedActivity = null;
  }

  isEditing(dayIndex: number, activityIndex: number): boolean {
    return this.editingActivity?.dayIndex === dayIndex &&
      this.editingActivity?.activityIndex === activityIndex;
  }

  async removeActivity(dayIndex: number, activityIndex: number) {
    if (!this.generatedTrip) return;

    const confirmed = await this.confirmationService.confirm(
      'Remove Activity',
      'Remove this activity?',
      'Remove',
      'Cancel',
      'warning'
    );

    if (confirmed) {
      this.generatedTrip.itinerary[dayIndex].activities.splice(activityIndex, 1);
    }
  }

  saveTrip() {
    if (!this.generatedTrip) return;

    this.saving = true;
    this.error = null;

    const saveRequest = {
      title: this.generatedTrip.tripTitle,
      destination: this.request.destination,
      startDate: this.request.startDate,
      endDate: this.request.endDate,
      budget: this.request.budget === 'budget' ? 1000 :
        this.request.budget === 'mid-range' ? 3000 : 5000,
      userId: 1, // Default user
      itinerary: this.generatedTrip.itinerary
    };

    this.aiService.saveTrip(saveRequest).subscribe({
      next: (trip: any) => {
        this.saving = false;
        // Navigate to the trip detail page
        this.router.navigate(['/trips', trip.id]);
      },
      error: (err: any) => {
        this.saving = false;
        this.error = 'Failed to save trip. Please try again.';
        console.error('Save trip error:', err);
      }
    });
  }
}
