import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService, UserProfile } from '../../core/services/user.service';

@Component({
    selector: 'app-user-profile',
    standalone: true,
    imports: [CommonModule, FormsModule],
    templateUrl: './user-profile.component.html',
    styleUrl: './user-profile.component.css'
})
export class UserProfileComponent implements OnInit {
    // Simulate logged-in user ID
    userId = 1;

    profile = signal<UserProfile | null>(null);
    isLoading = signal<boolean>(false);
    isSaving = signal<boolean>(false);
    message = signal<{ text: string, type: 'success' | 'error' } | null>(null);

    constructor(private userService: UserService) { }

    ngOnInit() {
        this.loadProfile();
    }

    loadProfile() {
        this.isLoading.set(true);
        this.userService.getUserProfile(this.userId).subscribe({
            next: (data) => {
                this.profile.set(data);
                this.isLoading.set(false);
            },
            error: (err) => {
                console.error('Error loading profile:', err);
                this.message.set({ text: 'Failed to load profile.', type: 'error' });
                this.isLoading.set(false);
            }
        });
    }

    saveProfile() {
        if (!this.profile()) return;

        this.isSaving.set(true);
        this.message.set(null);

        this.userService.updateUserProfile(this.userId, this.profile()!).subscribe({
            next: (updatedProfile) => {
                this.profile.set(updatedProfile);
                this.message.set({ text: 'Profile updated successfully!', type: 'success' });
                this.isSaving.set(false);
                setTimeout(() => this.message.set(null), 3000);
            },
            error: (err) => {
                console.error('Error updating profile:', err);
                this.message.set({ text: 'Failed to update profile.', type: 'error' });
                this.isSaving.set(false);
            }
        });
    }
}
