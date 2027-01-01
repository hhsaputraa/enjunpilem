# Project Rules: Enjunpilem

This file defines the coding standards, project structure, and guidelines for the AI assistant when working on the **Enjunpilem** workspace.

---

## 🚀 Tech Stack
- **Frontend Framework**: Vite + React (v18)
- **Language**: TypeScript
- **Styling**: TailwindCSS (v3) + Shadcn UI (Radix Primitives)
- **Database & Auth**: Supabase (`@supabase/supabase-js`)
- **State & Data Fetching**: TanStack React Query (v5)
- **Routing**: React Router DOM (v6)
- **Icons**: Lucide React

---

## 📁 Directory Structure
All development should adhere to the following directory structure in the `src/` folder:
- `src/components/` - Reusable UI components (buttons, dialogs, forms, layout elements).
- `src/pages/` - Individual page views/components mapped to routes.
- `src/contexts/` - React Context Providers for global state (e.g., Auth, Theme).
- `src/hooks/` - Reusable custom React hooks.
- `src/integrations/` - Supabase client configurations and generated database hooks.
- `src/services/` - Data fetching services or API helpers.
- `src/types/` - Custom TypeScript type definitions and interfaces.
- `src/utils/` - Utility/helper functions.

---

## 🎨 Design & Styling Guidelines
- **Responsive Design**: Ensure all UI elements work seamlessly on mobile, tablet, and desktop viewports.
- **Tailwind CSS**: Use Tailwind utility classes for styling. Avoid inline styles or custom CSS classes unless absolutely necessary.
- **UI Components**: Prefer using existing Shadcn components or building on top of Shadcn primitives.
- **Transitions & Animations**: Use smooth CSS transitions and tailwind-animate for interactive actions.

---

## 🛠️ Code Conventions & Agent Guidelines
1. **TypeScript**: Always write clean, well-typed TypeScript code. Avoid using `any`.
2. **Component Structure**: Use functional components with arrow syntax:
   ```tsx
   export const MyComponent: React.FC<Props> = ({ prop1 }) => { ... }
   ```
3. **Remote Data**: Use TanStack Query (React Query) hooks for fetching, caching, and mutating database/API resources.
4. **Error Handling**: Implement proper error boundaries and user-friendly error messages (e.g., using toast notifications from Sonner).
5. **Code Preservation**: Maintain all existing comments, documentation, and logic that are not related to the requested edits.
6. **Verification**: Always run `npm run build` or verification commands to check for syntax/linting errors before finalizing any code edits.
