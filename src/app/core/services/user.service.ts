import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface UserProfile {
    id: number;
    email: string;
    name: string;
    profilePictureUrl?: string;
    homeAirport?: string;
    preferredCurrency?: string;
    travelStyle?: string;
    phoneNumber?: string;
}

@Injectable({
    providedIn: 'root'
})
export class UserService {
    private apiUrl = `${environment.apiUrl}/users`;

    constructor(private http: HttpClient) { }

    getUserProfile(userId: number): Observable<UserProfile> {
        return this.http.get<UserProfile>(`${this.apiUrl}/profile/${userId}`);
    }

    updateUserProfile(userId: number, profile: UserProfile): Observable<UserProfile> {
        return this.http.put<UserProfile>(`${this.apiUrl}/profile/${userId}`, profile);
    }
}
