import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DecimalPipe } from '@angular/common';

import { DatabaseService } from '../../core/services/database.service';
import { TaskService } from '../../core/services/task.service';

import { Task } from '../../core/models/task.model';
import { Category } from '../../core/models/category.model';
import { StudySession } from '../../core/models/session.model';

interface DailySummary {
  date: string;
  duration: number;
}

interface BreakdownItem {
  name: string;
  duration: number;
  percentage: number;
}

@Component({
  selector: 'app-analysis',
  standalone: true,
  imports: [FormsModule, DecimalPipe],
  templateUrl: './analysis.component.html',
  styleUrl: './analysis.component.css',
})
export class AnalysisComponent implements OnInit {
  rangeType: 'daily' | 'weekly' | 'monthly' | 'custom' = 'daily';

  selectedDate = this.getLocalDateKey(new Date());
  customStartDate = this.getLocalDateKey(new Date());
  customEndDate = this.getLocalDateKey(new Date());

  sessions: StudySession[] = [];
  tasks: Task[] = [];
  categories: Category[] = [];

  loading = true;
  error = '';

  totalDuration = 0;
  studyDuration = 0;
  nonStudyDuration = 0;

  categoryBreakdown: BreakdownItem[] = [];
  taskBreakdown: BreakdownItem[] = [];
  dailyTrend: DailySummary[] = [];

  constructor(
    private database: DatabaseService,
    private taskService: TaskService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';

      this.sessions = await this.database.sessions.toArray();
      this.tasks = await this.taskService.getAllTasks();
      this.categories = await this.database.categories.toArray();

      this.calculateAnalysis();
    } catch (error) {
      console.error(error);
      this.error = 'Unable to load analysis.';
    } finally {
      this.loading = false;
    }
  }

  async changeRangeType(
    type: 'daily' | 'weekly' | 'monthly' | 'custom',
  ): Promise<void> {
    this.rangeType = type;
    this.calculateAnalysis();
  }

  async changeSelectedDate(date: string): Promise<void> {
    if (!date) return;

    this.selectedDate = date;
    this.calculateAnalysis();
  }

  async changeCustomRange(): Promise<void> {
    if (!this.customStartDate || !this.customEndDate) {
      return;
    }

    if (this.customStartDate > this.customEndDate) {
      this.error = 'Start date must not be after end date.';
      return;
    }

    this.error = '';
    this.calculateAnalysis();
  }

  private getRange(): { start: Date; end: Date } {
    const date = new Date(`${this.selectedDate}T12:00:00`);

    if (this.rangeType === 'daily') {
      return {
        start: this.startOfDay(date),
        end: this.endOfDay(date),
      };
    }

    if (this.rangeType === 'weekly') {
      const day = date.getDay();
      const daysFromMonday = (day + 6) % 7;

      const monday = new Date(date);
      monday.setDate(date.getDate() - daysFromMonday);

      const start = this.startOfDay(monday);
      const end = new Date(start);

      end.setDate(end.getDate() + 7);

      return { start, end };
    }

    if (this.rangeType === 'monthly') {
      const start = new Date(date.getFullYear(), date.getMonth(), 1);

      const end = new Date(date.getFullYear(), date.getMonth() + 1, 1);

      return { start, end };
    }

    const start = this.startOfDay(new Date(`${this.customStartDate}T12:00:00`));

    const endDate = new Date(`${this.customEndDate}T12:00:00`);
    const end = this.startOfDay(endDate);

    end.setDate(end.getDate() + 1);

    return { start, end };
  }

  private calculateAnalysis(): void {
    const range = this.getRange();

    const completedSessions = this.sessions.filter(
      (session) => session.endTime !== null,
    );

    const categoryTotals = new Map<string, number>();
    const taskTotals = new Map<string, number>();
    const dailyTotals = new Map<string, number>();

    let studyTotal = 0;
    let nonStudyTotal = 0;
    let total = 0;

    for (const session of completedSessions) {
      const startTime = session.startTime;
      const endTime = session.endTime!;

      // Ignore sessions completely outside the selected range
      if (endTime <= range.start || startTime >= range.end) {
        continue;
      }

      // Clip session to the selected analysis range
      const clippedStart = new Date(
        Math.max(startTime.getTime(), range.start.getTime()),
      );

      const clippedEnd = new Date(
        Math.min(endTime.getTime(), range.end.getTime()),
      );

      if (clippedEnd <= clippedStart) {
        continue;
      }

      const sessionDuration = clippedEnd.getTime() - clippedStart.getTime();

      total += sessionDuration;

      const task = this.tasks.find((item) => item.id === session.taskId);

      const category = this.categories.find(
        (item) => item.id === task?.categoryId,
      );

      const taskName = task?.name ?? 'Unknown task';
      const categoryName = category?.name ?? 'Uncategorized';

      taskTotals.set(
        taskName,
        (taskTotals.get(taskName) ?? 0) + sessionDuration,
      );

      categoryTotals.set(
        categoryName,
        (categoryTotals.get(categoryName) ?? 0) + sessionDuration,
      );

      if (task?.type === 'study') {
        studyTotal += sessionDuration;
      } else {
        nonStudyTotal += sessionDuration;
      }

      // Split session duration across calendar days.
      // This handles sessions crossing midnight.
      let cursor = new Date(clippedStart);

      while (cursor < clippedEnd) {
        const dayStart = this.startOfDay(cursor);
        const nextDay = new Date(dayStart);

        nextDay.setDate(nextDay.getDate() + 1);

        const segmentEnd = new Date(
          Math.min(nextDay.getTime(), clippedEnd.getTime()),
        );

        const segmentDuration = segmentEnd.getTime() - cursor.getTime();

        const dayKey = this.getLocalDateKey(cursor);

        dailyTotals.set(
          dayKey,
          (dailyTotals.get(dayKey) ?? 0) + segmentDuration,
        );

        cursor = segmentEnd;
      }
    }

    this.totalDuration = total;
    this.studyDuration = studyTotal;
    this.nonStudyDuration = nonStudyTotal;

    this.categoryBreakdown = this.createBreakdown(categoryTotals);
    this.taskBreakdown = this.createBreakdown(taskTotals);

    this.dailyTrend = Array.from(dailyTotals.entries())
      .map(([date, duration]) => ({ date, duration }))
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  private createBreakdown(totals: Map<string, number>): BreakdownItem[] {
    const total = Array.from(totals.values()).reduce(
      (sum, value) => sum + value,
      0,
    );

    return Array.from(totals.entries())
      .map(([name, duration]) => ({
        name,
        duration,
        percentage: total > 0 ? (duration / total) * 100 : 0,
      }))
      .sort((a, b) => b.duration - a.duration);
  }

  formatDuration(milliseconds: number): string {
    const totalMinutes = Math.floor(milliseconds / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours === 0) {
      return `${minutes} min`;
    }

    if (minutes === 0) {
      return `${hours} hr`;
    }

    return `${hours} hr ${minutes} min`;
  }

  getLocalDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private startOfDay(date: Date): Date {
    const result = new Date(date);
    result.setHours(0, 0, 0, 0);
    return result;
  }

  private endOfDay(date: Date): Date {
    const result = this.startOfDay(date);
    result.setDate(result.getDate() + 1);
    return result;
  }

  getRangeLabel(): string {
    const range = this.getRange();

    const endLabel = new Date(range.end);
    endLabel.setDate(endLabel.getDate() - 1);

    const format = (date: Date) =>
      date.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });

    if (this.rangeType === 'daily') {
      return format(range.start);
    }

    return `${format(range.start)} – ${format(endLabel)}`;
  }

  getMaxDailyDuration(): number {
    return Math.max(1, ...this.dailyTrend.map((item) => item.duration));
  }
}
