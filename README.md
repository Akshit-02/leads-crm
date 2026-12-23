# Leads CRM

Frontend for the leads database: Next.js (app router), React and Ant Design.
Data comes from the AppSync GraphQL API in the `leads-be` repository.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build
```

`.env` needs `NEXT_PUBLIC_APPSYNC_API_ENDPOINT` and `NEXT_PUBLIC_APPSYNC_API_KEY`.

## Structure

- `app/`: routes (`/companies`, `/contacts`, `/overview`) and global styles
- `components/`: the app shell, the shared list, drawer and form, and the company and contact views built on them
- `lib/companies.ts`, `lib/contacts.ts`: the record types and their API calls
- `lib/lists.ts`: the filters, search and export columns of each list
- `lib/filters.ts`: filter logic, which is also stored in the page URL
- `lib/import.ts`: reading a CSV file, matching its columns and planning each row
- `lib/options.ts`: statuses, industries and tech stacks
