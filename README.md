# PharmaFlow OS - Chemical & Pharmaceutical Order Management System (MongoDB)

A production-ready, type-safe, high-precision Inventory & Order Management System built with Next.js 15, Prisma 6, MongoDB Atlas, and Tailwind CSS. Specially configured for handling complex chemical weight, volume, and count formulations.

## Tech Stack

- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Database**: MongoDB Atlas Cluster
- **ORM**: Prisma 6 (v6.4.0)
- **Authentication**: Auth.js (NextAuth.js v5) with Credentials provider
- **UI Components**: Shadcn UI & Base UI

## Project Structure

```
├── prisma/
│   ├── schema.prisma   # MongoDB Schema mapping
│   └── seed.js         # Collections initial formulation seeding script
├── src/
│   ├── app/            # Console routes (login, admin operations, user catalog)
│   ├── components/     # UI components and Theme providers
│   ├── lib/
│   │   ├── actions/    # Server Actions (auth, products, inventory, orders, quotations)
│   │   ├── db.ts       # Prisma Client shared instance
│   │   └── units.ts    # Unit conversions (g, kg, mL, L, item)
│   └── types/          # TS Interfaces
└── eslint.config.mjs   # Flat ESLint configuration
```

## MongoDB Schema Notes

1. **Primary Keys**: Every model maps its unique identifier to MongoDB's native `_id` field using the `@db.ObjectId` type:
   ```prisma
   id String @id @default(auto()) @map("_id") @db.ObjectId
   ```
2. **Numeric Precision**:
   - High-precision calculation math (converting input quantities to storage bases and computing totals) is handled using `Prisma.Decimal` inside `src/lib/units.ts` to prevent float rounding errors.
   - Values are stored as double-precision `Float` fields in MongoDB and converted using `.toNumber()` upon saving.

## Vercel Deployment

### 1. Setup Environment Variables
Configure these Environment Variables inside your **Vercel Project Dashboard**:
- `DATABASE_URL`: Your MongoDB Atlas connection string. (Note: Special characters in your password like `@` must be URL-encoded, e.g. `@` -> `%40`).
  - Example: `mongodb+srv://chemical:chemical%40123@chemical.bczomso.mongodb.net/pharmaflow?retryWrites=true&w=majority&appName=chemical`
- `AUTH_SECRET`: Generate a random secret via `npx auth secret` or use any random 32-character string.

### 2. Setup Build Configuration
Since MongoDB does not support standard relational migrations, do **not** run `npx prisma migrate deploy` in your build command.
Instead, use standard Next.js build which automatically runs generation:
- **Build Command**: `next build` (Prisma Client generation is triggered automatically via `postinstall` / next compilation hooks, or prepend `npx prisma generate && next build` if needed).

## Local Development Setup

### 1. Install Dependencies
```bash
npm install
```

### 2. Push Schema structure
Push schema configurations directly to your MongoDB Atlas collections:
```bash
npx prisma db push
```

### 3. Seed Database
Seed default admin and seller credentials, along with standard chemical formulations:
```bash
npx prisma db seed
```

### 4. Run Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application console.

## Sandbox Credentials

Log in using the sandbox preset buttons on the `/login` page or enter manually:

- **Admin Operations Panel**:
  - Email: `admin@company.com`
  - Password: `AdminPass123!`
- **Seller Panel**:
  - Email: `seller@company.com`
  - Password: `SellerPass123!`
"# Order-Management-System-for-a-chemical-pharmaceutical-supply-business.-Tech-Stack-" 
