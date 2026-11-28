import { Injectable } from '@angular/core';
import { DatabaseService } from './database.service';
import { Category } from '../models/category.model';
import { Task } from '../models/task.model';
import { StudySession } from '../models/session.model';

interface StudyLogBackup {
  app: 'StudyLog';
  version: 1;
  exportedAt: string;
  categories: Category[];
  tasks: Task[];
  sessions: StudySession[];
}

@Injectable({ providedIn: 'root' })
export class BackupService {
  constructor(private database: DatabaseService) {}

  async exportBackup(): Promise<string> {
    const categories = await this.database.categories.toArray();
    const tasks = await this.database.tasks.toArray();
    const sessions = await this.database.sessions.toArray();

    const backup: StudyLogBackup = {
      app: 'StudyLog',
      version: 1,
      exportedAt: new Date().toISOString(),
      categories,
      tasks,
      sessions,
    };

    return JSON.stringify(backup, null, 2);
  }

  async restoreBackup(json: string): Promise<void> {
    const backup = this.parseBackup(json);

    await this.database.transaction(
      'rw',
      this.database.categories,
      this.database.tasks,
      this.database.sessions,
      async () => {
        await this.database.categories.clear();
        await this.database.tasks.clear();
        await this.database.sessions.clear();

        await this.database.categories.bulkPut(backup.categories);
        await this.database.tasks.bulkPut(backup.tasks);
        await this.database.sessions.bulkPut(backup.sessions);
      },
    );
  }

  private parseBackup(json: string): StudyLogBackup {
    let data: any;

    try {
      data = JSON.parse(json);
    } catch {
      throw new Error('The selected file is not valid JSON.');
    }

    if (
      data?.app !== 'StudyLog' ||
      data?.version !== 1 ||
      !Array.isArray(data.categories) ||
      !Array.isArray(data.tasks) ||
      !Array.isArray(data.sessions)
    ) {
      throw new Error('This is not a valid StudyLog backup.');
    }

    // Validate category data
    for (const category of data.categories) {
      if (
        typeof category.id !== 'number' ||
        typeof category.name !== 'string' ||
        !['study', 'non-study'].includes(category.type) ||
        typeof category.archived !== 'boolean'
      ) {
        throw new Error('Invalid category data in backup.');
      }
    }

    // Validate task data
    for (const task of data.tasks) {
      if (
        typeof task.id !== 'number' ||
        typeof task.name !== 'string' ||
        typeof task.categoryId !== 'number' ||
        !['study', 'non-study'].includes(task.type) ||
        typeof task.archived !== 'boolean'
      ) {
        throw new Error('Invalid task data in backup.');
      }
    }

    // Validate sessions and convert JSON dates back to Date objects
    for (const session of data.sessions) {
      if (
        typeof session.id !== 'number' ||
        typeof session.taskId !== 'number' ||
        !session.startTime ||
        !session.dateKey
      ) {
        throw new Error('Invalid session data in backup.');
      }

      session.startTime = new Date(session.startTime);

      if (isNaN(session.startTime.getTime())) {
        throw new Error('Invalid session start time.');
      }

      if (session.endTime !== null) {
        session.endTime = new Date(session.endTime);

        if (
          isNaN(session.endTime.getTime()) ||
          session.endTime <= session.startTime
        ) {
          throw new Error('Invalid session end time.');
        }
      }
    }

    // Additional consistency checks
    const categoryIds = new Set(data.categories.map((c: Category) => c.id));
    const taskIds = new Set(data.tasks.map((t: Task) => t.id));

    for (const task of data.tasks) {
      if (!categoryIds.has(task.categoryId)) {
        throw new Error('A task references a missing category.');
      }
    }

    for (const session of data.sessions) {
      if (!taskIds.has(session.taskId)) {
        throw new Error('A session references a missing task.');
      }
    }

    const activeSessions = data.sessions.filter(
      (session: StudySession) => session.endTime === null,
    );

    if (activeSessions.length > 1) {
      throw new Error('Backup contains multiple active sessions.');
    }

    return data as StudyLogBackup;
  }
}
