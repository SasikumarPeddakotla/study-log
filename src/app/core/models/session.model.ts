export interface StudySession {
  id?: number;
  taskId: number;
  startTime: Date;
  endTime: Date | null;
  dateKey: string;
}
