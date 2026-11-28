import { Injectable } from '@angular/core';
import { StudySession } from '../models/session.model';
import { DatabaseService } from './database.service';

@Injectable({
  providedIn: 'root',
})
export class SessionService {
  constructor(private database: DatabaseService) {}

  // Returns the current active session, if one exists
  async getActiveSession(): Promise<StudySession | undefined> {
    return this.database.sessions
      .filter((session) => session.endTime === null)
      .first();
  }

  // Start a new session
  async startSession(taskId: number): Promise<number> {
    const activeSession = await this.getActiveSession();

    if (activeSession) {
      throw new Error('An active session already exists.');
    }

    const startTime = new Date();

    await this.validateNoOverlap(startTime, new Date(startTime.getTime() + 1));

    const session: StudySession = {
      taskId,
      startTime,
      endTime: null,
      dateKey: this.getLocalDateKey(startTime),
    };

    return this.database.sessions.add(session);
  }

  // End the currently active session
  async endSession(): Promise<void> {
    const activeSession = await this.getActiveSession();

    if (!activeSession || activeSession.id === undefined) {
      throw new Error('No active session found.');
    }

    const endTime = new Date();

    await this.database.sessions.update(activeSession.id, {
      endTime,
    });
  }

  // Manually add a completed session
  async addManualSession(
    taskId: number,
    startTime: Date,
    endTime: Date,
  ): Promise<number> {
    this.validateTimeRange(startTime, endTime);

    await this.validateNoOverlap(startTime, endTime);

    const session: StudySession = {
      taskId,
      startTime,
      endTime,
      dateKey: this.getLocalDateKey(startTime),
    };

    return this.database.sessions.add(session);
  }

  // Edit an existing completed session
  async editSession(
    sessionId: number,
    taskId: number,
    startTime: Date,
    endTime: Date,
  ): Promise<void> {
    this.validateTimeRange(startTime, endTime);

    await this.validateNoOverlap(startTime, endTime, sessionId);

    await this.database.sessions.update(sessionId, {
      taskId,
      startTime,
      endTime,
      dateKey: this.getLocalDateKey(startTime),
    });
  }

  // Delete a session
  async deleteSession(sessionId: number): Promise<void> {
    await this.database.sessions.delete(sessionId);
  }

  // Return all sessions
  async getAllSessions(): Promise<StudySession[]> {
    return this.database.sessions.orderBy('startTime').reverse().toArray();
  }

  // Validate start and end timestamps
  private validateTimeRange(startTime: Date, endTime: Date): void {
    if (
      !(startTime instanceof Date) ||
      !(endTime instanceof Date) ||
      isNaN(startTime.getTime()) ||
      isNaN(endTime.getTime())
    ) {
      throw new Error('Invalid date or time.');
    }

    if (endTime <= startTime) {
      throw new Error('End time must be after start time.');
    }
  }

  // Prevent overlapping sessions
  private async validateNoOverlap(
    startTime: Date,
    endTime: Date,
    excludeSessionId?: number,
  ): Promise<void> {
    const sessions = await this.database.sessions.toArray();

    const now = new Date();

    for (const session of sessions) {
      if (session.id === excludeSessionId) {
        continue;
      }

      // Ignore invalid or empty records defensively
      if (session.startTime >= endTime) {
        continue;
      }

      const existingEnd = session.endTime ?? now;

      if (startTime < existingEnd && endTime > session.startTime) {
        throw new Error('This session overlaps with an existing session.');
      }
    }
  }

  // Generate a local date key: YYYY-MM-DD
  private getLocalDateKey(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
