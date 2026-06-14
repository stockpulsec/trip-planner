import { Injectable, signal } from '@angular/core';

export interface ConfirmationOptions {
    title: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    type?: 'danger' | 'warning' | 'info';
}

@Injectable({
    providedIn: 'root'
})
export class ConfirmationDialogService {
    isOpen = signal(false);
    options = signal<ConfirmationOptions>({
        title: 'Confirm Action',
        message: 'Are you sure?',
        confirmText: 'Confirm',
        cancelText: 'Cancel',
        type: 'warning'
    });

    private resolveRef: ((value: boolean) => void) | null = null;

    confirm(title: string, message: string, confirmText = 'Confirm', cancelText = 'Cancel', type: 'danger' | 'warning' | 'info' = 'warning'): Promise<boolean> {
        this.options.set({ title, message, confirmText, cancelText, type });
        this.isOpen.set(true);

        return new Promise<boolean>((resolve) => {
            this.resolveRef = resolve;
        });
    }

    close(result: boolean) {
        this.isOpen.set(false);
        if (this.resolveRef) {
            this.resolveRef(result);
            this.resolveRef = null;
        }
    }
}
