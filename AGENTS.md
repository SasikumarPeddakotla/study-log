# StudyLog — Project Instructions

## 1. Project Purpose

StudyLog is a personal, distraction-free time diary built primarily to track study time for competitive exam preparation.

The application allows the user to manually record when they begin and finish a task. It calculates durations in the background and provides historical records and analysis.

StudyLog is a personal productivity tool, not a gamified productivity application.

## 2. Core Philosophy

The most important design principle is to record time without influencing the user's study behaviour.

When the user starts a session, they should be able to record the start and close the application immediately.

The logging experience must not encourage the user to stop studying based on a timer, progress target, streak or reward.

### Strictly excluded features

Do NOT introduce these unless the user explicitly changes the product requirements:

- Live countdowns or elapsed-time timers.
- Pomodoro timers.
- Daily study goals.
- Streaks.
- Gamification, badges or rewards.
- Motivational messages that depend on study duration.
- Notifications.
- Social features.
- AI features.
- Cloud accounts or authentication.
- Backend services.
- Unnecessary dependencies or libraries.

The user intentionally wants a simple manual time diary.

## 3. Core Features

StudyLog Version 1 includes:

### Log

- Select an existing task or create a task.
- Record session start.
- Record session end.
- Persist active sessions if the application is closed.
- Prevent overlapping sessions.
- Do not display elapsed time or study totals on the logging screen.

### History

- View recorded sessions by date.
- Navigate between dates.
- View session duration.
- Edit sessions.
- Delete sessions.
- Add manually missed sessions.
- View daily totals.
- Support sessions crossing midnight.

### Analysis

- Daily, weekly, monthly and custom date ranges.
- Study versus non-study time.
- Breakdown by category.
- Breakdown by task.
- Daily trends.
- Correctly account for sessions crossing midnight and range boundaries.

### Settings

- Manage categories.
- Manage tasks.
- Archive and restore categories and tasks.
- Export data.
- Restore data from backup.

## 4. Technology Stack

- Angular
- TypeScript
- Standalone Angular components
- Angular Router
- IndexedDB
- Dexie
- HTML
- CSS
- Forms using Angular FormsModule where appropriate

The application is client-side only.

Do not introduce a backend or server architecture.

Avoid introducing additional libraries unless they solve a clearly justified problem.

## 5. Data Storage

The application uses IndexedDB through Dexie.

Database name:

StudyLogDatabase

Tables:

- categories
- tasks
- sessions

### Category

Fields include:

- id
- name
- type: study | non-study
- sortOrder
- archived

### Task

Fields include:

- id
- name
- categoryId
- type: study | non-study
- archived
- createdAt

### Session

Fields include:

- id
- taskId
- startTime
- endTime
- dateKey

Duration is derived from startTime and endTime. Do not introduce a stored duration unless there is a compelling reason and the existing data architecture is appropriately migrated.

Historical records must be preserved.

Archiving is preferred over deleting categories or tasks.

## 6. Existing Architecture

The project currently follows a feature-based structure similar to:

src/app/

- core/
  - models/
  - services/
  - utils/
- features/
  - log/
  - history/
  - analysis/
  - settings/
- shared/
  - components/
  - pipes/

Core services include:

- DatabaseService
- SessionService
- TaskService
- CategoryService
- BackupService

Existing Angular generated filenames and class names may vary.

Always inspect the actual project before assuming filenames, selectors, class names or implementation details.

## 7. Development Status

The following functionality has already been implemented:

- Angular project setup.
- Routing.
- Application shell.
- IndexedDB database setup.
- Default category seeding.
- Session service.
- Task service.
- Category service.
- Log screen.
- History screen.
- Session editing.
- Session deletion.
- Manual session creation.
- Analysis screen.
- Category and task management in Settings.
- Archive and restore functionality for tasks and categories.
- JSON backup and restore functionality.

The current stage is UI/UX refinement before PWA implementation.

Do not rebuild existing functionality unnecessarily.

Inspect the existing code and modify it incrementally.

## 8. Current Development Phase

### Phase 1 — Core functionality

Implemented.

### Phase 2 — UI/UX refinement

Current phase.

Goals:

- Improve visual consistency.
- Establish a cohesive design system.
- Improve responsive behaviour.
- Make mobile the primary design target.
- Refine Log, History, Analysis and Settings.
- Improve accessibility.
- Improve touch interactions.
- Maintain simplicity and clarity.

### Phase 3 — PWA

Not yet implemented.

Planned:

- PWA installation.
- Offline support.
- Service worker.
- App icon.
- Mobile installation experience.

### Phase 4 — Deployment and validation

Not yet completed.

Planned:

- Static hosting.
- Deployment.
- Mobile testing.
- Offline testing.
- Backup and restore validation.
- Final release validation.

## 9. UI Design Principles

The design should be:

- Minimal.
- Calm.
- Clean.
- Practical.
- Mobile-first.
- Distraction-free.
- Consistent.
- Easy to use with one hand on mobile.

Avoid:

- Excessive animations.
- Overly decorative interfaces.
- Too many cards.
- Excessive colours.
- Unnecessary dashboards.
- Clutter.
- Large empty spaces that waste mobile screen area.
- Gamification.
- UI elements that encourage compulsive tracking.

Establish and reuse consistent design tokens for:

- Colours.
- Typography.
- Spacing.
- Borders.
- Border radii.
- Shadows.
- Buttons.
- Inputs.
- Cards.
- Navigation.
- Responsive breakpoints.

Do not redesign individual screens using inconsistent styles.

## 10. Responsive Design

Mobile is the primary target.

Validate layouts approximately at:

- 320px
- 375px
- 430px
- 768px
- 1024px and larger

Ensure:

- No horizontal overflow.
- Buttons are comfortable to tap.
- Forms work on mobile.
- Text remains readable.
- Navigation is convenient.
- Content does not become excessively wide on desktop.
- Responsive layouts are intentional.

## 11. Coding Guidelines

Before modifying files:

1. Inspect the relevant files.
2. Understand the existing implementation.
3. Identify related dependencies.
4. Avoid replacing entire files when smaller changes are sufficient.
5. Preserve working functionality.

After modifying files:

1. Explain what changed.
2. Run the appropriate build or validation command.
3. Fix errors caused by the changes.
4. Identify any remaining issues.
5. Avoid claiming that something was tested if it was not.

Use Angular patterns consistent with the existing project.

Avoid unnecessary abstractions.

Avoid unnecessary dependencies.

Avoid refactoring unrelated functionality.

## 12. Data Safety

IndexedDB contains personal records.

Never casually:

- Clear the database.
- Delete existing records.
- Change database schemas without migrations.
- Change data formats without migration plans.
- Remove archived records.
- Overwrite backups.

Before significant changes to database logic, explain the potential impact.

Prefer backward-compatible changes.

## 13. Scope Management

StudyLog is a weekend-sized personal application.

The goal is to finish a reliable, useful application rather than continually expanding it.

Do not propose additional features merely because they are technically possible.

Focus on the current milestone.

When the UI refinement phase is complete, proceed to PWA implementation and deployment.

After Version 1 is released, the intention is to use the application for a period of time before considering additional features.

## 14. Working With the User

The user is a developer and prefers step-by-step implementation.

When given a task:

- Inspect the project first.
- Make changes directly to the project files where possible.
- Explain the reasoning briefly.
- Avoid dumping unnecessary code into the conversation if you can implement it directly.
- Make changes limited to the requested scope.
- Run build checks where possible.
- Report the results clearly.

The user and ChatGPT have already established the product direction and development milestones. Treat these instructions as the project's established requirements.

If a requirement is ambiguous, preserve the existing behaviour rather than inventing a new feature.

## 15. Immediate Next Task

Begin UI refinement.

The first task is to inspect the existing Angular application shell, global styles, navigation, component structure and current styling.

Then propose and implement a cohesive global design system and responsive application shell.

Do not begin PWA implementation yet.

Do not redesign all four screens simultaneously. Work incrementally, validate each change and proceed screen by screen.
