import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { DatabaseService } from '../../core/services/database.service';
import { TaskService } from '../../core/services/task.service';
import { SessionService } from '../../core/services/session.service';

import { StudySession } from '../../core/models/session.model';
import { Task } from '../../core/models/task.model';

@Component({
  selector: 'app-history',
  standalone: true,
  imports: [DatePipe, FormsModule],
  templateUrl: './history.component.html',
  styleUrl: './history.component.css',
})
export class HistoryComponent implements OnInit {
  selectedDate = this.getLocalDateKey(new Date());

  sessions: StudySession[] = [];
  tasks: Task[] = [];

  loading = true;
  saving = false;
  error = '';

  showForm = false;
  editingSessionId: number | null = null;

  formTaskId: number | null = null;
  formStartTime = '';
  formEndTime = '';

  constructor(
    private database: DatabaseService,
    private taskService: TaskService,
    private sessionService: SessionService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';

      this.tasks = await this.taskService.getAllTasks();

      this.sessions = await this.database.sessions
        .where('dateKey')
        .equals(this.selectedDate)
        .sortBy('startTime');

      this.sessions = this.sessions.filter(
        (session) => session.endTime !== null,
      );
    } catch (error) {
      this.error = 'Unable to load history.';
      console.error(error);
    } finally {
      this.loading = false;
    }
  }

  async changeDate(date: string): Promise<void> {
    if (!date) return;

    this.closeForm();
    this.selectedDate = date;
    await this.loadData();
  }

  async previousDay(): Promise<void> {
    const date = new Date(`${this.selectedDate}T12:00:00`);
    date.setDate(date.getDate() - 1);

    this.selectedDate = this.getLocalDateKey(date);
    this.closeForm();
    await this.loadData();
  }

  async nextDay(): Promise<void> {
    const date = new Date(`${this.selectedDate}T12:00:00`);
    date.setDate(date.getDate() + 1);

    this.selectedDate = this.getLocalDateKey(date);
    this.closeForm();
    await this.loadData();
  }

  getTaskName(taskId: number): string {
    return (
      this.tasks.find((task) => task.id === taskId)?.name ?? 'Deleted task'
    );
  }

  getTotalDuration(): number {
    return this.sessions.reduce((total, session) => {
      if (!session.endTime) return total;

      return total + (session.endTime.getTime() - session.startTime.getTime());
    }, 0);
  }

  getDuration(session: StudySession): number {
    if (!session.endTime) return 0;

    return session.endTime.getTime() - session.startTime.getTime();
  }

  formatDuration(milliseconds: number): string {
    const totalMinutes = Math.floor(milliseconds / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    if (hours === 0) return `${minutes} min`;
    if (minutes === 0) return `${hours} hr`;

    return `${hours} hr ${minutes} min`;
  }

  getLocalDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  getSelectedDateLabel(): string {
    const today = this.getLocalDateKey(new Date());

    if (this.selectedDate === today) {
      return 'Today';
    }

    const date = new Date(`${this.selectedDate}T12:00:00`);

    return date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  }

  openAddForm(): void {
    this.error = '';
    this.editingSessionId = null;
    this.formTaskId = null;

    this.formStartTime = `${this.selectedDate}T09:00`;
    this.formEndTime = `${this.selectedDate}T10:00`;

    this.showForm = true;
  }

  openEditForm(session: StudySession): void {
    if (session.id === undefined || !session.endTime) return;

    this.error = '';
    this.editingSessionId = session.id;
    this.formTaskId = session.taskId;

    this.formStartTime = this.toDateTimeLocal(session.startTime);
    this.formEndTime = this.toDateTimeLocal(session.endTime);

    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingSessionId = null;
    this.formTaskId = null;
    this.formStartTime = '';
    this.formEndTime = '';
    this.error = '';
  }

  private toDateTimeLocal(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  async saveSession(): Promise<void> {
    if (this.formTaskId === null || !this.formStartTime || !this.formEndTime) {
      this.error = 'Please complete all fields.';
      return;
    }

    const startTime = new Date(this.formStartTime);
    const endTime = new Date(this.formEndTime);

    if (
      isNaN(startTime.getTime()) ||
      isNaN(endTime.getTime()) ||
      endTime <= startTime
    ) {
      this.error = 'Please enter a valid start and end time.';
      return;
    }

    try {
      this.saving = true;
      this.error = '';

      if (this.editingSessionId !== null) {
        await this.sessionService.editSession(
          this.editingSessionId,
          this.formTaskId,
          startTime,
          endTime,
        );
      } else {
        await this.sessionService.addManualSession(
          this.formTaskId,
          startTime,
          endTime,
        );
      }

      this.closeForm();

      // The session is shown on its starting date.
      this.selectedDate = this.getLocalDateKey(startTime);

      await this.loadData();
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Unable to save the session.';
    } finally {
      this.saving = false;
    }
  }

  async deleteSession(session: StudySession): Promise<void> {
    if (session.id === undefined) return;

    const confirmed = window.confirm(
      'Delete this session? This action cannot be undone.',
    );

    if (!confirmed) return;

    try {
      await this.sessionService.deleteSession(session.id);
      await this.loadData();
    } catch (error) {
      this.error = 'Unable to delete the session.';
      console.error(error);
    }
  }
}
