import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, tap } from 'rxjs';

export type BookingType = 'hotel' | 'flight' | 'taxi';

export interface HotelBookingDetails {
  hotelName: string;
  address: string;
  checkIn: Date;
  checkOut: Date;
  roomType: string;
  confirmationCode: string;
}

export interface FlightBookingDetails {
  airline: string;
  flightNumber: string;
  departureAirport: string;
  arrivalAirport: string;
  departureTime: Date;
  arrivalTime: Date;
  seatNumber: string;
}

export interface TaxiBookingDetails {
  provider: string;
  pickupLocation: string;
  dropoffLocation: string;
  pickupTime: Date;
  vehicleType: string;
  driverName?: string;
  driverPhone?: string;
}

export interface BookingSegment {
  id?: string;
  startLocation: string;
  endLocation: string;
  startTime: Date;
  endTime: Date;
  provider?: string;
  flightNumber?: string;
}

export interface Booking {
  id: string;
  tripId: string;
  type: BookingType;
  status: 'confirmed' | 'pending' | 'cancelled';
  cost: number;
  bookingReference: string;
  provider?: string;
  location?: string;
  startLocation?: string;
  endLocation?: string;
  startTime?: Date;
  endTime?: Date;
  segments?: BookingSegment[];
}

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private apiUrl = `${environment.apiUrl}/trips`;
  bookings = signal<Booking[]>([]);

  constructor(private http: HttpClient) { }

  getBookingsByTripId(tripId: string): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/${tripId}/bookings`).pipe(
      tap(bookings => this.bookings.set(bookings))
    );
  }

  addBooking(booking: Omit<Booking, 'id'>): Observable<Booking> {
    return this.http.post<Booking>(`${this.apiUrl}/${booking.tripId}/bookings`, booking).pipe(
      tap(newBooking => {
        this.bookings.update(current => [...current, newBooking]);
      })
    );
  }

  deleteBooking(tripId: string, bookingId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${tripId}/bookings/${bookingId}`).pipe(
      tap(() => {
        this.bookings.update(current => current.filter(b => b.id !== bookingId));
      })
    );
  }

  updateBooking(booking: Booking): Observable<Booking> {
    return this.http.put<Booking>(`${this.apiUrl}/${booking.tripId}/bookings/${booking.id}`, booking).pipe(
      tap(updatedBooking => {
        this.bookings.update(current =>
          current.map(b => b.id === updatedBooking.id ? updatedBooking : b)
        );
      })
    );
  }
}
