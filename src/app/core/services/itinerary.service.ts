import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, tap, map } from 'rxjs';

export interface Activity {
  id: string;
  tripId: string;
  dayNumber: number; // Day number (1, 2, 3...)
  time: string; // e.g., "10:00 AM"
  title: string;
  location: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  type: 'sightseeing' | 'food' | 'travel' | 'shopping' | 'other';
  startTime?: Date;
  endTime?: Date;
}

@Injectable({
  providedIn: 'root'
})
export class ItineraryService {
  private apiUrl = `${environment.apiUrl}/trips`;
  activities = signal<Activity[]>([]);

  constructor(private http: HttpClient) { }

  getActivitiesByTripId(tripId: string): Observable<Activity[]> {
    return this.http.get<Activity[]>(`${this.apiUrl}/${tripId}/itinerary`).pipe(
      map(activities => activities.map(a => ({
        ...a,
        time: a.time || this.formatTime(a.startTime)
      }))),
      tap(activities => this.activities.set(activities))
    );
  }

  private formatTime(date: Date | string | undefined): string {
    if (!date) return '';
    const d = new Date(date);
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }

  addActivity(activity: Omit<Activity, 'id'>): Observable<Activity> {
    // Convert frontend model to backend model if needed
    // For now assuming direct mapping or handling in backend
    return this.http.post<Activity>(`${this.apiUrl}/${activity.tripId}/itinerary`, activity).pipe(
      tap(newActivity => {
        this.activities.update(current => [...current, newActivity]);
      })
    );
  }

  updateActivity(activity: Activity): Observable<Activity> {
    return this.http.put<Activity>(`${this.apiUrl}/${activity.tripId}/itinerary/${activity.id}`, activity).pipe(
      tap(updatedActivity => {
        this.activities.update(current =>
          current.map(a => a.id === updatedActivity.id ? updatedActivity : a)
        );
      })
    );
  }

  deleteActivity(tripId: string, activityId: string): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${tripId}/activities/${activityId}`).pipe(
      tap(() => {
        const currentActivities = this.activities();
        this.activities.set(currentActivities.filter(a => a.id !== activityId));
      })
    );
  }

  reorderActivities(tripId: string, activityIds: string[], updateTimes: boolean = true): Observable<void> {
    return this.http.put<void>(`${this.apiUrl}/${tripId}/itinerary/reorder?updateTimes=${updateTimes}`, activityIds);
  }

  searchPlaces(query: string): Observable<any[]> {
    return this.http.get<any[]>(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}`);
  }

  getAlternatives(activity: Activity): Observable<{ alternatives: Activity[] }> {
    return this.http.post<{ alternatives: Activity[] }>(`${this.apiUrl}/ai/alternatives`, {
      activityTitle: activity.title,
      location: activity.location,
      type: activity.type
    });
  }
}
