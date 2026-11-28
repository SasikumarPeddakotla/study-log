import { Injectable } from '@angular/core';
import { Category } from '../models/category.model';
import { DatabaseService } from './database.service';

@Injectable({ providedIn: 'root' })
export class CategoryService {
  constructor(private database: DatabaseService) {}

  async getAllCategories(): Promise<Category[]> {
    return this.database.categories.orderBy('sortOrder').toArray();
  }

  async getActiveCategories(): Promise<Category[]> {
    return this.database.categories
      .filter((category) => !category.archived)
      .sortBy('sortOrder');
  }

  async createCategory(
    name: string,
    type: 'study' | 'non-study',
  ): Promise<number> {
    const trimmedName = name.trim();

    if (!trimmedName) {
      throw new Error('Category name is required.');
    }

    const existing = await this.database.categories
      .filter(
        (category) => category.name.toLowerCase() === trimmedName.toLowerCase(),
      )
      .first();

    if (existing) {
      throw new Error('A category with this name already exists.');
    }

    const categories = await this.getAllCategories();

    return this.database.categories.add({
      name: trimmedName,
      type,
      sortOrder: categories.length + 1,
      archived: false,
    });
  }

  async updateCategory(
    categoryId: number,
    name: string,
    type: 'study' | 'non-study',
  ): Promise<void> {
    const trimmedName = name.trim();

    if (!trimmedName) {
      throw new Error('Category name is required.');
    }

    const existing = await this.database.categories
      .filter(
        (category) =>
          category.id !== categoryId &&
          category.name.toLowerCase() === trimmedName.toLowerCase(),
      )
      .first();

    if (existing) {
      throw new Error('A category with this name already exists.');
    }

    await this.database.categories.update(categoryId, {
      name: trimmedName,
      type,
    });
  }

  async archiveCategory(categoryId: number): Promise<void> {
    await this.database.categories.update(categoryId, {
      archived: true,
    });
  }

  async restoreCategory(categoryId: number): Promise<void> {
    await this.database.categories.update(categoryId, {
      archived: false,
    });
  }
}
