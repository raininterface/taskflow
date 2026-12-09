# Modèle de données

```mermaid
erDiagram
  User ||--o{ Session : has
  User ||--o{ ProjectMember : joins
  Project ||--o{ ProjectMember : has
  Project ||--o{ Task : contains
  User ||--o{ Task : "assigned (nullable)"
  User ||--o{ Task : created
  Task ||--o{ ActivityEvent : logs
  User ||--o{ ActivityEvent : acts
```

| Table | Points clés |
|---|---|
| User | `email` unique (trim + minuscules), `passwordHash` Argon2id. |
| Session | `tokenHash` unique (SHA-256), `csrfToken`, `expiresAt`, `renewedAt` ; suppression en cascade avec l'utilisateur. |
| Project | `dueDate` en `DATE`, `keyPrefix`, `taskCounter`. |
| ProjectMember | clé composite `(projectId, userId)`, rôle ADMIN/MEMBER ; index sur `userId`. |
| Task | `dueDate` `DATE` (pas de glissement de fuseau), `labels text[]`, unique `(projectId, number)`, index `(projectId,status)`, `assigneeId`, `dueDate`. |
| ActivityEvent | type CREATED / STATUS_CHANGED / PRIORITY_CHANGED / ASSIGNEE_CHANGED, `metadata` JSON, index `(taskId, createdAt)`. |

Cascades : Project -> ProjectMember, Task ; Task -> ActivityEvent ; User -> Session, ProjectMember. `Task.assignee` passe à NULL si l'utilisateur disparaît ; `createdBy`/`actor` sont `RESTRICT` (pas de suppression d'utilisateur en V1).
