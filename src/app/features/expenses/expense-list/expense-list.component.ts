import { Component, Input, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExpenseService } from '../../../core/services/expense.service';
import { AddExpenseComponent } from '../add-expense/add-expense.component';

@Component({
  selector: 'app-expense-list',
  standalone: true,
  imports: [CommonModule, AddExpenseComponent],
  templateUrl: './expense-list.component.html',
  styleUrls: ['./expense-list.component.css']
})
export class ExpenseListComponent implements OnInit {
  @Input() tripId!: string;

  showAddExpense = false;
  selectedExpense: any | null = null;
  expenses = this.expenseService.expenses;
  summary = this.expenseService.summary;
  Math = Math;

  constructor(private expenseService: ExpenseService) { }

  ngOnInit() {
    if (this.tripId) {
      this.expenseService.getExpenses(this.tripId).subscribe();
      this.expenseService.getSummary(this.tripId).subscribe();
    }
  }

  getBalances() {
    const s = this.summary();
    if (!s) return [];
    return Object.entries(s.netBalances).map(([name, amount]) => ({ name, amount }));
  }

  editExpense(expense: any) {
    this.selectedExpense = expense;
    this.showAddExpense = true;
  }

  closeModal() {
    this.showAddExpense = false;
    this.selectedExpense = null;
  }

  deleteExpense(id: number) {
    if (confirm('Are you sure you want to delete this expense?')) {
      this.expenseService.deleteExpense(this.tripId, id).subscribe();
    }
  }
}
