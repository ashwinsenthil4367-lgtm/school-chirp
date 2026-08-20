# School Connect Revival

I need to continue my existing School Notice Board project from this GitHub repository:

[https://github.com/ashwinsenthil4367-lgtm/school-connect.git]

Please clone and restore this existing project using the repository as the source of truth. Preserve the existing UI, routes, features, authentication architecture and database schema. Do not redesign or replace anything.

The repo already contains the complete School Notice Board code and 15 database migrations. Set up the required Lovable Cloud/database and apply the existing migrations so the application works as it did before.

After restoration, complete only these tasks:

1. Admin login:
Email: schoolnoticeboardapp@gmail.com
Password: noticeboard#2026

2. Principal login:
Use the existing password-only Principal authentication.
Username: principal
Password: #123

3. Seed at least 800 realistic, varied school notices into the existing `notices` table. They must appear on the public notice board and in Admin/Principal views.

Finally verify both logins, public notices, database connection, and the main routes. Do not redesign the UI or add unrelated features.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://school-chirp.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/68ae5b04-0e32-4d66-b19e-e25378556fc2).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
