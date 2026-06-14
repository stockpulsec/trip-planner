import { Component, Input, OnInit, OnChanges, SimpleChanges, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as L from 'leaflet';
import { Activity } from '../../../core/services/itinerary.service';

@Component({
    selector: 'app-map-view',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './map-view.component.html',
    styleUrl: './map-view.component.css'
})
export class MapViewComponent implements OnInit, OnChanges, AfterViewInit {
    @Input() activities: Activity[] = [];
    @Input() selectedDay: number = 1;

    private map: L.Map | null = null;
    private markers: L.Marker[] = [];
    private polylines: L.Polyline[] = [];

    // Activity type colors
    private activityColors: { [key: string]: string } = {
        'sightseeing': '#3B82F6', // blue
        'food': '#F97316', // orange
        'travel': '#10B981', // green
        'shopping': '#A855F7', // purple
        'lodging': '#EF4444', // red
        'nature': '#14B8A6', // teal
        'relaxation': '#8B5CF6', // violet
        'other': '#6B7280' // gray
    };

    ngOnInit() {
        // Fix for default marker icon issue with Leaflet in Angular
        const iconRetinaUrl = 'assets/marker-icon-2x.png';
        const iconUrl = 'assets/marker-icon.png';
        const shadowUrl = 'assets/marker-shadow.png';
        const iconDefault = L.icon({
            iconRetinaUrl,
            iconUrl,
            shadowUrl,
            iconSize: [25, 41],
            iconAnchor: [12, 41],
            popupAnchor: [1, -34],
            tooltipAnchor: [16, -28],
            shadowSize: [41, 41]
        });
        L.Marker.prototype.options.icon = iconDefault;
    }

    ngAfterViewInit() {
        this.initMap();
        this.updateMap();
    }

    ngOnChanges(changes: SimpleChanges) {
        if ((changes['activities'] || changes['selectedDay']) && this.map) {
            this.updateMap();
        }
    }

    private initMap() {
        if (this.map) return;

        this.map = L.map('map', {
            center: [37.7749, -122.4194], // Default to San Francisco
            zoom: 13
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            maxZoom: 19,
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);
    }

    private updateMap() {
        if (!this.map) return;

        // Clear existing markers and polylines
        this.markers.forEach(marker => marker.remove());
        this.polylines.forEach(polyline => polyline.remove());
        this.markers = [];
        this.polylines = [];

        // Filter activities for selected day
        const dayActivities = this.activities
            .filter(a => a.dayNumber === this.selectedDay && a.latitude && a.longitude)
            .sort((a, b) => {
                // Sort by sequence order if available, otherwise by start time
                if (a.startTime && b.startTime) {
                    return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
                }
                return 0;
            });

        if (dayActivities.length === 0) {
            // No activities with coordinates for this day
            this.map.setView([37.7749, -122.4194], 13);
            return;
        }

        // Add markers
        const bounds: L.LatLngExpression[] = [];
        dayActivities.forEach((activity, index) => {
            const lat = activity.latitude!;
            const lng = activity.longitude!;
            bounds.push([lat, lng]);

            const color = this.activityColors[activity.type] || this.activityColors['other'];

            // Create custom marker with number
            const markerHtml = `
        <div style="
          background-color: ${color};
          width: 30px;
          height: 30px;
          border-radius: 50%;
          border: 3px solid white;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: bold;
          color: white;
          font-size: 14px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.3);
        ">${index + 1}</div>
      `;

            const customIcon = L.divIcon({
                html: markerHtml,
                className: 'custom-marker',
                iconSize: [30, 30],
                iconAnchor: [15, 15],
                popupAnchor: [0, -15]
            });

            const marker = L.marker([lat, lng], { icon: customIcon })
                .bindPopup(`
          <div style="min-width: 200px;">
            <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: bold;">${activity.title}</h3>
            <p style="margin: 4px 0; color: #666; font-size: 14px;">
              <strong>Time:</strong> ${activity.time || 'N/A'}
            </p>
            <p style="margin: 4px 0; color: #666; font-size: 14px;">
              <strong>Location:</strong> ${activity.location}
            </p>
            <p style="margin: 4px 0;">
              <span style="
                background-color: ${color};
                color: white;
                padding: 2px 8px;
                border-radius: 12px;
                font-size: 12px;
                text-transform: capitalize;
              ">${activity.type}</span>
            </p>
          </div>
        `)
                .addTo(this.map!);

            this.markers.push(marker);
        });

        // Draw polylines connecting activities
        if (dayActivities.length > 1) {
            for (let i = 0; i < dayActivities.length - 1; i++) {
                const current = dayActivities[i];
                const next = dayActivities[i + 1];

                if (current.latitude && current.longitude && next.latitude && next.longitude) {
                    const color = this.activityColors[current.type] || this.activityColors['other'];
                    const isDashed = current.type === 'travel';

                    const polyline = L.polyline(
                        [[current.latitude, current.longitude], [next.latitude, next.longitude]],
                        {
                            color: color,
                            weight: 3,
                            opacity: 0.7,
                            dashArray: isDashed ? '10, 10' : undefined
                        }
                    ).addTo(this.map!);

                    this.polylines.push(polyline);
                }
            }
        }

        // Fit map to show all markers
        if (bounds.length > 0) {
            const latLngBounds = L.latLngBounds(bounds as L.LatLngTuple[]);
            this.map.fitBounds(latLngBounds, { padding: [50, 50] });
        }
    }

    get filteredActivities() {
        return this.activities.filter(a => a.dayNumber === this.selectedDay);
    }

    get uniqueDays() {
        return [...new Set(this.activities.map(a => a.dayNumber))].sort((a, b) => a - b);
    }
}
