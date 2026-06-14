import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, tap } from 'rxjs';

export interface Photo {
  id: string;
  tripId: string;
  url: string;
  caption?: string;
  dateAdded: Date;
}

@Injectable({
  providedIn: 'root'
})
export class PhotoService {
  private apiUrl = `${environment.apiUrl}/trips`;
  photos = signal<Photo[]>([]);

  constructor(private http: HttpClient) { }

  getPhotosByTripId(tripId: string): Observable<Photo[]> {
    return this.http.get<Photo[]>(`${this.apiUrl}/${tripId}/photos`).pipe(
      tap(photos => this.photos.set(photos))
    );
  }

  addPhoto(photo: Omit<Photo, 'id' | 'dateAdded'>): Observable<Photo> {
    return this.http.post<Photo>(`${this.apiUrl}/${photo.tripId}/photos`, photo).pipe(
      tap(newPhoto => {
        this.photos.update(current => [newPhoto, ...current]);
      })
    );
  }

  deletePhoto(tripId: string, photoId: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${tripId}/photos/${photoId}`).pipe(
      tap(() => {
        this.photos.update(current => current.filter(p => p.id !== photoId));
      })
    );
  }
}
