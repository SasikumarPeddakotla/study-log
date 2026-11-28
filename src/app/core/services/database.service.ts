import { Injectable } from '@angular/core';
import Dexie, { Table } from 'dexie';

import { Category } from '../models/category.model';
import { Task } from '../models/task.model';
import { StudySession } from '../models/session.model';

@Injectable({
  providedIn: 'root',
})
export class DatabaseService extends Dexie {
  categories!: Table<Category, number>;
  tasks!: Table<Task, number>;
  sessions!: Table<StudySession, number>;

  constructor() {
    super('StudyLogDatabase');

    this.version(1).stores({
      categories: '++id, name, type, sortOrder, archived',
      tasks: '++id, name, categoryId, type, archived, createdAt',
      sessions: '++id, taskId, startTime, endTime, dateKey, [taskId+startTime]',
    });
  }

  async initialize(): Promise<void> {
    await this.seedCategories();
  }

  private async seedCategories(): Promise<void> {
    const count = await this.categories.count();

    if (count > 0) {
      return;
    }

    const defaultCategories: Category[] = [
      { name: 'Quant', type: 'study', sortOrder: 1, archived: false },
      { name: 'Reasoning', type: 'study', sortOrder: 2, archived: false },
      { name: 'English', type: 'study', sortOrder: 3, archived: false },
      {
        name: 'General Awareness',
        type: 'study',
        sortOrder: 4,
        archived: false,
      },
      { name: 'Mock Tests', type: 'study', sortOrder: 5, archived: false },
      { name: 'Mock Analysis', type: 'study', sortOrder: 6, archived: false },

      { name: 'Exercise', type: 'non-study', sortOrder: 7, archived: false },
      { name: 'Meals', type: 'non-study', sortOrder: 8, archived: false },
      { name: 'Sleep', type: 'non-study', sortOrder: 9, archived: false },
      {
        name: 'Entertainment',
        type: 'non-study',
        sortOrder: 10,
        archived: false,
      },
      {
        name: 'Social Media',
        type: 'non-study',
        sortOrder: 11,
        archived: false,
      },
      {
        name: 'Miscellaneous',
        type: 'non-study',
        sortOrder: 12,
        archived: false,
      },
    ];

    await this.categories.bulkAdd(defaultCategories);
  }
}
