import { Component, Input, computed, signal, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BookingService, Booking } from '../../../core/services/booking.service';
import { HotelBookingComponent } from '../hotel-booking/hotel-booking.component';
import { FlightBookingComponent } from '../flight-booking/flight-booking.component';
import { TaxiBookingComponent } from '../taxi-booking/taxi-booking.component';

import { ConfirmationDialogService } from '../../../core/services/confirmation-dialog.service';
import { AiService, BookingDetails } from '../../../core/services/ai.service';

@Component({
  selector: 'app-booking-list',
  standalone: true,
  imports: [CommonModule, HotelBookingComponent, FlightBookingComponent, TaxiBookingComponent],
  templateUrl: './booking-list.component.html',
  styleUrl: './booking-list.component.css'
})
export class BookingListComponent implements OnChanges {
  @Input() tripId!: string;

  bookings = this.bookingService.bookings;

  activeForm = signal<'hotel' | 'flight' | 'taxi' | null>(null);
  isUploading = signal<boolean>(false);

  totalCost = computed(() => this.bookings().reduce((sum, booking) => sum + (booking.cost || 0), 0));

  constructor(
    private bookingService: BookingService,
    private confirmationService: ConfirmationDialogService,
    private aiService: AiService
  ) { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['tripId'] && changes['tripId'].currentValue) {
      this.bookingService.getBookingsByTripId(changes['tripId'].currentValue).subscribe();
    }
  }

  openForm(type: 'hotel' | 'flight' | 'taxi') {
    this.activeForm.set(type);
    this.editingBooking = null; // Reset editing state
  }

  closeForm() {
    this.activeForm.set(null);
    this.editingBooking = null;
    this.parsedBookingData.set(null);
  }

  // Editing
  editingBooking: Booking | null = null;

  editBooking(booking: Booking) {
    this.editingBooking = booking;
    this.activeForm.set(booking.type);

    // Map existing booking to BookingDetails format for the form
    const details: BookingDetails = {
      type: booking.type,
      provider: booking.provider || '',
      confirmationNumber: booking.bookingReference,
      flightNumber: '', // usage varies, might be in provider or ref
      startTime: booking.startTime ? new Date(booking.startTime).toISOString() : '',
      endTime: booking.endTime ? new Date(booking.endTime).toISOString() : '',
      cost: booking.cost?.toString() || '0',
      location: booking.location || '',
      startLocation: booking.startLocation,
      endLocation: booking.endLocation,
      notes: '',
      segments: booking.segments?.map(s => ({
        startLocation: s.startLocation,
        endLocation: s.endLocation,
        startTime: s.startTime instanceof Date ? s.startTime.toISOString() : new Date(s.startTime).toISOString(),
        endTime: s.endTime instanceof Date ? s.endTime.toISOString() : new Date(s.endTime).toISOString(),
        provider: s.provider || '',
        flightNumber: s.flightNumber || ''
      }))
    };

    // Extract flight number if possible (often stored in booking ref or provider for single legs)
    if (booking.type === 'flight' && !details.segments?.length) {
      // approximate mapping if needed, but the form handles it
    }

    this.parsedBookingData.set(details);
  }

  async deleteBooking(booking: Booking) {
    const confirmed = await this.confirmationService.confirm(
      'Delete Booking',
      'Are you sure you want to delete this booking?',
      'Delete',
      'Cancel',
      'danger'
    );

    if (confirmed) {
      this.bookingService.deleteBooking(this.tripId, booking.id).subscribe();
    }
  }

  toggleStatus(booking: Booking) {
    const newStatus = booking.status === 'confirmed' ? 'pending' : 'confirmed';
    const updatedBooking = { ...booking, status: newStatus as 'confirmed' | 'pending' | 'cancelled' };
    this.bookingService.updateBooking(updatedBooking).subscribe();
  }

  onSave(bookingData: any) {
    const details = bookingData.details || {};

    // Map specific form data to generic Booking interface
    const genericBooking: Partial<Booking> = {
      tripId: this.tripId,
      type: bookingData.type,
      status: this.editingBooking ? this.editingBooking.status : 'confirmed',
      cost: bookingData.cost || 0,
      bookingReference: details.bookingReference || details.confirmationCode || details.flightNumber || 'REF-' + Date.now(),
      // Map other fields based on type
      provider: details.airline || details.hotelName || details.provider,
      location: details.address || details.location,
      startLocation: details.departureAirport || details.pickupLocation,
      endLocation: details.arrivalAirport || details.dropoffLocation,
      startTime: details.checkIn || details.departureTime || details.pickupTime,
      endTime: details.checkOut || details.arrivalTime,
      segments: details.segments
    };

    if (this.editingBooking) {
      // Update existing booking
      const updatedBooking = { ...this.editingBooking, ...genericBooking };
      this.bookingService.updateBooking(updatedBooking as Booking).subscribe(() => {
        this.closeForm();
      });
    } else {
      // Create new booking
      this.bookingService.addBooking(genericBooking as Booking).subscribe(() => {
        this.closeForm();
      });
    }
  }

  getIconForType(type: string): string {
    switch (type) {
      case 'flight': return '✈️';
      case 'hotel': return '🏨';
      case 'taxi': return '🚖';
      default: return '📅';
    }
  }

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    if (file) {
      this.isUploading.set(true);
      this.aiService.parseDocument(file).subscribe({
        next: (details) => {
          this.processParsedDocument(details);
          this.isUploading.set(false);
        },
        error: (err) => {
          console.error('Error parsing document:', err);
          this.isUploading.set(false);
          // TODO: Show error notification
        }
      });
    }
  }

  processParsedDocument(details: BookingDetails) {
    // Determine type based on AI response
    let type: 'flight' | 'hotel' | 'taxi' = 'flight'; // default
    if (details.type?.toLowerCase().includes('hotel')) type = 'hotel';
    if (details.type?.toLowerCase().includes('car') || details.type?.toLowerCase().includes('taxi')) type = 'taxi';

    this.openForm(type);

    // Pre-fill form data (this requires the child components to accept input or a shared service)
    // For now, we'll use a hacky way to pass data via a temporary property on the component instance
    // Ideally, we should refactor child components to accept an @Input() initialData

    // Since we can't easily access the child component instance immediately after *ngIf,
    // we might need to store this data in a signal and pass it down.
    // Let's add an `initialData` signal to this component and pass it to children.
    this.parsedBookingData.set(details);
  }

  parsedBookingData = signal<BookingDetails | null>(null);

  getAffiliateLink(booking: Booking): string {
    switch (booking.type) {
      case 'flight':
        // Search on Skyscanner
        return `https://www.skyscanner.com/transport/flights?origin=${encodeURIComponent(booking.startLocation || '')}&destination=${encodeURIComponent(booking.endLocation || '')}`;
      case 'hotel':
        // Search on Booking.com
        return `https://www.booking.com/searchresults.html?ss=${encodeURIComponent(booking.location || booking.provider || '')}`;
      case 'taxi':
        // Search on Rentalcars.com (part of Booking holdings)
        return `https://www.rentalcars.com/search-results?location=${encodeURIComponent(booking.startLocation || '')}`;
      default:
        return '#';
    }
  }
}
