import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from './auth.service';
import { Observable, tap } from 'rxjs';

export interface Trip {
  id: string;
  title: string;
  destination: string;
  startDate: Date;
  endDate: Date;
  imageUrl: string;
  imageAttribution?: string;
  imageLicense?: string;
  status: 'upcoming' | 'ongoing' | 'completed';
  budget?: number;
  overview?: string;
  advisories?: string;
}

@Injectable({
  providedIn: 'root'
})
export class TripService {
  private apiUrl = `${environment.apiUrl}/trips`;
  trips = signal<Trip[]>([]);

  constructor(private http: HttpClient, private authService: AuthService) { }

  getTrips(): Observable<Trip[]> {
    const userId = this.authService.currentUser()?.id;
    if (!userId) return new Observable(observer => observer.next([]));

    return this.http.get<Trip[]>(`${this.apiUrl}?userId=${userId}`).pipe(
      tap(trips => {
        trips.forEach(trip => {
          trip.startDate = new Date(trip.startDate);
          trip.endDate = new Date(trip.endDate);
        });
        this.trips.set(trips);
      })
    );
  }

  getTripById(id: string): Observable<Trip> {
    return this.http.get<Trip>(`${this.apiUrl}/${id}`).pipe(
      tap(trip => {
        trip.startDate = new Date(trip.startDate);
        trip.endDate = new Date(trip.endDate);
      })
    );
  }

  addTrip(trip: Omit<Trip, 'id'>): Observable<Trip> {
    const userId = this.authService.currentUser()?.id;
    return this.http.post<Trip>(`${this.apiUrl}?userId=${userId}`, trip).pipe(
      tap(newTrip => {
        newTrip.startDate = new Date(newTrip.startDate);
        newTrip.endDate = new Date(newTrip.endDate);
        this.trips.update(trips => [newTrip, ...trips]);
      })
    );
  }

  updateTrip(id: string, trip: Partial<Trip>): Observable<Trip> {
    return this.http.put<Trip>(`${this.apiUrl}/${id}`, trip).pipe(
      tap(updatedTrip => {
        updatedTrip.startDate = new Date(updatedTrip.startDate);
        updatedTrip.endDate = new Date(updatedTrip.endDate);
        this.trips.update(trips => trips.map(t => t.id === id ? updatedTrip : t));
      })
    );
  }

  deleteTrip(id: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`).pipe(
      tap(() => {
        this.trips.update(trips => trips.filter(t => t.id !== id));
      })
    );
  }
}
