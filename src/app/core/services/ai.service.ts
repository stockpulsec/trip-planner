import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface DestinationDetail {
    name: string;
    days?: number;
}

export interface TripGenerationRequest {
    destination: string;
    destinations?: string[];
    destinationDetails?: DestinationDetail[];
    startDate: string;
    endDate: string;
    budget: string;
    interests: string[];
    useMockData?: boolean;
}

export interface Activity {
    time: string;
    name: string;
    description: string;
    location: string;
    type: string;
}

export interface DayItinerary {
    dayNumber: number;
    date: string;
    title: string;
    activities: Activity[];
}

export interface TripGenerationResponse {
    tripTitle: string;
    description: string;
    itinerary: DayItinerary[];
}

export interface AlternativeSuggestionRequest {
    activityTitle: string;
    location: string;
    type: string;
}

export interface AlternativeSuggestionResponse {
    alternatives: Activity[];
}

export interface BookingSegmentDetails {
    startLocation: string;
    endLocation: string;
    startTime: string;
    endTime: string;
    provider: string;
    flightNumber: string;
    notes?: string;
}

export interface BookingDetails {
    type: string;
    provider: string;
    confirmationNumber: string;
    flightNumber?: string;
    startTime: string;
    endTime: string;
    cost: string;
    location: string;
    startLocation?: string;
    endLocation?: string;
    notes: string;
    segments?: BookingSegmentDetails[];
}

@Injectable({
    providedIn: 'root'
})
export class AiService {
    private apiUrl = `${environment.apiUrl}/ai`;

    constructor(private http: HttpClient) { }

    generateTrip(request: TripGenerationRequest): Observable<TripGenerationResponse> {
        return this.http.post<TripGenerationResponse>(`${this.apiUrl}/generate-trip`, request);
    }

    saveTrip(request: any): Observable<any> {
        return this.http.post<any>(`${this.apiUrl}/save-trip`, request);
    }

    suggestAlternatives(request: AlternativeSuggestionRequest): Observable<AlternativeSuggestionResponse> {
        return this.http.post<AlternativeSuggestionResponse>(`${this.apiUrl}/alternatives`, request);
    }

    parseDocument(file: File): Observable<BookingDetails> {
        const formData = new FormData();
        formData.append('file', file);
        return this.http.post<BookingDetails>(`${this.apiUrl}/parse-document`, formData);
    }
}
