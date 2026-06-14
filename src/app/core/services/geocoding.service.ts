import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

@Injectable({
    providedIn: 'root'
})
export class GeocodingService {
    private readonly NOMINATIM_API_URL = 'https://nominatim.openstreetmap.org/search';

    constructor(private http: HttpClient) { }

    searchLocation(query: string): Observable<string[]> {
        if (!query || query.length < 3) {
            return of([]);
        }

        const params = {
            format: 'json',
            q: query,
            addressdetails: '1',
            limit: '5',
            accept_language: 'en' // Prefer English results
        };

        return this.http.get<any[]>(this.NOMINATIM_API_URL, { params }).pipe(
            map(results => results.map(result => result.display_name)),
            catchError(error => {
                console.error('Geocoding error:', error);
                return of([]);
            })
        );
    }
}
