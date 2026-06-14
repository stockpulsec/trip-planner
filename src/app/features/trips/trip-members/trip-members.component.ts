import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { TripMemberService, TripMember } from '../../../core/services/trip-member.service';

@Component({
  selector: 'app-trip-members',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-8 animate-fade-in-up">
      <!-- Invite Member -->
      <div class="bg-white p-8 rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 relative overflow-hidden">
        <div class="absolute top-0 right-0 w-32 h-32 bg-indigo-50 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
        <h3 class="text-xl font-bold text-slate-900 mb-6 flex items-center relative z-10">
          <span class="bg-indigo-50 p-2 rounded-lg mr-3 text-indigo-600">
             <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path></svg>
          </span>
          Invite Crew
        </h3>
        <div class="flex gap-4 relative z-10">
          <div class="relative flex-1">
            <div class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg class="h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
              </svg>
            </div>
            <input
              type="email"
              [(ngModel)]="inviteEmail"
              placeholder="Enter email address"
              class="block w-full pl-10 sm:text-sm border border-slate-200 rounded-xl py-3 bg-slate-50 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all shadow-sm"
            />
          </div>
          <button
            (click)="inviteMember()"
            [disabled]="!inviteEmail || isInviting()"
            class="px-6 py-3 border border-transparent rounded-xl text-sm font-bold text-white bg-gradient-to-r from-blue-900 to-indigo-900 hover:from-blue-800 hover:to-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-indigo-900/20 hover:-translate-y-0.5 transition-all"
          >
            {{ isInviting() ? 'Sending...' : 'Invite' }}
          </button>
        </div>
        <p *ngIf="errorMessage()" class="mt-3 text-sm text-red-600 flex items-center">
            <svg class="w-4 h-4 mr-1" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd"></path></svg>
            {{ errorMessage() }}
        </p>
      </div>

      <!-- Members List -->
      <div class="bg-white rounded-[2rem] shadow-xl shadow-slate-200/50 border border-slate-100 overflow-hidden">
        <div class="px-8 py-6 border-b border-slate-100 bg-slate-50/50">
          <h3 class="text-xl font-bold text-slate-900">Trip Members</h3>
        </div>
        <ul class="divide-y divide-slate-100">
          <li *ngFor="let member of members()" class="px-8 py-5 flex items-center justify-between hover:bg-slate-50/50 transition-colors">
            <div class="flex items-center">
              <div class="h-12 w-12 rounded-2xl bg-gradient-to-br from-indigo-100 to-blue-100 flex items-center justify-center text-indigo-700 font-extrabold shadow-sm border border-indigo-200/50 text-lg">
                {{ (member.userName || member.email || '?').charAt(0).toUpperCase() }}
              </div>
              <div class="ml-5">
                <p class="text-base font-bold text-slate-900">{{ member.userName || 'Pending User' }}</p>
                <div class="flex items-center mt-0.5">
                    <svg class="w-3.5 h-3.5 text-slate-400 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
                    <p class="text-sm text-slate-500">{{ member.email }}</p>
                </div>
              </div>
            </div>
            <div class="flex items-center gap-6">
              <span
                class="px-3 py-1 inline-flex text-xs leading-5 font-bold rounded-full border"
                [ngClass]="{
                  'bg-emerald-50 text-emerald-700 border-emerald-100': member.status === 'ACCEPTED',
                  'bg-amber-50 text-amber-700 border-amber-100': member.status === 'PENDING'
                }"
              >
                {{ member.status === 'ACCEPTED' ? 'Active' : 'Pending' }}
              </span>
              <button
                *ngIf="member.role !== 'OWNER'"
                (click)="member.userId && removeMember(member.userId)"
                class="text-slate-400 hover:text-red-600 transition-colors p-2 hover:bg-red-50 rounded-lg"
                title="Remove Member"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
              </button>
              <span *ngIf="member.role === 'OWNER'" class="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-1 rounded border border-indigo-100">
                OWNER
              </span>
            </div>
          </li>
          <li *ngIf="members().length === 0" class="px-8 py-12 text-center">
            <div class="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100 mb-4 text-3xl">
                👋
            </div>
            <h3 class="text-lg font-bold text-slate-900">It's quiet here</h3>
            <p class="text-slate-500 mt-1">Invite your friends to start planning together!</p>
          </li>
        </ul>
      </div>
    </div>
  `
})
export class TripMembersComponent implements OnInit {
  @Input() tripId!: string;

  inviteEmail = '';
  isInviting = signal(false);
  errorMessage = signal('');

  members = this.tripMemberService.members;

  constructor(private tripMemberService: TripMemberService) { }

  ngOnInit() {
    if (this.tripId) {
      this.tripMemberService.getMembers(this.tripId).subscribe();
    }
  }

  inviteMember() {
    if (!this.inviteEmail) return;

    // Basic email validation
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    if (!emailRegex.test(this.inviteEmail)) {
      this.errorMessage.set('Please enter a valid email address.');
      return;
    }

    this.isInviting.set(true);
    this.errorMessage.set('');

    this.tripMemberService.addMember(this.tripId, this.inviteEmail).subscribe({
      next: () => {
        this.inviteEmail = '';
        this.isInviting.set(false);
      },
      error: (err) => {
        // Handle various error formats
        let msg = 'Failed to invite member';
        if (typeof err.error === 'string') {
          msg = err.error;
        } else if (err.error?.message) {
          msg = err.error.message;
        } else if (err.error?.error) {
          msg = err.error.error;
        }

        this.errorMessage.set(msg);
        this.isInviting.set(false);
      }
    });
  }

  removeMember(userId: number) {
    if (confirm('Are you sure you want to remove this member?')) {
      this.tripMemberService.removeMember(this.tripId, userId).subscribe();
    }
  }
}
