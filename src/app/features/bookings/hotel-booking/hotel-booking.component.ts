import { Component, EventEmitter, Output, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BookingService, HotelBookingDetails } from '../../../core/services/booking.service';
import { BookingDetails } from '../../../core/services/ai.service';

@Component({
  selector: 'app-hotel-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './hotel-booking.component.html',
  styleUrl: './hotel-booking.component.css'
})
export class HotelBookingComponent implements OnChanges {
  @Input() initialData: BookingDetails | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  booking: Partial<HotelBookingDetails> = {};
  cost: number = 0;

  constructor() { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialData'] && changes['initialData'].currentValue) {
      const data = changes['initialData'].currentValue as BookingDetails;
      this.populateForm(data);
    }
  }

  populateForm(data: BookingDetails) {
    this.booking.hotelName = data.provider;
    this.booking.confirmationCode = data.confirmationNumber;
    if (data.startTime) this.booking.checkIn = new Date(data.startTime);
    if (data.endTime) this.booking.checkOut = new Date(data.endTime);
    this.booking.address = data.location;
    // Try to parse cost
    if (data.cost) {
      const costStr = data.cost.replace(/[^0-9.]/g, '');
      this.cost = parseFloat(costStr) || 0;
    }
  }

  onSubmit() {
    this.save.emit({
      type: 'hotel',
      status: 'confirmed',
      cost: this.cost,
      details: this.booking
    });
    this.close.emit();
  }
}
