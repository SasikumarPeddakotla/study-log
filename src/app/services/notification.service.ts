import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly notificationTag = 'studylog-active-session';

  async showActiveSession(taskName: string, startTime: Date): Promise<void> {
    if (!('Notification' in window)) {
      return;
    }

    if (Notification.permission !== 'granted') {
      return;
    }

    const registration = await navigator.serviceWorker.ready;

    const existingNotifications = await registration.getNotifications({
      tag: this.notificationTag,
    });

    existingNotifications.forEach((notification) => notification.close());

    await registration.showNotification('Session in progress', {
      body: `${taskName}\nStarted at ${this.formatTime(startTime)}`,
      icon: 'icons/icon-192x192.png',
      badge: 'icons/icon-72x72.png',
      tag: this.notificationTag,
      silent: true,
      requireInteraction: true,
      data: {
        onActionClick: {
          default: {
            operation: 'navigateLastFocusedOrOpen',
            url: '/log',
          },
        },
      },
    });
  }

  async dismissActiveSession(): Promise<void> {
    if (!('serviceWorker' in navigator)) {
      return;
    }

    const registration = await navigator.serviceWorker.ready;

    const notifications = await registration.getNotifications({
      tag: this.notificationTag,
    });

    notifications.forEach((notification) => notification.close());
  }

  async requestPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      return false;
    }

    const permission = await Notification.requestPermission();

    return permission === 'granted';
  }

  private formatTime(date: Date): string {
    return date.toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
