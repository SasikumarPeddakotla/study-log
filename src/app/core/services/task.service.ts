import { Injectable } from '@angular/core';
import { Task } from '../models/task.model';
import { DatabaseService } from './database.service';

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  constructor(private database: DatabaseService) {}

  async getActiveTasks(): Promise<Task[]> {
    return this.database.tasks.filter((task) => !task.archived).toArray();
  }

  async createTask(
    name: string,
    categoryId: number,
    type: 'study' | 'non-study',
  ): Promise<number> {
    const trimmedName = name.trim();

    if (!trimmedName) {
      throw new Error('Task name is required.');
    }

    const task: Task = {
      name: trimmedName,
      categoryId,
      type,
      archived: false,
      createdAt: new Date(),
    };

    return this.database.tasks.add(task);
  }

  async getTaskById(taskId: number): Promise<Task | undefined> {
    return this.database.tasks.get(taskId);
  }

  async getAllTasks(): Promise<Task[]> {
    return this.database.tasks.toArray();
  }

  async archiveTask(taskId: number): Promise<void> {
    await this.database.tasks.update(taskId, {
      archived: true,
    });
  }

  async updateTask(
    taskId: number,
    name: string,
    categoryId: number,
    type: 'study' | 'non-study',
  ): Promise<void> {
    const trimmedName = name.trim();

    if (!trimmedName) {
      throw new Error('Task name is required.');
    }

    await this.database.tasks.update(taskId, {
      name: trimmedName,
      categoryId,
      type,
    });
  }

  async restoreTask(taskId: number): Promise<void> {
    await this.database.tasks.update(taskId, {
      archived: false,
    });
  }
}
