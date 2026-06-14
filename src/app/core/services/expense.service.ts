import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { Observable, tap } from 'rxjs';

export interface Expense {
    id: number;
    description: string;
    amount: number;
    date: string;
    payers?: Map<number, number>; // The map from DTO
    payerDetails?: ExpensePayer[]; // The list from DTO matching ExpensePayerDTO
    splits: ExpenseSplit[]; // Matches ExpenseSplitDTO list from DTO
}

export interface ExpensePayer {
    userId: number;
    userName: string;
    amountPaid: number;
}

export interface ExpenseSplit {
    userId: number;
    userName: string;
    amount: number;
    splitType?: 'EQUAL' | 'PERCENTAGE' | 'SHARES' | 'EXACT';
    percentage?: number;
    shares?: number;
}

export interface ExpenseSummary {
    netBalances: { [userName: string]: number };
}

@Injectable({
    providedIn: 'root'
})
export class ExpenseService {
    private apiUrl = `${environment.apiUrl}/trips`;
    expenses = signal<Expense[]>([]);
    summary = signal<ExpenseSummary | null>(null);

    constructor(private http: HttpClient) { }

    getExpenses(tripId: string): Observable<Expense[]> {
        return this.http.get<Expense[]>(`${this.apiUrl}/${tripId}/expenses`).pipe(
            tap(expenses => this.expenses.set(expenses))
        );
    }

    addExpense(tripId: string, expense: any): Observable<Expense> {
        return this.http.post<Expense>(`${this.apiUrl}/${tripId}/expenses`, expense).pipe(
            tap(newExpense => {
                this.expenses.update(current => [...current, newExpense]);
                this.getSummary(tripId).subscribe(); // Refresh summary
            })
        );
    }

    updateExpense(tripId: string, expenseId: number, expense: any): Observable<Expense> {
        return this.http.put<Expense>(`${this.apiUrl}/${tripId}/expenses/${expenseId}`, expense).pipe(
            tap(updatedExpense => {
                this.expenses.update(current => current.map(e => e.id === expenseId ? updatedExpense : e));
                this.getSummary(tripId).subscribe(); // Refresh summary
            })
        );
    }

    deleteExpense(tripId: string, expenseId: number): Observable<any> {
        return this.http.delete(`${this.apiUrl}/${tripId}/expenses/${expenseId}`).pipe(
            tap(() => {
                this.expenses.update(current => current.filter(e => e.id !== expenseId));
                this.getSummary(tripId).subscribe(); // Refresh summary
            })
        );
    }

    getSummary(tripId: string): Observable<ExpenseSummary> {
        return this.http.get<ExpenseSummary>(`${this.apiUrl}/${tripId}/expenses/summary`).pipe(
            tap(summary => this.summary.set(summary))
        );
    }
}
