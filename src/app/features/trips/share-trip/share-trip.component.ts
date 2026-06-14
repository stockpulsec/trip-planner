import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-share-trip',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './share-trip.component.html',
  styleUrl: './share-trip.component.css'
})
export class ShareTripComponent implements OnInit {
  @Input() tripId!: string;
  @Input() tripName!: string;
  @Output() close = new EventEmitter<void>();

  shareLink = '';
  copied = false;

  ngOnInit() {
    // Generate a mock shareable link
    const baseUrl = window.location.origin;
    this.shareLink = `${baseUrl}/trips/${this.tripId}/share?token=${Math.random().toString(36).substr(2, 9)}`;
  }

  copyLink() {
    navigator.clipboard.writeText(this.shareLink).then(() => {
      this.copied = true;
      setTimeout(() => this.copied = false, 2000);
    });
  }

  shareViaEmail() {
    const subject = encodeURIComponent(`Check out my trip: ${this.tripName}`);
    const body = encodeURIComponent(`Hey, take a look at my trip plan for ${this.tripName} here: ${this.shareLink}`);
    window.open(`mailto:?subject=${subject}&body=${body}`);
  }
}
