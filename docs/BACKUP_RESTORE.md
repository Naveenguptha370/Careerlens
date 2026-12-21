# CareerLens SQLite Backup & Recovery Guide

SQLite stores the entire CareerLens database in a single file (plus WAL files `-wal` and `-shm` when WAL mode is active).

## Creating a Safe Online Backup

Never copy an actively written `.db` file blindly while writes are occurring. Use SQLite's `.backup` command:

```bash
sqlite3 ./prisma/dev.db ".backup './backups/careerlens-$(date +%Y%m%d-%H%M%S).db'"
```

## Restoring from Backup

1. Stop the CareerLens Node.js server cleanly.
2. Remove stale `-wal` and `-shm` files if present.
3. Replace the active database file with the verified backup:
   ```bash
   cp ./backups/careerlens-YYYYMMDD-HHMMSS.db ./prisma/dev.db
   chmod 600 ./prisma/dev.db
   ```
4. Verify integrity:
   ```bash
   sqlite3 ./prisma/dev.db "PRAGMA integrity_check;"
   ```
5. Restart the server and run `GET /api/health`.

## Production Persistence Rules

- Always mount a **persistent disk or Docker volume** (`careerlens_sqlite_data:/app/data`).
- Never deploy SQLite to an ephemeral serverless or container filesystem.
- Run as a **single writer instance** for SQLite reliability.
