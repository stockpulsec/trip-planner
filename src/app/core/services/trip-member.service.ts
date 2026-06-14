import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, tap } from 'rxjs';

export interface TripMember {
    id: number;
    tripId: number;
    userId?: number;
    userName?: string;
    email: string;
    role: 'OWNER' | 'MEMBER';
    status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
    profilePictureUrl?: string; // If backend adds this later, safe to keep or remove. DTO didn't show it but good for UI.
}

@Injectable({
    providedIn: 'root'
})
export class TripMemberService {
    private apiUrl = `${environment.apiUrl}/trips`;
    members = signal<TripMember[]>([]);

    constructor(private http: HttpClient) { }

    getMembers(tripId: string): Observable<TripMember[]> {
        return this.http.get<TripMember[]>(`${this.apiUrl}/${tripId}/members`).pipe(
            tap(members => this.members.set(members))
        );
    }

    addMember(tripId: string, email: string): Observable<TripMember> {
        return this.http.post<TripMember>(`${this.apiUrl}/${tripId}/members`, { email }).pipe(
            tap(newMember => {
                this.members.update(current => [...current, newMember]);
            })
        );
    }

    removeMember(tripId: string, userId: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${tripId}/members/${userId}`).pipe(
            tap(() => {
                this.members.update(current => current.filter(m => m.userId !== userId));
            })
        );
    }
}
