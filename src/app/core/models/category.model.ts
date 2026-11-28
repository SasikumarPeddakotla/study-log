export interface Category {
  id?: number;
  name: string;
  type: 'study' | 'non-study';
  sortOrder: number;
  archived: boolean;
}
