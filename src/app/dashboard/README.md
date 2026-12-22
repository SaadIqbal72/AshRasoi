# RestoraOS dashboard

Everything for the staff dashboard lives in this folder. Written in JavaScript (`.js` / `.jsx`).
Address: `/dashboard`. The Ash Rasoi website is not changed by it.

```
dashboard/
  page.jsx                 /dashboard            signed-in home (placeholder for the next flows)
  sign-in/                 /dashboard/sign-in    email or phone + password, wrong password state
  create-account/          step 1 of 3           owner account
  verify/                  6 digit code from the email
  setup/                   step 2 of 3           restaurant name, area, tables, type
  branch/                  choose a branch
  pin/                     staff PIN on a shared till
  forgot/  forgot/sent/    forgot password, check your email
  new-password/  password-changed/
  _components/             receipt, fields, buttons, PIN pad (folders with _ are not pages)
  _lib/                    server actions, session, Supabase, sample data, checks
  _assets/                 evening restaurant scenes
  _styles/dashboard.css    dashboard colours (imported once in src/app/globals.css)
```

## How sign in works

- Owners and managers sign in with Supabase Auth (the same Supabase project as the website).
- A new owner: Create account → code from the email → Set up restaurant. Setting up makes the restaurant,
  one branch, the ground floor, the tables (each with its own QR code) and the owner on the team.
- More than one branch: the person chooses where they work today. The choice is kept on the device.
- Shared till: a manager signs the device in once, then staff tap their ticket and type a 4 digit PIN.
  PINs are stored only as bcrypt hashes in the private schema. 5 wrong tries lock that person for 5 minutes.
- "Keep me signed in" off: the sign-in ends when the browser closes.

Database functions (migration `20261223090000_dashboard_auth.sql`, already applied):
`dash_my_places`, `dash_branch_staff`, `dash_check_pin`, `dash_set_my_pin`, `dash_create_restaurant`.

## Supabase settings

- **6 digit code:** Supabase emails a link by default. To send the code too, open
  Authentication → Emails → "Confirm signup" and add `{{ .Token }}` to the message, for example:
  `Your RestoraOS code is {{ .Token }}`. The link in the email keeps working as well.
- **Redirect URLs:** add `http://localhost:3000/auth/callback` and `https://<your-site>/auth/callback`.
- **Phone sign in** needs the Phone provider (with an SMS service). Until then, people use their email.

## Sample mode

With `NEXT_PUBLIC_DATA_SOURCE=static` nothing is saved. Any email, password `ashrasoi`.
Any 6 digits work as the code. Staff PINs: Ayesha 2580, Hamza 1357, Sana 2468.
