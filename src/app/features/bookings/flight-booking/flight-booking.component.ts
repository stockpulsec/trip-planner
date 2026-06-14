import { Component, EventEmitter, Output, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BookingService, FlightBookingDetails, BookingSegment } from '../../../core/services/booking.service';
import { BookingDetails } from '../../../core/services/ai.service';

@Component({
  selector: 'app-flight-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './flight-booking.component.html',
  styleUrl: './flight-booking.component.css'
})
export class FlightBookingComponent implements OnChanges {
  @Input() initialData: BookingDetails | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  booking: Partial<FlightBookingDetails> = {};
  cost: number = 0;

  isMultiCity: boolean = false;
  segments: BookingSegment[] = [];

  constructor() { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialData'] && changes['initialData'].currentValue) {
      const data = changes['initialData'].currentValue as BookingDetails;
      this.populateForm(data);
    }
  }

  populateForm(data: BookingDetails) {
    this.booking.airline = data.provider;
    this.booking.flightNumber = data.flightNumber || data.confirmationNumber;

    if (data.startTime) this.booking.departureTime = new Date(data.startTime);
    if (data.endTime) this.booking.arrivalTime = new Date(data.endTime);

    this.booking.departureAirport = data.startLocation || data.location;
    this.booking.arrivalAirport = data.endLocation;

    // Try to parse cost
    if (data.cost) {
      const costStr = data.cost.replace(/[^0-9.]/g, '');
      this.cost = parseFloat(costStr) || 0;
    }

    // Handle segments
    if (data.segments && data.segments.length > 0) {
      this.isMultiCity = true;
      this.segments = data.segments.map(seg => ({
        startLocation: seg.startLocation,
        endLocation: seg.endLocation,
        startTime: new Date(seg.startTime),
        endTime: new Date(seg.endTime),
        provider: seg.provider,
        flightNumber: seg.flightNumber
      }));
    }
  }

  // Segment UI State
  isEditModalOpen: boolean = false;
  editingSegmentIndex: number | null = null;

  // Segment Form Model
  newSegment: Partial<BookingSegment> = {
    startTime: new Date(),
    endTime: new Date(new Date().getTime() + 3 * 60 * 60 * 1000) // +3 hours
  };

  openAddSegmentModal() {
    this.editingSegmentIndex = null;
    this.resetSegmentForm();
    this.isEditModalOpen = true;
  }

  openEditSegmentModal(index: number) {
    this.editingSegmentIndex = index;
    const seg = this.segments[index];
    this.newSegment = { ...seg };
    this.isEditModalOpen = true;
  }

  closeEditModal() {
    this.isEditModalOpen = false;
    this.editingSegmentIndex = null;
    this.resetSegmentForm();
  }

  parseDate(value: string): Date {
    return new Date(value);
  }

  saveSegment() {
    if (this.newSegment.startLocation && this.newSegment.endLocation) {
      const startTime = this.newSegment.startTime instanceof Date ? this.newSegment.startTime : new Date(this.newSegment.startTime || new Date());
      const endTime = this.newSegment.endTime instanceof Date ? this.newSegment.endTime : new Date(this.newSegment.endTime || startTime.getTime() + 3 * 3600000);

      const segmentData: BookingSegment = {
        startLocation: this.newSegment.startLocation,
        endLocation: this.newSegment.endLocation,
        startTime: startTime,
        endTime: endTime,
        provider: this.newSegment.provider,
        flightNumber: this.newSegment.flightNumber
      };

      if (this.editingSegmentIndex !== null) {
        // Update existing
        this.segments[this.editingSegmentIndex] = segmentData;
      } else {
        // Add new
        this.segments.push(segmentData);
      }

      this.closeEditModal();
    }
  }
  // addSegment, editSegment, cancelEditSegment removed in favor of modal methods

  resetSegmentForm() {
    this.newSegment = {
      provider: '',
      flightNumber: '',
      startLocation: '',
      endLocation: '',
      startTime: new Date(),
      endTime: new Date(new Date().getTime() + 3 * 60 * 60 * 1000)
    };
  }

  removeSegment(index: number) {
    if (confirm('Are you sure you want to delete this flight segment?')) {
      this.segments.splice(index, 1);
    }
  }

  onSubmit() {
    this.save.emit({
      type: 'flight',
      status: 'confirmed',
      cost: this.cost,
      details: {
        ...this.booking,
        segments: this.isMultiCity ? this.segments : undefined
      }
    });
    this.close.emit();
  }
}
