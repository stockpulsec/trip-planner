import { Component, Input, computed, signal, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PlacesService, Place } from '../../../core/services/places.service';
import { HttpClient } from '@angular/common/http';

import { ConfirmationDialogService } from '../../../core/services/confirmation-dialog.service';

@Component({
  selector: 'app-places-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './places-list.component.html',
  styleUrl: './places-list.component.css'
})
export class PlacesListComponent implements OnChanges {
  @Input() tripId!: string;

  places = this.placesService.places;

  showAddForm = false;
  newPlace: Partial<Place> = {
    status: 'must-visit'
  };

  // Map related properties
  map: any;
  marker: any;
  searchQuery = '';
  searchResults: any[] = [];
  isSearching = false;
  defaultCenter = { lat: 48.8566, lng: 2.3522 }; // Paris default

  constructor(
    private placesService: PlacesService,
    private http: HttpClient,
    private confirmationService: ConfirmationDialogService
  ) { }

  ngOnInit() {
    // Map initialized when form opens or after view init if needed
  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['tripId'] && changes['tripId'].currentValue) {
      this.placesService.getPlacesByTripId(changes['tripId'].currentValue).subscribe();
    }
  }

  toggleAddForm() {
    this.showAddForm = !this.showAddForm;
    if (this.showAddForm) {
      setTimeout(() => this.initMap(), 100);
    }
  }

  initMap() {
    if (this.map) {
      this.map.invalidateSize();
      return;
    }

    const L = (window as any).L;
    if (!L) return;

    this.map = L.map('map').setView([this.defaultCenter.lat, this.defaultCenter.lng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(this.map);

    this.marker = L.marker([this.defaultCenter.lat, this.defaultCenter.lng], { draggable: true }).addTo(this.map);

    this.marker.on('dragend', () => {
      const position = this.marker.getLatLng();
      this.newPlace.latitude = position.lat;
      this.newPlace.longitude = position.lng;
      // Reverse geocoding could go here to update address
    });

    // Click on map to set location
    this.map.on('click', (e: any) => {
      this.marker.setLatLng(e.latlng);
      this.newPlace.latitude = e.latlng.lat;
      this.newPlace.longitude = e.latlng.lng;
    });
  }

  searchTimeout: any;

  onSearchInput(event: any) {
    const query = event.target.value;
    this.searchQuery = query;

    if (this.searchTimeout) clearTimeout(this.searchTimeout);

    if (query.length >= 3) {
      this.isSearching = true;
      this.searchTimeout = setTimeout(() => {
        this.searchPlaces();
      }, 300);
    } else {
      this.searchResults = [];
      this.isSearching = false;
    }
  }

  searchPlaces() {
    if (!this.searchQuery || this.searchQuery.length < 3) return;

    this.isSearching = true;
    // Request extratags to get wikipedia info
    this.http.get<any[]>(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(this.searchQuery)}&extratags=1`)
      .subscribe({
        next: (results) => {
          this.searchResults = results;
          this.isSearching = false;
        },
        error: () => {
          this.isSearching = false;
        }
      });
  }

  selectPlace(result: any) {
    this.newPlace.name = result.display_name.split(',')[0];
    this.newPlace.address = result.display_name;
    this.newPlace.latitude = parseFloat(result.lat);
    this.newPlace.longitude = parseFloat(result.lon);

    // Try to fetch image from Wikipedia if available
    if (result.extratags && result.extratags.wikipedia) {
      this.fetchWikipediaImage(result.extratags.wikipedia);
    } else {
      // Fallback: Search Wikipedia by name
      this.searchWikipediaByName(this.newPlace.name!);
    }

    this.searchResults = [];
    this.searchQuery = result.display_name;

    if (this.map && (window as any).L) {
      const latLng = [this.newPlace.latitude, this.newPlace.longitude];
      this.map.setView(latLng, 15);
      this.marker.setLatLng(latLng);
    }
  }

  fetchWikipediaImage(wikiPage: string) {
    // wikiPage format is usually "en:Page_Title"
    const parts = wikiPage.split(':');
    const lang = parts.length > 1 ? parts[0] : 'en';
    const title = parts.length > 1 ? parts[1] : parts[0];

    const url = `https://${lang}.wikipedia.org/w/api.php?action=query&titles=${encodeURIComponent(title)}&prop=pageimages&format=json&pithumbsize=500&origin=*`;

    this.http.get<any>(url).subscribe({
      next: (data) => {
        const pages = data.query?.pages;
        if (pages) {
          const pageId = Object.keys(pages)[0];
          const page = pages[pageId];
          if (page.thumbnail && page.thumbnail.source) {
            this.newPlace.imageUrl = page.thumbnail.source;
          } else {
            // If page found but no image, try fallback
            if (this.newPlace.imageUrl?.includes('unsplash')) {
              // already has default or previous, maybe keep it or try name search if we haven't
            }
          }
        }
      }
    });
  }

  searchWikipediaByName(query: string) {
    const url = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&format=json&origin=*`;

    this.http.get<any>(url).subscribe({
      next: (data) => {
        if (data.query && data.query.search && data.query.search.length > 0) {
          const bestMatch = data.query.search[0];
          this.fetchWikipediaImage(`en:${bestMatch.title}`);
        } else {
          this.newPlace.imageUrl = 'https://images.unsplash.com/photo-1500835556837-99ac94a94552?auto=format&fit=crop&q=80&w=800';
        }
      },
      error: () => {
        this.newPlace.imageUrl = 'https://images.unsplash.com/photo-1500835556837-99ac94a94552?auto=format&fit=crop&q=80&w=800';
      }
    });
  }

  addPlace() {
    if (this.newPlace.name) { // Address might be optional if just clicking on map
      this.placesService.addPlace({
        tripId: this.tripId,
        name: this.newPlace.name,
        address: this.newPlace.address || 'Selected on map',
        description: this.newPlace.description || '',
        imageUrl: this.newPlace.imageUrl || 'https://images.unsplash.com/photo-1500835556837-99ac94a94552?auto=format&fit=crop&q=80&w=800',
        status: this.newPlace.status as any || 'must-visit',
        latitude: this.newPlace.latitude,
        longitude: this.newPlace.longitude
      }).subscribe(() => {
        this.showAddForm = false;
        this.newPlace = { status: 'must-visit' };
        this.searchQuery = '';
      });
    }
  }

  async deletePlace(id: string) {
    const confirmed = await this.confirmationService.confirm(
      'Remove Place',
      'Are you sure you want to remove this place?',
      'Remove',
      'Cancel',
      'danger'
    );

    if (confirmed) {
      this.placesService.deletePlace(this.tripId, id).subscribe();
    }
  }

  updateStatus(place: Place, event: any) {
    this.placesService.updateStatus(this.tripId, place.id, event.target.value).subscribe();
  }
}
