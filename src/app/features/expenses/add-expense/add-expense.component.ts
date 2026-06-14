import { Component, EventEmitter, Input, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ExpenseService } from '../../../core/services/expense.service';
import { TripMemberService, TripMember } from '../../../core/services/trip-member.service';

@Component({
  selector: 'app-add-expense',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-expense.component.html',
  styleUrls: ['./add-expense.component.css']
})
export class AddExpenseComponent implements OnInit {
  @Input() tripId!: string;
  @Input() expenseToEdit: any | null = null;
  @Output() close = new EventEmitter<void>();

  description = '';
  amount: number | null = null;
  date = new Date().toISOString().split('T')[0];
  paidByAmounts: { [userId: number]: number } = {};
  splitWithUserIds: number[] = [];
  splitType: 'EQUAL' | 'PERCENTAGE' | 'SHARES' | 'EXACT' = 'EQUAL';
  splitData: { [userId: number]: number } = {};

  isSubmitting = signal(false);
  members = this.tripMemberService.members;
  Object = Object;
  Math = Math;

  constructor(
    private expenseService: ExpenseService,
    private tripMemberService: TripMemberService
  ) { }

  ngOnInit() {
    if (this.tripId && this.members().length === 0) {
      this.tripMemberService.getMembers(this.tripId).subscribe(members => {
        this.initializeForm(members);
      });
    } else if (this.members().length > 0) {
      this.initializeForm(this.members());
    }
  }

  initializeForm(members: any[]) {
    if (this.expenseToEdit) {
      this.description = this.expenseToEdit.description;
      this.amount = this.expenseToEdit.amount;
      this.date = this.expenseToEdit.date;

      // Load payers - check if payerDetails array exists (new format) or use single paidBy (old format)
      if (this.expenseToEdit.payerDetails && this.expenseToEdit.payerDetails.length > 0) {
        this.paidByAmounts = {};
        this.expenseToEdit.payerDetails.forEach((payer: any) => {
          this.paidByAmounts[payer.userId] = payer.amountPaid;
        });
      } else {
        // Fallback or empty
        this.paidByAmounts = {};
      }

      this.splitWithUserIds = this.expenseToEdit.splits.map((s: any) => s.user?.id || s.userId);

      // Load split type and data
      if (this.expenseToEdit.splits && this.expenseToEdit.splits.length > 0) {
        const firstSplit = this.expenseToEdit.splits[0];
        this.splitType = firstSplit.splitType || 'EQUAL';

        if (this.splitType !== 'EQUAL') {
          this.splitData = {};
          this.expenseToEdit.splits.forEach((s: any) => {
            const userId = s.user?.id || s.userId;
            if (this.splitType === 'PERCENTAGE') this.splitData[userId] = s.percentage;
            else if (this.splitType === 'SHARES') this.splitData[userId] = s.shares;
            else if (this.splitType === 'EXACT') this.splitData[userId] = s.amount;
          });
        }
      }
    } else {
      this.splitWithUserIds = members.map(m => m.userId);
      if (members.length > 0 && this.amount) {
        this.paidByAmounts = { [members[0].userId]: this.amount };
      }
    }
  }

  togglePayer(userId: number) {
    if (this.paidByAmounts[userId] !== undefined) {
      delete this.paidByAmounts[userId];
    } else {
      const totalPaid = this.getTotalPaid();
      const remaining = (this.amount || 0) - totalPaid;
      this.paidByAmounts[userId] = remaining > 0 ? remaining : 0;
    }
  }

  selectAllPayers() {
    if (Object.keys(this.paidByAmounts).length === this.members().length) {
      this.paidByAmounts = {};
    } else {
      const perPerson = (this.amount || 0) / this.members().length;
      this.paidByAmounts = {};
      this.members().forEach(m => {
        if (m.userId) this.paidByAmounts[m.userId] = perPerson;
      });
    }
  }

  getTotalPaid(): number {
    return Object.values(this.paidByAmounts).reduce((sum, amt) => sum + (amt || 0), 0);
  }

  toggleSplitUser(userId: number) {
    if (this.splitWithUserIds.includes(userId)) {
      this.splitWithUserIds = this.splitWithUserIds.filter(id => id !== userId);
    } else {
      this.splitWithUserIds.push(userId);
    }
  }

  selectAll() {
    if (this.splitWithUserIds.length === this.members().length) {
      this.splitWithUserIds = [];
    } else {
      this.splitWithUserIds = this.members().map(m => m.userId).filter((id): id is number => !!id);
    }
    // Reset split data when selection changes
    if (this.splitType !== 'EQUAL') {
      this.initializeSplitData();
    }
  }

  setSplitType(type: 'EQUAL' | 'PERCENTAGE' | 'SHARES' | 'EXACT') {
    this.splitType = type;
    this.initializeSplitData();
  }

  initializeSplitData() {
    this.splitData = {};
    if (this.splitType === 'PERCENTAGE') {
      const perPerson = 100 / this.splitWithUserIds.length;
      this.splitWithUserIds.forEach(id => this.splitData[id] = perPerson);
    } else if (this.splitType === 'SHARES') {
      this.splitWithUserIds.forEach(id => this.splitData[id] = 1);
    } else if (this.splitType === 'EXACT') {
      const perPerson = (this.amount || 0) / this.splitWithUserIds.length;
      this.splitWithUserIds.forEach(id => this.splitData[id] = perPerson);
    }
  }

  getSplitTotal(): number {
    if (this.splitType === 'EQUAL') return 0;
    return Object.values(this.splitData).reduce((sum, val) => sum + (val || 0), 0);
  }

  isValid() {
    const basicValid = this.description && this.amount && this.date &&
      Object.keys(this.paidByAmounts).length > 0 &&
      this.splitWithUserIds.length > 0 &&
      Math.abs(this.getTotalPaid() - (this.amount || 0)) < 0.01;

    if (!basicValid) return false;

    if (this.splitType === 'PERCENTAGE') {
      return Math.abs(this.getSplitTotal() - 100) < 0.1;
    } else if (this.splitType === 'SHARES') {
      return this.getSplitTotal() > 0;
    } else if (this.splitType === 'EXACT') {
      return Math.abs(this.getSplitTotal() - (this.amount || 0)) < 0.01;
    }

    return true;
  }

  onSubmit() {
    if (!this.isValid()) return;

    this.isSubmitting.set(true);

    // Get all payers
    const payers = Object.entries(this.paidByAmounts);

    // Create expense payload with payers map
    const expense: any = {
      description: this.description,
      amount: this.amount,
      date: this.date,
      splitWithUserIds: this.splitWithUserIds,
      splitType: this.splitType,
      splitData: this.splitType !== 'EQUAL' ? this.splitData : null
    };

    // Add payers as a map
    if (payers.length > 0) {
      expense.payers = {};
      payers.forEach(([userId, amount]) => {
        expense.payers[userId] = amount;
      });
    }

    if (this.expenseToEdit) {
      // For editing, also include paidByUserId for backward compatibility
      expense.paidByUserId = Number(payers[0][0]);

      this.expenseService.updateExpense(this.tripId, this.expenseToEdit.id, expense).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.close.emit();
        },
        error: () => {
          alert('Failed to update expense');
          this.isSubmitting.set(false);
        }
      });
    } else {
      this.expenseService.addExpense(this.tripId, expense).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.close.emit();
        },
        error: () => {
          alert('Failed to add expense');
          this.isSubmitting.set(false);
        }
      });
    }
  }

}

