# React Monorepo

<a alt="Nx logo" href="https://nx.dev" target="_blank" rel="noreferrer"><img src="https://raw.githubusercontent.com/nrwl/nx/master/images/nx-logo.png" width="45"></a>

✨ Your [Nx workspace](https://nx.dev) with multiple React applications and shared libraries ✨.

## Applications

This monorepo contains three main applications:

### CaterKing
The main catering management application.

```sh
npx nx serve CaterKing
```

### PrepChef
The PrepChef application (migrated from separate codebase).

```sh
npx nx serve prepchef
```

### AdminCRM
The Refine-based CRM admin panel.

```sh
npx nx serve admincrm
```

## Shared Libraries

### UI Library (`@react-monorepo/ui`)
Shared ShadCN UI components and global styles.

**Usage:**
```typescript
import { Button, Card } from '@react-monorepo/ui';
import '@react-monorepo/ui/global.css';
```

### Supabase Library (`@react-monorepo/supabase`)
Shared Supabase client and authentication utilities.

**Usage:**
```typescript
import { supabaseClient } from '@react-monorepo/supabase';
```

### Shared Types (`@react-monorepo/shared/types`)
Common TypeScript type definitions.

**Usage:**
```typescript
import { Recipe, Customer, Order } from '@react-monorepo/shared/types';
```

### Shared Utils (`@react-monorepo/shared/utils`)
Shared utility functions.

**Usage:**
```typescript
import { formatDate, calculateTax } from '@react-monorepo/shared/utils';
```

### Shared Hooks (`@react-monorepo/shared/hooks`)
Shared React hooks.

**Usage:**
```typescript
import { useAuth, useSupabaseUser } from '@react-monorepo/shared/hooks';
```

## Environment Variables

Each application has its own environment file:

- `apps/CaterKing/.env.local`
- `apps/prepchef/.env.local`
- `apps/admincrm/.env.local`

All environment variables must be prefixed with `VITE_` for Vite to inject them.

**Example:**
```env
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Running Tasks

To run the dev server for any app:

```sh
npx nx serve <app-name>
```

To create a production bundle:

```sh
npx nx build <app-name>
```

To see all available targets for a project:

```sh
npx nx show project <app-name>
```

## Development with Doppler (Optional)

If using Doppler for environment variable management:

```sh
# For PrepChef
doppler run --project PrepChef --config dev -- nx serve prepchef

# For CaterKing
doppler run --project CaterKing --config dev -- nx serve caterking

# For AdminCRM
doppler run --project AdminCRM --config dev -- nx serve admincrm
```

## Project Structure

```
react-monorepo/
├── apps/
│   ├── CaterKing/          # Main catering app
│   ├── prepchef/            # PrepChef application
│   └── admincrm/            # Refine CRM admin panel
├── libs/
│   ├── ui/                  # ShadCN UI components
│   ├── supabase/            # Supabase client
│   └── shared/
│       ├── types/           # Shared TypeScript types
│       ├── utils/            # Shared utilities
│       └── hooks/            # Shared React hooks
├── tailwind.preset.js        # Shared Tailwind configuration
└── tsconfig.base.json        # Shared TypeScript configuration
```

## Learn More

[Learn more about this workspace setup and its capabilities](https://nx.dev/getting-started/tutorials/react-monorepo-tutorial?utm_source=nx_project&utm_medium=readme&utm_campaign=nx_projects) or run `npx nx graph` to visually explore what was created.

## Add New Projects

To generate a new application:

```sh
npx nx g @nx/react:app myapp
```

To generate a new library:

```sh
npx nx g @nx/react:lib mylib
```

You can use `npx nx list` to get a list of installed plugins. Then, run `npx nx list <plugin-name>` to learn about more specific capabilities of a particular plugin.
