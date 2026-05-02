import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { nanoid } from 'nanoid'
import { startOfMonth, isAfter, isSameDay } from 'date-fns'
import { toast } from 'sonner'

export type Expense = {
  id: string
  amount: number
  currency: 'NGN'
  categoryId: string
  vendor: string
  date: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export type Category = {
  id: string
  name: string
  icon?: string
  isDefault: boolean
}

export type Budget = {
  categoryId: string
  monthlyLimit: number
  month: string // format YYYY-MM
  updatedAt: string
}

export type Preferences = {
  theme: 'light' | 'dark' | 'system'
  defaultRange: '7D' | '1M' | '3M' | '6M'
}

type StoreState = {
  version: number
  expenses: Expense[]
  categories: Category[]
  budgets: Budget[]
  preferences: Preferences
}

type StoreActions = {
  // Expenses
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt' | 'currency'>) => void
  updateExpense: (id: string, expense: Partial<Expense>) => void
  deleteExpense: (id: string) => void

  // Categories
  addCategory: (name: string, icon?: string) => void
  renameCategory: (id: string, newName: string) => void

  // Budgets
  setBudget: (categoryId: string, monthlyLimit: number, month: string) => void
  deleteBudget: (categoryId: string, month: string) => void

  // Preferences
  setTheme: (theme: Preferences['theme']) => void
  setDefaultRange: (range: Preferences['defaultRange']) => void
}

const defaultCategories: Category[] = [
  { id: 'cat-food', name: 'Food', isDefault: true, icon: 'Utensils' },
  { id: 'cat-transport', name: 'Transport', isDefault: true, icon: 'Car' },
  { id: 'cat-utilities', name: 'Utilities', isDefault: true, icon: 'Lightbulb' },
  { id: 'cat-rent', name: 'Rent', isDefault: true, icon: 'Home' },
  { id: 'cat-entertainment', name: 'Entertainment', isDefault: true, icon: 'Film' },
  { id: 'cat-health', name: 'Health', isDefault: true, icon: 'HeartPulse' },
  { id: 'cat-shopping', name: 'Shopping', isDefault: true, icon: 'ShoppingBag' },
  { id: 'cat-other', name: 'Other', isDefault: true, icon: 'MoreHorizontal' },
]

export const useStore = create<StoreState & StoreActions>()(
  persist(
    (set) => ({
      version: 1,
      expenses: [],
      categories: defaultCategories,
      budgets: [],
      preferences: {
        theme: 'system',
        defaultRange: '1M',
      },

      addExpense: (expense) =>
        set((state) => {
          const now = new Date().toISOString()
          const newExpense: Expense = {
            ...expense,
            id: nanoid(),
            currency: 'NGN',
            createdAt: now,
            updatedAt: now,
          }
          const newExpenses = [...state.expenses, newExpense]

          // Check threshold
          checkBudgetThresholds(
            state.expenses,
            newExpenses,
            state.budgets,
            state.categories,
            expense.categoryId,
            expense.date
          )

          return {
            expenses: newExpenses,
          }
        }),

      updateExpense: (id, updatedFields) =>
        set((state) => {
          const newExpenses = state.expenses.map((expense) =>
            expense.id === id
              ? { ...expense, ...updatedFields, updatedAt: new Date().toISOString() }
              : expense
          )
          
          const oldExpense = state.expenses.find(e => e.id === id)
          if (oldExpense) {
             // If category changed, check both old and new
             if (updatedFields.categoryId && updatedFields.categoryId !== oldExpense.categoryId) {
                checkBudgetThresholds(state.expenses, newExpenses, state.budgets, state.categories, oldExpense.categoryId, oldExpense.date)
                checkBudgetThresholds(state.expenses, newExpenses, state.budgets, state.categories, updatedFields.categoryId, updatedFields.date || oldExpense.date)
             } else {
                checkBudgetThresholds(state.expenses, newExpenses, state.budgets, state.categories, oldExpense.categoryId, updatedFields.date || oldExpense.date)
             }
          }

          return {
            expenses: newExpenses,
          }
        }),

      deleteExpense: (id) =>
        set((state) => ({
          expenses: state.expenses.filter((expense) => expense.id !== id),
        })),

      addCategory: (name, icon) =>
        set((state) => ({
          categories: [
            ...state.categories,
            { id: nanoid(), name, icon, isDefault: false },
          ],
        })),

      renameCategory: (id, newName) =>
        set((state) => ({
          categories: state.categories.map((cat) =>
            cat.id === id ? { ...cat, name: newName } : cat
          ),
        })),

      setBudget: (categoryId, monthlyLimit, month) =>
        set((state) => {
          const existing = state.budgets.find((b) => b.categoryId === categoryId && b.month === month)
          if (existing) {
            return {
              budgets: state.budgets.map((b) =>
                b.categoryId === categoryId && b.month === month
                  ? { ...b, monthlyLimit, updatedAt: new Date().toISOString() }
                  : b
              ),
            }
          }
          return {
            budgets: [
              ...state.budgets,
              { categoryId, monthlyLimit, month, updatedAt: new Date().toISOString() },
            ],
          }
        }),

      deleteBudget: (categoryId, month) =>
        set((state) => ({
          budgets: state.budgets.filter((b) => !(b.categoryId === categoryId && b.month === month)),
          expenses: state.expenses.filter((e) => {
            // Only delete expenses for this category that fall in this month
            if (e.categoryId !== categoryId) return true
            const expenseMonth = e.date.substring(0, 7) // YYYY-MM
            return expenseMonth !== month
          }),
        })),

      setTheme: (theme) =>
        set((state) => ({
          preferences: { ...state.preferences, theme },
        })),

      setDefaultRange: (defaultRange) =>
        set((state) => ({
          preferences: { ...state.preferences, defaultRange },
        })),
    }),
    {
      name: 'expense-tracker:v1',
    }
  )
)

function checkBudgetThresholds(
  oldExpenses: Expense[],
  newExpenses: Expense[],
  budgets: Budget[],
  categories: Category[],
  categoryId: string,
  dateStr: string
) {
  const expenseDate = new Date(dateStr)
  const monthStr = dateStr.substring(0, 7) // YYYY-MM
  const monthStart = startOfMonth(expenseDate)

  const budget = budgets.find((b) => b.categoryId === categoryId && b.month === monthStr)
  const category = categories.find((c) => c.id === categoryId)
  if (!budget || !category || budget.monthlyLimit <= 0) return

  const isThisMonth = (e: Expense) => {
    const d = new Date(e.date)
    return (
      e.categoryId === categoryId &&
      (isAfter(d, monthStart) || isSameDay(d, monthStart))
    )
  }

  const oldTotal = oldExpenses.filter(isThisMonth).reduce((sum, e) => sum + e.amount, 0)
  const newTotal = newExpenses.filter(isThisMonth).reduce((sum, e) => sum + e.amount, 0)

  const limit = budget.monthlyLimit
  const oldPercentage = (oldTotal / limit) * 100
  const newPercentage = (newTotal / limit) * 100

  const thresholds = [50, 80, 100]
  
  // Find which threshold was crossed
  for (const t of thresholds) {
    if (oldPercentage < t && newPercentage >= t) {
      if (t === 100) {
        toast.error(`Budget Exceeded: ${category.name}`, {
          description: `You have reached 100% of your monthly budget for ${category.name}.`,
          duration: 5000,
        })
      } else if (t === 80) {
        toast.warning(`Budget Alert: ${category.name}`, {
          description: `You have used up ${t}% of your monthly budget for ${category.name}.`,
          duration: 5000,
        })
      } else {
        toast.info(`Budget Update: ${category.name}`, {
          description: `You have used up ${t}% of your monthly budget for ${category.name}.`,
          duration: 5000,
        })
      }
    }
  }
}

