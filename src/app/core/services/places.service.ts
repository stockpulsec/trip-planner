import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, tap } from 'rxjs';

export interface Place {
  id: string;
  tripId: string;
  name: string;
  address: string;
  description?: string;
  imageUrl?: string;
  status: 'must-visit' | 'visited' | 'maybe';
  latitude?: number;
  longitude?: number;
}

@Injectable({
  providedIn: 'root'
})
export class PlacesService {
  private apiUrl = `${environment.apiUrl}/trips`;
  places = signal<Place[]>([]);

  constructor(private http: HttpClient) { }

  getPlacesByTripId(tripId: string): Observable<Place[]> {
    return this.http.get<Place[]>(`${this.apiUrl}/${tripId}/places`).pipe(
      tap(places => this.places.set(places))
    );
  }

  addPlace(place: Omit<Place, 'id'>): Observable<Place> {
    return this.http.post<Place>(`${this.apiUrl}/${place.tripId}/places`, place).pipe(
      tap(newPlace => {
        this.places.update(current => [...current, newPlace]);
      })
    );
  }

  deletePlace(tripId: string, placeId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${tripId}/places/${placeId}`).pipe(
      tap(() => {
        this.places.update(current => current.filter(p => p.id !== placeId));
      })
    );
  }

  updateStatus(tripId: string, placeId: string, status: Place['status']): Observable<Place> {
    // We need to fetch the place first or just send the status update if backend supports PATCH
    // Here we assume we need to send the full object or just the status if backend supports it.
    // My backend implementation for PUT expects the full PlaceRequest.
    // Ideally I should have implemented PATCH or a specific endpoint for status.
    // For now, I'll fetch the place from the local signal (optimistic) and send it.
    const place = this.places().find(p => p.id === placeId);
    if (!place) return new Observable(); // Should handle error

    const updatedPlace = { ...place, status };
    return this.http.put<Place>(`${this.apiUrl}/${tripId}/places/${placeId}`, updatedPlace).pipe(
      tap(res => {
        this.places.update(current =>
          current.map(p => p.id === placeId ? res : p)
        );
      })
    );
  }
}
