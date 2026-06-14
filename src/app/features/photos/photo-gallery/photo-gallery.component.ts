import { Component, Input, computed, signal, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PhotoService, Photo } from '../../../core/services/photo.service';

import { ConfirmationDialogService } from '../../../core/services/confirmation-dialog.service';

@Component({
  selector: 'app-photo-gallery',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './photo-gallery.component.html',
  styleUrl: './photo-gallery.component.css'
})
export class PhotoGalleryComponent implements OnChanges {
  @Input() tripId!: string;

  photos = this.photoService.photos;

  showUploadForm = false;
  newPhotoUrl = '';
  newPhotoCaption = '';

  constructor(
    private photoService: PhotoService,
    private confirmationService: ConfirmationDialogService
  ) { }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['tripId'] && changes['tripId'].currentValue) {
      this.photoService.getPhotosByTripId(changes['tripId'].currentValue).subscribe();
    }
  }

  onFileSelected(event: any) {
    // Mock file upload - in a real app, this would upload to a server/storage
    // Here we just simulate it by using a placeholder or reading the file locally if needed
    // For simplicity in this mock, we'll just ask for a URL input, but let's pretend this does something
    alert('In this demo, please paste an image URL directly.');
  }

  addPhoto() {
    if (this.newPhotoUrl) {
      this.photoService.addPhoto({
        tripId: this.tripId,
        url: this.newPhotoUrl,
        caption: this.newPhotoCaption
      }).subscribe(() => {
        this.showUploadForm = false;
        this.newPhotoUrl = '';
        this.newPhotoCaption = '';
      });
    }
  }

  async deletePhoto(id: string) {
    const confirmed = await this.confirmationService.confirm(
      'Delete Photo',
      'Delete this photo?',
      'Delete',
      'Cancel',
      'danger'
    );

    if (confirmed) {
      this.photoService.deletePhoto(this.tripId, id).subscribe();
    }
  }
}
