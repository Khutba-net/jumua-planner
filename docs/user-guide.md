# Jumua Planner — User & Admin Guide

## Getting Started

### Creating an Account

1. Go to **khutba.net** and click **Sign Up**
2. Enter your name, email, and a strong password
3. Check your email for a verification link and click it
4. Choose a subscription plan (Individual, Organization, or Institution)

### Logging In

1. Go to **khutba.net/auth/login**
2. Enter your email and password
3. If you forgot your password, click **Forgot Password** to receive a reset link

### Language

The app supports **English** and **Arabic** (with full RTL layout). Switch languages from the Settings page or the navigation menu.

---

## Individual Users

### Dashboard

Your dashboard shows:
- **This Friday** — your upcoming sermon for this Friday (or a prompt to create one)
- **Stats** — total sermons, drafts, ready, delivered, total word count
- **Upcoming Sermons** — sermons scheduled for future Fridays
- **Backlog** — past sermons that were scheduled but not delivered
- **Recent Activity** — your most recently edited sermons
- **Islamic Seasons** — upcoming Hijri calendar events (Ramadan, Dhul Hijjah, etc.)

### Sermons

#### Creating a Sermon
1. Go to **Sermons** and click **New Sermon**
2. Fill in the title and choose a type (Friday, Eid, Talk, Other)
3. Optionally link it to a theme and sub-topic, pick a scheduled date, and assign a mosque
4. Use the rich text editor to write your sermon content and outline
5. Save as **Draft**, mark as **Ready** when finalized, or **Delivered** after delivery

#### Sermon Statuses
- **Draft** — work in progress
- **Ready** — finalized and prepared for delivery
- **Delivered** — has been given at a mosque
- **Archived** — no longer active

#### Duplicating a Sermon
Click the duplicate button on any sermon to clone it as a new draft — useful for reusing outlines or adapting a previous khutbah.

#### References
Add references to any sermon — Quran verses, hadith, books, articles, or video links — with title, source, and URL.

#### Feedback
After delivering a sermon, record feedback: a rating, attendance count, and comments for future improvement.

### Themes

Themes organize your sermons by month:
1. Go to **Themes** and create a new theme (name, description, month, year, color)
2. Add **sub-topics** for each week of the month
3. When creating a sermon, link it to a theme and sub-topic

You can also **import themes** in bulk.

### Calendar

The calendar view shows:
- Scheduled sermons on their dates
- Upcoming Islamic events from the Hijri calendar
- Eid dates highlighted

### Resources

A curated page of helpful resources for sermon preparation.

### Settings

- **Profile** — name, email, bio, phone, avatar upload
- **Preferences** — default language (EN/AR), theme mode, editor font size
- **Notifications** — email notification preferences
- **Password** — change your password
- **Account** — delete your account (with options for personal data only, org data, or everything)

### Notifications

The bell icon in the navigation shows unread notifications. Click to view, and mark individual notifications as read or dismiss them.

### Export

Export your sermon data from the app for backup or external use.

---

## Organization Admins

### Setting Up an Organization

1. During setup (or from Settings), choose **Organization** as your account type
2. Your organization gets a name, description, address, and other details

### Managing Members

1. Go to **Org > Khatibs**
2. Click **Invite** to generate an invite link
3. Share the link — when someone uses it, they join your organization
4. Set member roles: **Admin** (full access), **Khatib** (can create sermons), **Viewer** (read-only)
5. Remove or deactivate members as needed

### Managing Mosques

1. Go to **Org > Mosques**
2. Add mosques with name, address, city, country, and capacity
3. Each mosque can have its own invite link for direct onboarding
4. Detach a mosque from the organization if needed

### Organization Dashboard

The org dashboard shows:
- Total members and mosques
- Sermon activity across the organization
- Member engagement

### Scheduling

The **Schedule** page lets you coordinate:
- Which khatib is assigned to which mosque each Friday
- View the full schedule across all mosques

### Organization Billing

- The org admin manages the subscription for the whole organization
- All members inherit the org's subscription status
- Plans: $50/month or $540/year
- Manage billing via Stripe Customer Portal

---

## Platform Admin

Platform admins have access to the **Admin Panel** at `/admin`, which is hidden from regular users.

### Overview Tab

- **Stat cards** — total users, organizations, sermons, mosques, weekly active authors, weekly signups
- **Subscriptions table** — breakdown by plan and status
- **Users by plan** — visual breakdown with progress bars
- **Sermons by status** — draft vs. ready vs. delivered
- **Recent signups** — last 10 users with plan, role, and join date

### Organizations Tab

- **Organization list** — all orgs with type badges (organization/institution) and billing status
- **Detail panel** — click any org to see:
  - Quotas: max mosques, max khatibs
  - Custom pricing (cents/month)
  - Billing status (none/trial/active/invoice_sent/past_due/cancelled)
  - Billing notes (agreement details, special terms)
  - List of mosques with city and capacity
  - List of members with roles
- **Edit** — modify quotas, pricing, billing status, and notes
- **Activate via Stripe** — creates a Stripe subscription with invoice billing (net-30) for the org
- **Delete** — removes the organization and all associated data (members revert to individual accounts)

### Users Tab

- View all users with plan, role, and join date
- **Grant Demo** — give a user temporary access for a specified number of days
- **Delete** — permanently remove a user and all their data
