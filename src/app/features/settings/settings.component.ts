import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { CategoryService } from '../../core/services/category.service';
import { TaskService } from '../../core/services/task.service';
import { Category } from '../../core/models/category.model';
import { Task } from '../../core/models/task.model';

import { BackupService } from '../../core/services/backup.service';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './settings.component.html',
  styleUrl: './settings.component.css',
})
export class SettingsComponent implements OnInit {
  categories: Category[] = [];
  tasks: Task[] = [];

  loading = true;
  saving = false;
  error = '';
  success = '';

  // Category form
  categoryName = '';
  categoryType: 'study' | 'non-study' = 'study';
  editingCategoryId: number | null = null;

  // Task form
  taskName = '';
  taskCategoryId: number | null = null;
  taskType: 'study' | 'non-study' = 'study';
  editingTaskId: number | null = null;

  backupLoading = false;
  backupMessage = '';
  backupError = '';

  constructor(
    private categoryService: CategoryService,
    private taskService: TaskService,
    private backupService: BackupService,
  ) {}

  async ngOnInit(): Promise<void> {
    await this.loadData();
  }

  async loadData(): Promise<void> {
    try {
      this.loading = true;
      this.error = '';

      this.categories = await this.categoryService.getAllCategories();
      this.tasks = await this.taskService.getAllTasks();
    } catch (error) {
      console.error(error);
      this.error = 'Unable to load settings.';
    } finally {
      this.loading = false;
    }
  }

  // ---------------- Categories ----------------

  resetCategoryForm(): void {
    this.categoryName = '';
    this.categoryType = 'study';
    this.editingCategoryId = null;
  }

  editCategory(category: Category): void {
    if (category.id === undefined) return;

    this.categoryName = category.name;
    this.categoryType = category.type;
    this.editingCategoryId = category.id;
    this.error = '';
    this.success = '';
  }

  async saveCategory(): Promise<void> {
    try {
      this.saving = true;
      this.error = '';
      this.success = '';

      if (this.editingCategoryId !== null) {
        await this.categoryService.updateCategory(
          this.editingCategoryId,
          this.categoryName,
          this.categoryType,
        );
        this.success = 'Category updated.';
      } else {
        await this.categoryService.createCategory(
          this.categoryName,
          this.categoryType,
        );
        this.success = 'Category created.';
      }

      this.resetCategoryForm();
      await this.loadData();
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Unable to save category.';
    } finally {
      this.saving = false;
    }
  }

  async toggleCategoryArchive(category: Category): Promise<void> {
    if (category.id === undefined) return;

    try {
      this.error = '';
      this.success = '';

      if (category.archived) {
        await this.categoryService.restoreCategory(category.id);
        this.success = 'Category restored.';
      } else {
        await this.categoryService.archiveCategory(category.id);
        this.success = 'Category archived.';
      }

      if (this.editingCategoryId === category.id) {
        this.resetCategoryForm();
      }

      await this.loadData();
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Unable to update category.';
    }
  }

  // ---------------- Tasks ----------------

  resetTaskForm(): void {
    this.taskName = '';
    this.taskCategoryId = null;
    this.taskType = 'study';
    this.editingTaskId = null;
  }

  editTask(task: Task): void {
    if (task.id === undefined) return;

    this.taskName = task.name;
    this.taskCategoryId = task.categoryId;
    this.taskType = task.type;
    this.editingTaskId = task.id;
    this.error = '';
    this.success = '';
  }

  async saveTask(): Promise<void> {
    if (this.taskCategoryId === null) {
      this.error = 'Please select a category.';
      return;
    }

    try {
      this.saving = true;
      this.error = '';
      this.success = '';

      if (this.editingTaskId !== null) {
        await this.taskService.updateTask(
          this.editingTaskId,
          this.taskName,
          this.taskCategoryId,
          this.taskType,
        );
        this.success = 'Task updated.';
      } else {
        await this.taskService.createTask(
          this.taskName,
          this.taskCategoryId,
          this.taskType,
        );
        this.success = 'Task created.';
      }

      this.resetTaskForm();
      await this.loadData();
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Unable to save task.';
    } finally {
      this.saving = false;
    }
  }

  async toggleTaskArchive(task: Task): Promise<void> {
    if (task.id === undefined) return;

    try {
      this.error = '';
      this.success = '';

      if (task.archived) {
        await this.taskService.restoreTask(task.id);
        this.success = 'Task restored.';
      } else {
        await this.taskService.archiveTask(task.id);
        this.success = 'Task archived.';
      }

      if (this.editingTaskId === task.id) {
        this.resetTaskForm();
      }

      await this.loadData();
    } catch (error) {
      this.error =
        error instanceof Error ? error.message : 'Unable to update task.';
    }
  }

  getCategoryName(categoryId: number): string {
    return (
      this.categories.find((category) => category.id === categoryId)?.name ??
      'Unknown category'
    );
  }

  getActiveCategories(): Category[] {
    return this.categories.filter((category) => !category.archived);
  }

  getActiveTasks(): Task[] {
    return this.tasks.filter((task) => !task.archived);
  }

  async exportBackup(): Promise<void> {
    try {
      this.backupLoading = true;
      this.backupError = '';
      this.backupMessage = '';

      const json = await this.backupService.exportBackup();

      const blob = new Blob([json], {
        type: 'application/json',
      });

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      const date = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `studylog-backup-${date}.json`;

      document.body.appendChild(link);
      link.click();
      link.remove();

      URL.revokeObjectURL(url);

      this.backupMessage = 'Backup downloaded successfully.';
    } catch (error) {
      console.error(error);
      this.backupError = 'Unable to export backup.';
    } finally {
      this.backupLoading = false;
    }
  }

  async importBackup(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    try {
      this.backupLoading = true;
      this.backupError = '';
      this.backupMessage = '';

      const json = await file.text();

      const confirmed = window.confirm(
        'Restoring this backup will replace all existing StudyLog categories, tasks and sessions. This cannot be undone unless you have another backup. Continue?',
      );

      if (!confirmed) return;

      await this.backupService.restoreBackup(json);

      this.backupMessage = 'Backup restored successfully.';

      await this.loadData();
    } catch (error) {
      console.error(error);
      this.backupError =
        error instanceof Error ? error.message : 'Unable to restore backup.';
    } finally {
      this.backupLoading = false;
      input.value = '';
    }
  }
}
