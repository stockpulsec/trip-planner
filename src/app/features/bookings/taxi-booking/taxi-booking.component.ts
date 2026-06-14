import { Component, EventEmitter, Output, Input, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BookingService, TaxiBookingDetails } from '../../../core/services/booking.service';
import { BookingDetails } from '../../../core/services/ai.service';

@Component({
  selector: 'app-taxi-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './taxi-booking.component.html',
  styleUrl: './taxi-booking.component.css'
})
export class TaxiBookingComponent implements OnChanges {
  @Input() initialData: BookingDetails | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  booking: Partial<TaxiBookingDetails> = {};
  cost: number = 0;

  constructor() { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['initialData'] && changes['initialData'].currentValue) {
      const data = changes['initialData'].currentValue as BookingDetails;
      this.populateForm(data);
    }
  }

  populateForm(data: BookingDetails) {
    this.booking.provider = data.provider;
    // TaxiBookingDetails doesn't have a specific confirmation number field, ignoring for now
    if (data.startTime) this.booking.pickupTime = new Date(data.startTime);
    this.booking.pickupLocation = data.location;
    // Try to parse cost
    if (data.cost) {
      const costStr = data.cost.replace(/[^0-9.]/g, '');
      this.cost = parseFloat(costStr) || 0;
    }
  }

  onSubmit() {
    this.save.emit({
      type: 'taxi',
      status: 'confirmed',
      cost: this.cost,
      details: this.booking
    });
    this.close.emit();
  }
}
