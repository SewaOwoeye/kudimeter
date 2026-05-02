import { useMemo, useState } from "react"
import { format, subDays, isAfter, startOfDay, isSameDay } from "date-fns"
import { Plus } from "lucide-react"
import { useStore } from "@/store"
import { formatCurrency } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, LineChart, Line, XAxis, YAxis, CartesianGrid } from "recharts"
import { AddExpenseModal } from "@/components/add-expense-modal"

export function Dashboard() {
  const { expenses, categories, preferences, setDefaultRange } = useStore()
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

  const avgPerDay = totalSpent / rangeDays

  const spentByCategory = useMemo(() => {
    const grouped = filteredExpenses.reduce((acc: Record<string, number>, e) => {
      acc[e.categoryId] = (acc[e.categoryId] || 0) + e.amount
      return acc
    }, {})

    return Object.entries(grouped)
      .map(([categoryId, amount]) => {
        const cat = categories.find((c) => c.id === categoryId)
        return {
          name: cat?.name || 'Unknown',
          value: amount,
        }
      })
      .sort((a, b) => b.value - a.value)
  }, [filteredExpenses, categories])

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

  // Donut chart colors
  const COLORS = ["#A8E8C5", "#66BB8A", "#4CAF50", "#2E7D32", "#1B5E20", "#81C784", "#A5D6A7", "#C8E6C9"]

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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        <Card className="border-none shadow-sm bg-surface">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Spent</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-serif text-4xl">{formatCurrency(totalSpent)}</div>
            <p className="text-xs text-muted-foreground mt-2">
              In the last {rangeDays} days
            </p>
          </CardContent>
        </Card>
        
        <Card className="border-none shadow-sm bg-surface">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Average / Day</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="font-serif text-4xl">{formatCurrency(avgPerDay)}</div>
            <p className="text-xs text-muted-foreground mt-2">
              Daily average over {rangeDays} days
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-none shadow-sm bg-surface">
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

        <Card className="lg:col-span-1 border-none shadow-sm bg-surface">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">By Category</CardTitle>
          </CardHeader>
          <CardContent className="h-[250px]">
            {spentByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={spentByCategory}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                  >
                    {spentByCategory.map((_entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} className="hover:opacity-80 transition-opacity duration-300" />
                    ))}
                  </Pie>
                  <RechartsTooltip 
                    formatter={(value: any) => [formatCurrency(value), 'Spent']}
                    contentStyle={{ backgroundColor: 'var(--surface)', border: '1px solid var(--border)', borderRadius: '8px' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-muted-foreground text-sm">
                No expenses in this period
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
