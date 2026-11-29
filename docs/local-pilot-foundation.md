# Local pilot foundation

Requires Node.js 26.12.1 and installed project dependencies. Build with `npm run build`, then start with `npm run pilot` and open `http://127.0.0.1:4173/`. Stop with Ctrl+C. This is a development-stage startup; a packaged Windows launcher is not included.

On Windows, the pilot database is `%LOCALAPPDATA%\SmartTailoring\pilot\pilot.sqlite`. The server creates the directory and an empty database if needed. Pilot data is separate from development and browser-demo local storage. No existing browser or third-party data is imported. Keep the database and SQLite sidecar files together while the server is running.

Verified daily and manual backups are stored in `%LOCALAPPDATA%\SmartTailoring\pilot\backups`. A daily copy is created on the first launch each local day; the latest 30 valid daily copies are retained. In Settings, create and export a backup, review its counts, then confirm restore. Restore makes a pre-restore backup and reloads the application. Export a copy to separate storage regularly; a backup on the same computer cannot protect against loss of that computer.

After an abnormal shutdown, the server normally recovers a lock belonging to a process that is no longer running. If it reports an unverifiable lock, verify that no pilot process is running before manually removing `server.lock` or `server-recovery.lock` from the pilot directory. Never remove a lock while a pilot process is active.

The JSON export is versioned for future migration; JSON import is not implemented. Windows packaging, Marathi, recovery rehearsals on the actual shop computer and off-device backup procedures remain necessary before real records are used. Built-in sample measurement defaults are absent from the pilot database; styles can be configured explicitly by the user.
