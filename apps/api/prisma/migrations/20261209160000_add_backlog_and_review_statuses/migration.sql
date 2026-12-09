-- Adds the BACKLOG and IN_REVIEW workflow statuses (existing rows are unaffected).
ALTER TYPE "Status" ADD VALUE IF NOT EXISTS 'BACKLOG';
ALTER TYPE "Status" ADD VALUE IF NOT EXISTS 'IN_REVIEW';
