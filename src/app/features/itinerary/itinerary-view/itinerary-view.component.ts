import { Component, Input, computed, signal, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ItineraryService, Activity } from '../../../core/services/itinerary.service';
import { PlacesService, Place } from '../../../core/services/places.service';
import { AiService } from '../../../core/services/ai.service';
import { ConfirmationDialogService } from '../../../core/services/confirmation-dialog.service';
import { FormsModule } from '@angular/forms';
import { DragDropModule, CdkDragDrop, moveItemInArray } from '@angular/cdk/drag-drop';
import { MapViewComponent } from '../../../shared/components/map-view/map-view.component';

@Component({
  selector: 'app-itinerary-view',
  standalone: true,
  imports: [CommonModule, FormsModule, DragDropModule, MapViewComponent],
  templateUrl: './itinerary-view.component.html',
  styleUrl: './itinerary-view.component.css'
})
export class ItineraryViewComponent implements OnChanges {
  @Input() tripId!: string;
  @Input() startDate!: Date;
  @Input() endDate!: Date;

  selectedDay = signal(1);
  activities = this.itineraryService.activities;

  filteredActivities = computed(() => {
    const currentDay = this.selectedDay();
    const allActivities = this.activities();

    const filtered = allActivities
      .filter((a: Activity) => Number(a.dayNumber) === Number(currentDay))
      .sort((a: Activity, b: Activity) => {
        // Parse time strings like "9:00 AM" to compare chronologically
        const parseTime = (timeStr: string) => {
          if (!timeStr) return 0;
          const [time, modifier] = timeStr.split(' ');
          if (!time) return 0;

          let [hours, minutes] = time.split(':').map(Number);
          if (modifier === 'PM' && hours < 12) hours += 12;
          if (modifier === 'AM' && hours === 12) hours = 0;
          return hours * 60 + minutes;
        };
        return parseTime(a.time) - parseTime(b.time);
      });

    return filtered;
  });

  // Form state for new activity
  showAddForm = false;
  newActivity: Partial<Activity> = {
    time: '09:00',
    type: 'sightseeing'
  };

  // AI Alternatives
  suggestingForActivityId = signal<string | null>(null);
  isSuggesting = signal(false);
  suggestions = signal<Activity[]>([]);

  constructor(
    private itineraryService: ItineraryService,
    private placesService: PlacesService,
    private aiService: AiService,
    private confirmationService: ConfirmationDialogService
  ) { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['tripId'] && changes['tripId'].currentValue) {
      this.itineraryService.getActivitiesByTripId(changes['tripId'].currentValue).subscribe();
    }
  }

  get days() {
    const diffTime = Math.abs(this.endDate.getTime() - this.startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    return Array.from({ length: diffDays }, (_, i) => i + 1);
  }

  // View mode: 'list' or 'map'
  viewMode = signal<'list' | 'map'>('list');

  // PDF generation state
  isGeneratingPdf = signal(false);

  // Edit state
  editingActivityId = signal<string | null>(null);
  editForm: Partial<Activity> = {};

  startEdit(activity: Activity) {
    this.editingActivityId.set(activity.id);
    this.editForm = { ...activity };

    // Convert 12h format (e.g. "9:00 AM") to 24h format (e.g. "09:00") for input[type="time"]
    if (this.editForm.time && this.editForm.time.includes(' ')) {
      this.editForm.time = this.convertTo24Hour(this.editForm.time);
    }
  }

  convertTo24Hour(timeStr: string): string {
    const [time, modifier] = timeStr.split(' ');
    let [hours, minutes] = time.split(':').map(Number);
    if (modifier === 'PM' && hours < 12) hours += 12;
    if (modifier === 'AM' && hours === 12) hours = 0;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
  }

  cancelEdit() {
    this.editingActivityId.set(null);
    this.editForm = {};
  }

  saveEdit() {
    if (this.editForm.id && this.editForm.title && this.editForm.time) {
      this.itineraryService.updateActivity(this.editForm as Activity).subscribe(() => {
        this.cancelEdit();
      });
    }
  }

  // Place search
  searchQuery = '';
  placeSuggestions: any[] = [];
  showSuggestions = false;
  searchTimeout: any;

  selectPlace(place: any) {
    this.newActivity.location = place.display_name;
    this.newActivity.title = this.newActivity.title || place.name.split(',')[0]; // Use place name if title is empty

    // Capture coordinates if available
    if (place.lat && place.lon) {
      this.newActivity.latitude = parseFloat(place.lat);
      this.newActivity.longitude = parseFloat(place.lon);
    }

    this.searchQuery = place.display_name;
    this.showSuggestions = false;
  }

  // Distance Calculation
  calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of the earth in km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    return Math.round(d * 10) / 10; // Round to 1 decimal place
  }

  deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }

  getDistanceToNext(activity: Activity, index: number): string | null {
    const activities = this.filteredActivities();
    if (index >= activities.length - 1) return null;

    const nextActivity = activities[index + 1];

    if (activity.latitude && activity.longitude && nextActivity.latitude && nextActivity.longitude) {
      const dist = this.calculateDistance(
        activity.latitude,
        activity.longitude,
        nextActivity.latitude,
        nextActivity.longitude
      );
      return `${dist} km`;
    }
    return null;
  }

  async deleteActivity(activity: Activity) {
    const confirmed = await this.confirmationService.confirm(
      'Delete Activity',
      'Are you sure you want to delete this activity?',
      'Delete',
      'Cancel',
      'danger'
    );

    if (confirmed) {
      this.itineraryService.deleteActivity(this.tripId, activity.id).subscribe();
    }
  }

  addActivity() {
    if (this.newActivity.title && this.newActivity.time) {
      // Calculate start time based on trip start date + day offset + time
      const activityDate = new Date(this.startDate);
      activityDate.setDate(activityDate.getDate() + (this.selectedDay() - 1));

      const [hours, minutes] = this.newActivity.time.split(':').map(Number);
      activityDate.setHours(hours, minutes, 0, 0);

      // Set end time to 2 hours later by default
      const endDate = new Date(activityDate);
      endDate.setHours(endDate.getHours() + 2);

      this.itineraryService.addActivity({
        tripId: this.tripId,
        dayNumber: this.selectedDay(),
        time: this.newActivity.time!,
        title: this.newActivity.title!,
        location: this.newActivity.location || '',
        description: this.newActivity.description || '',
        type: this.newActivity.type as any || 'other',
        startTime: activityDate,
        endTime: endDate
      }).subscribe(() => {
        this.showAddForm = false;
        this.newActivity = { time: '09:00', type: 'sightseeing' }; // Reset form
        this.searchQuery = ''; // Reset search
      });
    }
  }

  getExploreUrl(activity: Activity): string {
    let suffix = 'tourism';
    switch (activity.type) {
      case 'food':
        suffix = 'menu reviews restaurant';
        break;
      case 'sightseeing':
        suffix = 'tickets history visitor info';
        break;
      case 'travel':
        suffix = 'tickets schedule';
        break;
      case 'shopping':
        suffix = 'shops hours mall';
        break;
      default:
        suffix = 'tourism reviews';
    }
    const query = `${activity.title} ${activity.location} ${suffix}`;
    return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
  }

  getMapUrl(activity: Activity): string {
    const query = `${activity.title}, ${activity.location}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  }

  getBookTicketsUrl(activity: Activity): string {
    // Search on Viator for tickets/tours
    const query = `${activity.title} ${activity.location} tickets tours`;
    return `https://www.viator.com/searchResults/all?text=${encodeURIComponent(query)}`;
  }

  // Premium Features
  async downloadPdf() {
    // Prevent duplicate clicks
    if (this.isGeneratingPdf()) {
      return;
    }

    // Ask user if they want to include map coordinates
    const includeCoordinates = await this.confirmationService.confirm(
      'PDF Export Options',
      'Would you like to include location coordinates in the PDF? This adds a location summary section for each day with GPS coordinates.',
      'Include Coordinates',
      'Skip Coordinates',
      'info'
    );

    this.isGeneratingPdf.set(true);

    try {
      const jspdf = await import('jspdf');
      const pdf = new jspdf.default('p', 'mm', 'a4');
      const pageWidth = 210;
      const pageHeight = 297;
      const margin = 15;
      const contentWidth = pageWidth - (2 * margin);
      let yPosition = margin;

      // Helper function to add text with word wrap
      const addText = (text: string, fontSize: number, isBold: boolean = false, color: [number, number, number] = [0, 0, 0]) => {
        pdf.setFontSize(fontSize);
        pdf.setFont('helvetica', isBold ? 'bold' : 'normal');
        pdf.setTextColor(color[0], color[1], color[2]);
        const lines = pdf.splitTextToSize(text, contentWidth);

        lines.forEach((line: string) => {
          if (yPosition > pageHeight - margin) {
            pdf.addPage();
            yPosition = margin;
          }
          pdf.text(line, margin, yPosition);
          yPosition += fontSize * 0.5;
        });
        yPosition += 3;
      };

      // Add title
      pdf.setFontSize(24);
      pdf.setFont('helvetica', 'bold');
      pdf.text('Trip Itinerary', margin, yPosition);
      yPosition += 15;

      // Add Trip Overview
      pdf.setFillColor(238, 242, 255);
      pdf.rect(margin, yPosition, contentWidth, 35, 'F');
      yPosition += 8;

      addText('Trip Overview', 16, true, [79, 70, 229]);

      const startDateStr = this.startDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      const endDateStr = this.endDate.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      const duration = this.days.length;

      addText(`Duration: ${duration} days`, 11, false);
      addText(`Dates: ${startDateStr} - ${endDateStr}`, 11, false);
      addText(`Total Activities: ${this.activities().length}`, 11, false);

      yPosition += 10;

      // Fetch and add Places to Visit section
      let places: Place[] = [];
      try {
        places = await new Promise<Place[]>((resolve, reject) => {
          this.placesService.getPlacesByTripId(this.tripId).subscribe({
            next: (data) => resolve(data),
            error: () => resolve([]) // Continue even if places fetch fails
          });
        });
      } catch (error) {
        console.warn('Failed to fetch places for PDF');
      }

      // Add Places to Visit section if there are any
      if (places.length > 0) {
        // Check if we need a new page
        if (yPosition > pageHeight - 80) {
          pdf.addPage();
          yPosition = margin;
        }

        pdf.setFillColor(254, 243, 199);
        pdf.rect(margin, yPosition, contentWidth, 10 + (places.length * 15), 'F');
        yPosition += 8;

        addText('Places to Visit', 16, true, [180, 83, 9]);
        yPosition += 2;

        places.forEach((place, idx) => {
          if (yPosition > pageHeight - margin - 20) {
            pdf.addPage();
            yPosition = margin;
          }

          // Place item
          pdf.setFillColor(255, 255, 255);
          pdf.rect(margin + 3, yPosition, contentWidth - 6, 12, 'F');

          // Status indicator
          const statusColors: Record<string, [number, number, number]> = {
            'must-visit': [239, 68, 68],
            'visited': [34, 197, 94],
            'maybe': [156, 163, 175]
          };
          const color = statusColors[place.status] || [156, 163, 175];
          pdf.setFillColor(color[0], color[1], color[2]);
          pdf.circle(margin + 8, yPosition + 6, 2, 'F');

          // Place name
          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(0, 0, 0);
          pdf.text(place.name, margin + 15, yPosition + 5);

          // Address
          if (place.address) {
            pdf.setFontSize(8);
            pdf.setFont('helvetica', 'normal');
            pdf.setTextColor(75, 85, 99);
            pdf.text(place.address, margin + 15, yPosition + 9);
          }

          yPosition += 14;
        });

        yPosition += 8;
      }

      yPosition += 10;

      // Iterate through all days
      for (let dayIndex = 0; dayIndex < this.days.length; dayIndex++) {
        const day = this.days[dayIndex];
        const activitiesForDay = this.activities().filter(a => Number(a.dayNumber) === Number(day));

        // Start each day on a new page (except first day if it fits)
        if (dayIndex > 0 || yPosition > pageHeight - 100) {
          pdf.addPage();
          yPosition = margin;
        }

        // Day title
        pdf.setDrawColor(79, 70, 229);
        pdf.setLineWidth(1);
        pdf.line(margin, yPosition, pageWidth - margin, yPosition);
        yPosition += 8;
        addText(`Day ${day}`, 18, true, [79, 70, 229]);
        yPosition += 5;

        // Add activities
        activitiesForDay.forEach((activity, idx) => {
          // Check if we need a new page
          if (yPosition > pageHeight - 60) {
            pdf.addPage();
            yPosition = margin;
          }

          // Activity box
          pdf.setFillColor(249, 250, 251);
          const boxHeight = activity.description ? 25 : 18;
          pdf.rect(margin, yPosition, contentWidth, boxHeight, 'F');

          yPosition += 6;

          // Time
          pdf.setFontSize(10);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(79, 70, 229);
          pdf.text(activity.time, margin + 3, yPosition);

          // Title
          pdf.setFontSize(12);
          pdf.setFont('helvetica', 'bold');
          pdf.setTextColor(0, 0, 0);
          pdf.text(activity.title, margin + 25, yPosition);
          yPosition += 5;

          // Location
          pdf.setFontSize(9);
          pdf.setFont('helvetica', 'normal');
          pdf.setTextColor(107, 114, 128);
          pdf.text(`Location: ${activity.location}`, margin + 25, yPosition);
          yPosition += 5;

          // Description
          if (activity.description) {
            pdf.setFontSize(9);
            pdf.setTextColor(75, 85, 99);
            const descLines = pdf.splitTextToSize(activity.description, contentWidth - 30);
            descLines.forEach((line: string) => {
              pdf.text(line, margin + 25, yPosition);
              yPosition += 4;
            });
          }

          yPosition += 5;
        });

        // Add location summary if requested
        if (includeCoordinates && activitiesForDay.some(a => a.latitude && a.longitude)) {
          // Check if we need a new page for the location summary
          const estimatedHeight = activitiesForDay.filter(a => a.latitude && a.longitude).length * 20 + 30;
          if (yPosition + estimatedHeight > pageHeight - margin) {
            pdf.addPage();
            yPosition = margin;
          }

          yPosition += 5;

          // Location summary box
          pdf.setFillColor(239, 246, 255);
          pdf.setDrawColor(147, 197, 253);
          pdf.rect(margin, yPosition, contentWidth, estimatedHeight, 'FD');
          yPosition += 8;

          addText(`Day ${day} - Location Summary`, 12, true, [37, 99, 235]);
          yPosition += 2;

          activitiesForDay.forEach((activity, idx) => {
            if (activity.latitude && activity.longitude) {
              // Location item
              pdf.setFillColor(255, 255, 255);
              pdf.rect(margin + 3, yPosition, contentWidth - 6, 15, 'F');

              // Number circle
              pdf.setFillColor(37, 99, 235);
              pdf.circle(margin + 8, yPosition + 7, 4, 'F');
              pdf.setFontSize(10);
              pdf.setFont('helvetica', 'bold');
              pdf.setTextColor(255, 255, 255);
              pdf.text(`${idx + 1}`, margin + 6.5, yPosition + 9);

              // Activity info
              pdf.setFontSize(10);
              pdf.setFont('helvetica', 'bold');
              pdf.setTextColor(0, 0, 0);
              pdf.text(activity.title, margin + 15, yPosition + 5);

              pdf.setFontSize(8);
              pdf.setFont('helvetica', 'normal');
              pdf.setTextColor(75, 85, 99);
              pdf.text(activity.location, margin + 15, yPosition + 9);

              pdf.setFontSize(7);
              pdf.setTextColor(107, 114, 128);
              pdf.text(`Coordinates: ${activity.latitude.toFixed(4)}, ${activity.longitude.toFixed(4)}`, margin + 15, yPosition + 13);

              yPosition += 17;
            }
          });

          yPosition += 5;
          pdf.setFontSize(7);
          pdf.setFont('helvetica', 'italic');
          pdf.setTextColor(107, 114, 128);
          const noteLines = pdf.splitTextToSize('Note: View these locations on Google Maps or your preferred mapping application using the coordinates above.', contentWidth - 6);
          noteLines.forEach((line: string) => {
            pdf.text(line, margin + 3, yPosition);
            yPosition += 3;
          });
        }

        yPosition += 10;
      }

      pdf.save('trip-itinerary.pdf');
      this.isGeneratingPdf.set(false);

    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF. Please try again.');
      this.isGeneratingPdf.set(false);
    }
  }

  bookConcierge() {
    alert('💎 Premium Concierge Service\n\nA travel agent will contact you shortly to handle all your bookings!\n\nService Fee: $99');
  }

  // Updated Search with Sponsored Results
  onSearchInput(event: any) {
    const query = event.target.value;
    this.searchQuery = query;
    this.newActivity.location = query;

    if (this.searchTimeout) clearTimeout(this.searchTimeout);

    if (query.length > 2) {
      this.searchTimeout = setTimeout(() => {
        this.itineraryService.searchPlaces(query).subscribe(suggestions => {
          // Inject Sponsored Result
          if (suggestions.length > 0) {
            const sponsoredPlace = {
              display_name: '✨ [Sponsored] Best ' + query + ' in Town',
              name: 'Sponsored ' + query,
              isSponsored: true
            };
            suggestions.unshift(sponsoredPlace);
          }
          this.placeSuggestions = suggestions;
          this.showSuggestions = true;
        });
      }, 300);
    } else {
      this.placeSuggestions = [];
      this.showSuggestions = false;
    }
  }

  fetchAlternatives(activity: Activity) {
    this.suggestingForActivityId.set(activity.id);
    this.isSuggesting.set(true);
    this.suggestions.set([]);

    const request = {
      activityTitle: activity.title,
      location: activity.location || this.newActivity.location || '',
      type: activity.type
    };

    this.aiService.suggestAlternatives(request).subscribe({
      next: (response) => {
        // Map AiService Activity to ItineraryService Activity
        const mappedAlternatives: Activity[] = response.alternatives.map((alt: any) => ({
          id: 'temp-' + Math.random().toString(36).substr(2, 9),
          tripId: this.tripId,
          dayNumber: this.selectedDay(),
          time: alt.time || '00:00',
          title: alt.name || alt.title, // Handle name vs title mismatch
          description: alt.description,
          location: alt.location,
          latitude: alt.latitude,
          longitude: alt.longitude,
          type: alt.type,
          startTime: new Date(), // Placeholder
          endTime: new Date() // Placeholder
        }));
        this.suggestions.set(mappedAlternatives);
        this.isSuggesting.set(false);
      },
      error: (err) => {
        console.error('Failed to fetch alternatives', err);
        this.isSuggesting.set(false);
        alert('Failed to get suggestions. Please try again.');
      }
    });
  }

  cancelSuggestion() {
    this.suggestingForActivityId.set(null);
    this.suggestions.set([]);
  }

  async replaceActivity(originalActivity: Activity, newActivityData: Activity) {
    const confirmed = await this.confirmationService.confirm(
      'Replace Activity',
      `Replace "${originalActivity.title}" with "${newActivityData.title}"?`,
      'Replace',
      'Cancel',
      'warning'
    );

    if (!confirmed) return;

    const updatedActivity: Activity = {
      ...originalActivity,
      tripId: this.tripId,
      title: newActivityData.title,
      description: newActivityData.description,
      location: newActivityData.location,
      type: newActivityData.type as any,
      // Keep original time and day
    };

    this.itineraryService.updateActivity(updatedActivity).subscribe(() => {
      this.cancelSuggestion();
    });
  }

  unsavedChanges = false;
  originalActivities: Activity[] = [];
  alignTimes = true;

  drop(event: CdkDragDrop<Activity[]>) {
    const activities = this.filteredActivities();

    // Store original state if not already stored
    if (!this.unsavedChanges) {
      this.originalActivities = JSON.parse(JSON.stringify(activities));
      this.unsavedChanges = true;
    }

    // 1. Move item in array
    moveItemInArray(activities, event.previousIndex, event.currentIndex);

    // 2. Swap times locally ONLY if alignTimes is true
    if (this.alignTimes) {
      const timeSlots = this.originalActivities.map(a => ({ startTime: a.startTime, endTime: a.endTime }));

      activities.forEach((activity, index) => {
        if (index < timeSlots.length) {
          activity.startTime = timeSlots[index].startTime;
          activity.endTime = timeSlots[index].endTime;
        }
      });
    } else {
      // If not aligning times, we should revert times to their original values for the specific activities
      // But since we just moved them in the array, they carry their own times.
      // However, if we toggled alignTimes off after it was on, we might need to revert.
      // For simplicity, let's just re-apply original times to the activities based on their ID
      // This ensures that if I drag A (9am) to pos 2, it keeps 9am.

      // Actually, if we just moveItemInArray, the activity object moves, so it keeps its properties (including time).
      // So we don't need to do anything special here if alignTimes is false, 
      // UNLESS we previously swapped them.

      // To handle toggling correctly, we should probably re-calculate everything from originalActivities + current order
      this.recalculateTimes(activities);
    }
  }

  toggleAlignTimes() {
    this.alignTimes = !this.alignTimes;
    if (this.unsavedChanges) {
      this.recalculateTimes(this.filteredActivities());
    }
  }

  recalculateTimes(activities: Activity[]) {
    if (this.alignTimes) {
      // Apply time slots based on position
      const timeSlots = this.originalActivities.map(a => ({ startTime: a.startTime, endTime: a.endTime }));
      activities.forEach((activity, index) => {
        if (index < timeSlots.length) {
          activity.startTime = timeSlots[index].startTime;
          activity.endTime = timeSlots[index].endTime;
        }
      });
    } else {
      // Revert to original times for each activity
      activities.forEach(activity => {
        const original = this.originalActivities.find(a => a.id === activity.id);
        if (original) {
          activity.startTime = original.startTime;
          activity.endTime = original.endTime;
        }
      });
    }
  }

  saveOrder() {
    const activities = this.filteredActivities();
    const activityIds = activities.map(a => a.id);

    this.itineraryService.reorderActivities(this.tripId, activityIds, this.alignTimes).subscribe({
      next: () => {
        this.unsavedChanges = false;
        this.originalActivities = [];
        // Reload activities from server to get updated sequenceOrder values
        this.itineraryService.getActivitiesByTripId(this.tripId).subscribe();
      },
      error: (err) => {
        console.error('Failed to reorder activities', err);
        alert('Failed to save order. Please try again.');
      }
    });
  }

  cancelReorder() {
    if (this.unsavedChanges) {
      // Revert to original state
      // Since filteredActivities is computed from the service signal, we might need to 
      // trigger a refresh or manually reset the local view if we were using a local signal.
      // For now, let's just reload the activities from the server to be safe and simple
      this.itineraryService.getActivitiesByTripId(this.tripId).subscribe(() => {
        this.unsavedChanges = false;
        this.originalActivities = [];
      });
    }
  }
}
