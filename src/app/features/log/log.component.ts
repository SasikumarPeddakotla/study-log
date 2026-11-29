import { Component, OnInit } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { Task } from '../../core/models/task.model';
import { StudySession } from '../../core/models/session.model';
import { Category } from '../../core/models/category.model';

import { DatabaseService } from '../../core/services/database.service';
import { SessionService } from '../../core/services/session.service';
import { TaskService } from '../../core/services/task.service';

import { NotificationService } from '../../services/notification.service';

@Component({
  selector: 'app-log',
  standalone: true,
  imports: [FormsModule, DatePipe],
  templateUrl: './log.component.html',
  styleUrl: './log.component.css',
})
export class LogComponent implements OnInit {
  tasks: Task[] = [];
  categories: Category[] = [];

  selectedTaskId: number | null = null;
  activeSession: StudySession | undefined;
  activeTask: Task | undefined;

  newTaskName = '';
  newTaskCategoryId: number | null = null;

  showCreateTask = false;
  loading = true;
  saving = false;

  message = '';
  error = '';

  constructor(
    private taskService: TaskService,
    private sessionService: SessionService,
    private database: DatabaseService,
    private notificationService: NotificationService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    try {
      this.loading = true;

      this.tasks = await this.taskService.getActiveTasks();

      this.categories = await this.database.categories
        .filter((category) => !category.archived)
        .toArray();

      this.activeSession = await this.sessionService.getActiveSession();

      if (this.activeSession) {
        this.activeTask = await this.taskService.getTaskById(
          this.activeSession.taskId,
        );

        // Restore the notification if permission is already granted.
        if (this.activeTask && Notification.permission === 'granted') {
          await this.notificationService.showActiveSession(
            this.activeTask.name,
            this.activeSession.startTime,
          );
        }
      } else {
        this.activeTask = undefined;

        // Remove any stale active-session notification.
        await this.notificationService.dismissActiveSession();
      }
    } catch (error) {
      this.error = 'Unable to load your data.';
      console.error(error);
    } finally {
      this.loading = false;
    }
  }

  async startSession(): Promise<void> {
    if (this.selectedTaskId === null) {
      this.error = 'Please select a task.';
      return;
    }

    try {
      this.saving = true;
      this.error = '';

      // Request notification permission while the user is starting a session.
      await this.notificationService.requestPermission();

      // Start the session normally.
      await this.sessionService.startSession(this.selectedTaskId);

      this.selectedTaskId = null;
      await this.loadData();
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Unable to start the session.';
    } finally {
      this.saving = false;
    }
  }

  async endSession(): Promise<void> {
    try {
      this.saving = true;
      this.error = '';

      await this.sessionService.endSession();

      // Dismiss the active-session notification.
      try {
        await this.notificationService.dismissActiveSession();
      } catch (notificationError) {
        console.error('Unable to dismiss notification:', notificationError);
      }

      this.activeSession = undefined;
      this.activeTask = undefined;

      await this.loadData();
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Unable to end the session.';
    } finally {
      this.saving = false;
    }
  }

  async createTask(): Promise<void> {
    if (!this.newTaskName.trim() || this.newTaskCategoryId === null) {
      this.error = 'Enter a task name and select a category.';
      return;
    }

    try {
      this.saving = true;
      this.error = '';

      const category = await this.database.categories.get(
        this.newTaskCategoryId,
      );

      if (!category) {
        throw new Error('Selected category was not found.');
      }

      const taskId = await this.taskService.createTask(
        this.newTaskName,
        this.newTaskCategoryId,
        category.type,
      );

      this.newTaskName = '';
      this.newTaskCategoryId = null;
      this.showCreateTask = false;

      await this.loadData();

      this.selectedTaskId = taskId;
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Unable to create the task.';
    } finally {
      this.saving = false;
    }
  }

  cancelCreateTask(): void {
    this.showCreateTask = false;
    this.newTaskName = '';
    this.newTaskCategoryId = null;
    this.error = '';
  }
}
