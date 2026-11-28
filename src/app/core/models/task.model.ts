export interface Task {
  id?: number;
  name: string;
  categoryId: number;
  type: 'study' | 'non-study';
  archived: boolean;
  createdAt: Date;
}
