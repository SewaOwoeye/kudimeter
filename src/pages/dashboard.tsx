import { useMemo, useState } from "react"
import { format, subDays, isAfter, startOfDay, isSameDay, startOfMonth } from "date-fns"
import { Plus } from "lucide-react"
import { useStore } from "@/store"
import { formatCurrency } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ResponsiveContainer, Tooltip as RechartsTooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts"
import { AddExpenseModal } from "@/components/add-expense-modal"

export function Dashboard() {
  const { expenses, categories, budgets, preferences, setDefaultRange } = useStore()
  const { defaultRange } = preferences
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)

  const rangeDays = {
    '7D': 7,
    '1M': 30,
    '3M': 90,
    '6M': 180,
  }[defaultRange as '7D' | '1M' | '3M' | '6M']

  const cutoffDate = startOfDay(subDays(new Date(), rangeDays - 1))

  const filteredExpenses = useMemo(() => {
    return expenses.filter((e) => isAfter(new Date(e.date), cutoffDate) || isSameDay(new Date(e.date), cutoffDate))
  }, [expenses, cutoffDate])

  const totalSpent = useMemo(() => {
    return filteredExpenses.reduce((sum, e) => sum + e.amount, 0)
  }, [filteredExpenses])
  const trendData = useMemo(() => {
    const days: Record<string, number> = {}
    for (let i = rangeDays - 1; i >= 0; i--) {
      const d = subDays(new Date(), i)
      days[format(d, 'MMM dd')] = 0
    }
    
    filteredExpenses.forEach(e => {
      const key = format(new Date(e.date), 'MMM dd')
      if (days[key] !== undefined) {
        days[key] += e.amount
      }
    })

    return Object.entries(days).map(([date, amount]) => ({
      date,
      amount: amount / 100, // display as Naira
    }))
  }, [filteredExpenses, rangeDays])
  return (
    <div className="space-y-6">
      <AddExpenseModal open={isAddModalOpen} onOpenChange={setIsAddModalOpen} />
      
      <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <h1 className="font-serif text-3xl">Dashboard</h1>
          <p className="text-muted-foreground text-sm mt-1">Get a bird's-eye view of your spending patterns and quickly log new expenses.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Select value={defaultRange} onValueChange={(val: any) => setDefaultRange(val)}>
            <SelectTrigger className="w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7D">7 Days</SelectItem>
              <SelectItem value="1M">1 Month</SelectItem>
              <SelectItem value="3M">3 Months</SelectItem>
              <SelectItem value="6M">6 Months</SelectItem>
            </SelectContent>
          </Select>
          <Button className="gap-2" onClick={() => setIsAddModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Expense
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-1 border-none shadow-sm bg-surface">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Spent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-serif text-4xl">{formatCurrency(totalSpent)}</div>
            <p className="text-xs text-muted-foreground mt-1">In the last {defaultRange.toLowerCase()}</p>
          </CardContent>
        </Card>

        <Card className="md:col-span-2 border-none shadow-sm bg-surface">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Spending Trend</CardTitle>
          </CardHeader>
          <CardContent className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--muted)' }} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--muted)' }} dx={-10} tickFormatter={(val: any) => `₦${val}`} />
                <RechartsTooltip 
                  formatter={(value: any) => [`₦${value.toLocaleString()}`, 'Spent']}
                  contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px' }}
                />
                <Line type="monotone" dataKey="amount" stroke="var(--accent)" strokeWidth={2} dot={false} activeDot={{ r: 4, fill: 'var(--accent)' }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-4 pt-4">
        <div>
          <h2 className="font-serif text-2xl">Active Budgets</h2>
          <p className="text-muted-foreground text-sm mt-1">Categories with spending in the current month.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {budgets.length > 0 && budgets.map(budget => {
            const cat = categories.find(c => c.id === budget.categoryId)
            if (!cat) return null
            
            const startOfCurrentMonth = startOfMonth(new Date())
            const spentThisMonth = expenses
              .filter(e => e.categoryId === cat.id && (isAfter(new Date(e.date), startOfCurrentMonth) || isSameDay(new Date(e.date), startOfCurrentMonth)))
              .reduce((sum, e) => sum + e.amount, 0)
              
            // Only show active budgets (spentThisMonth > 0)
            if (spentThisMonth === 0) return null
              
            const progress = budget.monthlyLimit > 0 ? Math.min((spentThisMonth / budget.monthlyLimit) * 100, 100) : 0
            const isOver = budget.monthlyLimit > 0 && spentThisMonth > budget.monthlyLimit

            return (
              <Card key={budget.categoryId} className="border-none shadow-sm bg-surface">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex justify-between">
                    <span>{cat.name} Budget</span>
                    <span className={isOver ? 'text-danger' : 'text-foreground'}>
                      {Math.round(progress)}%
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="font-serif text-2xl mb-1">{formatCurrency(spentThisMonth)}</div>
                  <div className="flex justify-between text-xs text-muted-foreground mb-2">
                    <span>Spent</span>
                    <span>of {formatCurrency(budget.monthlyLimit)}</span>
                  </div>
                  <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-500 ${isOver ? 'bg-danger' : 'bg-accent'}`}
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      </div>
    </div>
  )
}
