# Setup, daily routine and troubleshooting

Open this whenever cloning, pulling or running breaks. Commands are for **Windows PowerShell** (the default terminal in VS Code and Windows Terminal); macOS differences are noted.

**Git words used below**
- **Repository (repo):** the project folder plus its full history.
- **Clone:** download a repo for the first time.
- **Pull:** update a copy you already cloned.
- **Commit:** a saved snapshot of your changes, with a message.
- **Push:** upload your commits to GitHub.
- **Branch:** your own line of work (`feature/review`), separate from `main` until it is merged.
- **Merge:** bring the commits from one branch into another.
- **Pull request (PR):** asking on GitHub to merge your branch into `main`.

Contents: [1. Install](#1-install-once) · [2. First time](#2-first-time) · [3. Backend](#3-run-the-backend) · [4. Frontend](#4-run-the-frontend) · [5. Daily git routine](#5-daily-git-routine) · [6. After you pull](#6-after-you-pull-what-to-re-run) · [7. Reset the database](#7-reset-the-database) · [8. Troubleshooting](#8-troubleshooting) · [9. Asking for help](#9-asking-for-help)

## 1. Install (once)

Install these, then **close and reopen your terminal** so it sees them.

| Tool | Get it | Check | Expected |
|---|---|---|---|
| Git | [git-scm.com/downloads](https://git-scm.com/downloads) (defaults are fine) | `git --version` | `git version 2.x` |
| JDK 17 or newer | [adoptium.net](https://adoptium.net) → Temurin 17 or 21 LTS. In the Windows installer, set **"Set JAVA_HOME variable"** to *Will be installed* | `java -version` | `openjdk version "17..."` or `"21..."` |
| Node.js LTS (22 or 24) | [nodejs.org](https://nodejs.org) | `node -v` | `v22.x` or `v24.x` |
| MySQL 8 or newer | Windows: [MySQL Installer](https://dev.mysql.com/downloads/installer/) (Server + Workbench). macOS: the DMG from [dev.mysql.com](https://dev.mysql.com/downloads/mysql/) or `brew install mysql` | MySQL Workbench connects to *Local instance* | — |
| Editor | Backend: **IntelliJ IDEA**, or VS Code with **Extension Pack for Java** + **Spring Boot Extension Pack**. Frontend: **VS Code** | — | — |

- **MySQL:** during install, **write down the root password**. Keep "Configure MySQL Server as a Windows Service" and "Start at system startup" ticked.
- **VS Code:** opening the repo shows "install recommended extensions?". Say yes.
- **Which Java the backend uses:** `java -version` can show an old Java even when `JAVA_HOME` is right. The real check is `.\mvnw -v` inside `backend/`. Its `Java version:` line must say 17 or higher.

## 2. First time

1. **Accept the invite.** Open the email from GitHub, or [github.com/notifications](https://github.com/notifications), and accept the invitation to `kharlpatrickcedeno/VeriSafe`. Anyone can clone it, but you can only push after accepting.
2. **Clone the repo** (pick one):
   - **Terminal:** go to where you keep projects, then:
     ```powershell
     git clone https://github.com/kharlpatrickcedeno/VeriSafe.git   # creates the VeriSafe folder
     cd VeriSafe
     ```
   - **IntelliJ:** File → New → Project from Version Control → paste the URL → Clone. Then File → Open → choose the `VeriSafe\backend` folder.
   - **VS Code:** Ctrl+Shift+P → **Git: Clone** → paste the URL → pick a folder → Open.
3. **Sign in when asked.** On Windows, Git Credential Manager opens a browser window. Sign in with **the GitHub account that was invited**. On macOS, if git asks for a password, a normal password won't work: install the [GitHub CLI](https://cli.github.com) and run `gh auth login` once.
4. **Create your branch** from the new `main` (replace `review` with yours: `reporting`, `alerts`, `user-auth` for the account feature):
   ```powershell
   git switch -c feature/review     # create the branch and move onto it
   git push -u origin feature/review  # first push: links it to GitHub
   ```

## 3. Run the backend

1. **Make sure MySQL is running.**
   - Windows: Win+R → `services.msc` → find **MySQL80** (or `MySQL` + your version) → Status must be *Running*; if not, right-click → Start.
   - macOS: System Settings → MySQL → Start, or `brew services start mysql`.
2. **Create your password file** (once):
   ```powershell
   Copy-Item backend\local.properties.example backend\local.properties   # macOS: cp backend/local.properties.example backend/local.properties
   notepad backend\local.properties                                     # macOS: open -e backend/local.properties
   ```
   Type your MySQL root password after `spring.datasource.password=` and save. This file is in `.gitignore`, so it never goes to GitHub. That keeps your password private, and everyone keeps their own.
   Password-reset email is optional for local development. Without SMTP, `/forgot-password` writes the reset link to the backend log so you can still test recovery; set `VERISAFE_LOG_RESET_LINK=false` to turn that off. To send real email, uncomment and fill the SMTP settings in `backend\local.properties`, or set `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD`, `MAIL_FROM`, and `VERISAFE_FRONTEND_URL` in the environment. Keep SMTP credentials out of Git; set `VERISAFE_COOKIE_SECURE=true` when serving over HTTPS.
3. **Start it** (pick one). The first run downloads Maven and the libraries, which takes a few minutes.
   - **IntelliJ:** with `backend` open, wait for the Maven sync to finish (progress bar at the bottom), then open `VerisafeApplication.java` → green ▶ next to `main`.
   - **Terminal:**
     ```powershell
     cd backend
     .\mvnw spring-boot:run     # PowerShell
     mvnw.cmd spring-boot:run   # cmd
     ./mvnw spring-boot:run     # macOS
     ```
   It's ready when the log shows `Started VerisafeApplication` and `VeriSafe features: reporting=ON, review=ON, alerts=ON, account=ON`.
4. **Check it:** register or sign in through the frontend, then open <http://localhost:8080/api/users/me> in the same browser. It returns the signed-in account. The user directory is restricted to signed-in security accounts and returns names/roles only.
5. **Stop it:** Ctrl+C in the terminal (answer `Y` if cmd asks *Terminate batch job?*), or the red ■ in IntelliJ.

The database `dbverisafe`, its tables and the demo data are created automatically on first start.

## 4. Run the frontend

Use a **second terminal** and keep the backend running in the first.

```powershell
cd frontend
npm install     # first time, and whenever package.json changed
npm run dev     # prints  Local: http://localhost:5173/
```

Open <http://localhost:5173>. Sign in at `/login`, then open `/app` (phone) or `/console`. Every seeded user has the demo password `verisafe123`: use `juan.cruz@cit.edu` for the phone app, or an officer (`ramon.villanueva@cit.edu`, `liza.ocampo@cit.edu`, `dennis.abella@cit.edu`) for the console. You can also register a new campus account at `/register`. The app and console share one server session; signing in as another account changes the authenticated account for both. The header displays the signed-in account and provides sign-out. Existing password hashes are never overwritten (override the seeded password with `VERISAFE_DEMO_PASSWORD`). Signed-in users can update their profile or use **Change password** on `/app/account` (campus users) or `/console/account` (security users). Password recovery at `/forgot-password` uses SMTP when configured; otherwise the reset link appears in the backend log. Stop with Ctrl+C.

**Only your feature, frontend:**
```powershell
$env:VITE_FEATURES="review"; npm run dev     # PowerShell. Stays set in this terminal; undo with: Remove-Item Env:VITE_FEATURES
VITE_FEATURES=review npm run dev             # macOS
```
Without `account` in the list there's no sign-in. The index page shows **Backend: reachable, 14 users** and two **Sign in as** menus to pick the phone user and the console user. Turn accounts off on the backend too (`verisafe.features.account=false`, see below).

**Features off, backend** (pick one):
- Command line: `.\mvnw spring-boot:run "-Dspring-boot.run.arguments=--verisafe.features.alerts=false"` (keep the quotes in PowerShell).
- IntelliJ: Run → Edit Configurations → Program arguments: `--verisafe.features.alerts=false`.
- Add `verisafe.features.alerts=false` as a new line in `backend/local.properties`; it overrides `application.properties`. Remove it when done.

## 5. Daily git routine

Before you start working:
1. `git switch main` — go to `main`.
2. `git pull` — get everyone's merged work.
3. `git switch feature/<yours>` — back to your branch.
4. `git merge main` — bring `main`'s new work into your branch. If it says CONFLICT, see [Troubleshooting](#8-troubleshooting).
5. Re-run anything listed in [section 6](#6-after-you-pull-what-to-re-run).

While working, as often as you like:

6. `git status` — see what you changed. Check you're on your branch and only your folders changed.
7. `git add <files>` — choose what goes into the next commit (`git add backend/src frontend/src` is fine). Never add `local.properties`.
8. `git commit -m "feat(review): add confirm dialog"` — save the snapshot. Message style is in CONTRIBUTING.md.
9. `git push` — upload your commits. The very first push of a branch is `git push -u origin feature/<yours>`.
10. On GitHub, open a pull request from your branch into `main`, or just push again to update the one already open.

**Never commit to `main` directly.** GitHub rejects the push; to move the commit to your branch, see [Troubleshooting](#8-troubleshooting).

## 6. After you pull: what to re-run

| What changed | Do this |
|---|---|
| `frontend/package.json` | `npm install` in `frontend/` |
| `backend/pom.xml` | IntelliJ: Maven tool window → Reload All Maven Projects. VS Code: accept the "Java build configuration changed" prompt. Terminal: nothing |
| Entities (`backend/.../entity/...`) | Restart the backend |
| Errors about columns or enums | [Reset the database](#7-reset-the-database) |

## 7. Reset the database

Deletes all data; the backend recreates the tables and demo data on its next start.

1. Stop the backend.
2. Run `DROP DATABASE dbverisafe;`
   - In **MySQL Workbench**: open *Local instance*, paste it into the query tab, then click the ⚡ button.
   - Or from a terminal (Windows, adjust the version folder):
     ```powershell
     & "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe" -u root -p -e "DROP DATABASE dbverisafe;"
     ```
     macOS: `mysql -u root -p -e "DROP DATABASE dbverisafe;"`
3. Start the backend again.

**Do this right before a demo.** The seeded Suspicious Person cluster is only "recent" (inside the 30-minute corroboration window) right after startup.

## 8. Troubleshooting

Search this page (Ctrl+F) for a few words of your error.

### Backend

| What you see | Why | Fix |
|---|---|---|
| `Access denied for user 'root'@'localhost' (using password: NO)` | `backend/local.properties` is missing, so no password was sent | Create it ([3.2](#3-run-the-backend)). It must sit in `backend/`, next to `pom.xml` |
| `Access denied for user 'root'@'localhost' (using password: YES)` | Wrong password in `local.properties` | Fix the password. Test it by connecting in MySQL Workbench |
| `Communications link failure` … `The driver has not received any packets from the server.` | MySQL isn't running | Start it ([3.1](#3-run-the-backend)) |
| `Web server failed to start. Port 8080 was already in use.` | The backend is already running somewhere: another terminal, IntelliJ, or a crashed run | Stop the other one. Can't find it? `Get-NetTCPConnection -LocalPort 8080` shows `OwningProcess`, then `Stop-Process -Id <that number>`. macOS: `lsof -i :8080`, then `kill <PID>` |
| `.\mvnw : The term '.\mvnw' is not recognized as the name of a cmdlet, function, script file, or operable program.` (cmd: `'mvnw' is not recognized as an internal or external command, operable program or batch file.`) | You're not in `backend/` | `cd backend` first |
| `mvnw : The term 'mvnw' is not recognized …` together with `Suggestion [3,General]: The command mvnw was not found, but does exist in the current location.` | PowerShell won't run files from the current folder without `.\` | Type `.\mvnw …` |
| `'sh\r': No such file or directory` / `/usr/bin/env: 'sh\r'` (macOS, Git Bash) | `mvnw` got Windows line endings | Delete `backend/mvnw`, then run `git checkout -- backend/mvnw` to get a clean copy |
| `./mvnw: Permission denied` (macOS) | The file isn't marked runnable | `chmod +x backend/mvnw` |
| `JAVA_HOME environment variable is not defined correctly` / `JAVA_HOME is not set` | Maven can't find a JDK | Reinstall Temurin with *Set JAVA_HOME variable*, or set it yourself: Windows search "environment variables" → New user variable `JAVA_HOME` = `C:\Program Files\Eclipse Adoptium\jdk-17...` (the folder that contains `bin`). Reopen the terminal |
| `release version 17 not supported` / `invalid target release: 17` / `UnsupportedClassVersionError … class file version 61.0` | Maven is using a Java older than 17 | Point `JAVA_HOME` at JDK 17+ (row above); check with `.\mvnw -v`. IntelliJ: File → Project Structure → SDK = 17 or newer |
| `Data truncated for column 'status' at row 1` / `Table 'dbverisafe.…' doesn't exist` / `Unknown column '…'` | Your tables are older than the entity classes. Hibernate adds new columns but never changes existing ones | [Reset the database](#7-reset-the-database) |

### Frontend

| What you see | Why | Fix |
|---|---|---|
| Index page: **Backend: Not reachable. Is the backend running on port 8080?** and the terminal shows `[vite] http proxy error: /api/users` `AggregateError [ECONNREFUSED]` | The backend isn't running | Start the backend ([section 3](#3-run-the-backend)), then refresh |
| Sign-in says the backend cannot be reached | Backend down | Start the backend, then refresh. Sign in with a registered account, a seeded account (password `verisafe123`), or a provisioned security account. |
| Accounts off: "Sign in as" shows **Backend offline**, or the list is empty | Backend down, no users in the database, or the backend still has accounts on | Start the backend with `verisafe.features.account=false`. Empty list? [Reset the database](#7-reset-the-database) |
| **Invalid email or password** for a seeded user | Wrong password, or that user's password was changed earlier | Use `verisafe123`. If it was changed, use Forgot password or [reset the database](#7-reset-the-database) |
| Password recovery says email delivery is unavailable | SMTP is not configured and reset-link logging is off | Leave `VERISAFE_LOG_RESET_LINK` on for local development, or configure the optional SMTP settings in `backend\local.properties`; check the backend log for delivery errors |
| `npm error enoent Could not read package.json: Error: ENOENT: no such file or directory, open '…\VeriSafe\package.json'` | You ran npm in the repo root, not in `frontend/` | `cd frontend` first |
| `'vite' is not recognized as an internal or external command` / `sh: vite: command not found` | Packages aren't installed | `npm install` in `frontend/` |
| `You are using Node.js 18.x. Vite requires Node.js version 20.19+ or 22.12+.` | Node is too old | Install the current Node LTS, reopen the terminal |
| Map area is grey or blank | No internet: the map tiles come from OpenStreetMap | Connect to the internet |

### Git

| What you see | Why | Fix |
|---|---|---|
| `fatal: not a git repository (or any of the parent directories): .git` | You're outside the project folder | `cd` into `VeriSafe` (or a folder inside it) |
| `remote: Repository not found.` / `The requested URL returned error: 403` / `Permission to kharlpatrickcedeno/VeriSafe.git denied to …` | Invite not accepted, or git is signed in as a different GitHub account | Accept the invite. Windows: Control Panel → Credential Manager → Windows Credentials → remove `git:https://github.com`, then retry and sign in with the invited account |
| `error: Your local changes to the following files would be overwritten by merge:` … `Please commit your changes or stash them before you merge.` | You have uncommitted changes in files the merge/pull touches | Commit them (`git add` + `git commit`), or set them aside with `git stash`, run the pull/merge, then `git stash pop` |
| `CONFLICT (content): Merge conflict in <file>` and `Automatic merge failed; fix conflicts and then commit the result.` | You and someone else changed the same lines | Open the file. **VS Code:** use *Accept Current / Incoming / Both* above each conflict, or the *Resolve in Merge Editor* button. **IntelliJ:** Git → Resolve Conflicts → Merge. Then `git add <file>` and `git commit`. **If the file is in someone else's folder or in core, ask its owner before choosing** |
| `! [rejected] … (fetch first)` or `(non-fast-forward)` and `error: failed to push some refs` | GitHub has commits you don't have yet | `git pull`, fix any conflict, then `git push` again. Never use `--force` |
| `You are in 'detached HEAD' state.` | You switched to a commit or tag instead of a branch | `git switch feature/<yours>`. Made commits while detached? First `git switch -c rescue-work`, then ask for help |
| `remote: error: GH006: Protected branch update failed for refs/heads/main.` | You committed on `main`; only pull requests can change it | See below |
| Committed `local.properties` | Your password is now in git history, which anyone can read on a public repo | See below |

**Committed to `main` by mistake** (or GitHub rejected your push with `GH006`):
```powershell
git status                      # 1. must say "nothing to commit, working tree clean"
git branch rescue               # 2. bookmark your commit(s)
git reset --hard origin/main    # 3. WARNING: puts main back to GitHub's version. Anything not
                                #    committed is lost, so only run this if step 1 was clean.
git switch feature/<yours>      # 4. go to your branch
git merge rescue                # 5. your commit(s) are now on your branch
git branch -d rescue            # 6. remove the bookmark
```

**Committed `local.properties`:**
```powershell
git rm --cached backend/local.properties          # stop tracking it (the file stays on your disk)
git commit -m "chore(core): stop tracking local.properties"
git push
```
Then change your MySQL password, because the old one stays in the history. In Workbench run `ALTER USER 'root'@'localhost' IDENTIFIED BY 'new-password';`, then update `local.properties`.

## 9. Asking for help

Post all of this in the group chat (copy the text; a screenshot is fine as an extra):
1. The **full** error: the whole red block, not just the last line.
2. The command you ran, or what you clicked.
3. The folder you were in (the path at the start of the terminal line).
4. The output of `git status` and `git branch`.
