import { useState, useMemo } from "react"
import { format, parse, startOfMonth, endOfMonth, isAfter, isBefore, isSameDay } from "date-fns"
import { Plus, Trash2, Edit2 } from "lucide-react"
import { useStore } from "@/store"
import type { Category } from "@/store"
import { formatCurrency, parseCurrency } from "@/lib/format"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"


export function Budgets() {
  const { categories, budgets, expenses, setBudget, deleteBudget, addCategory } = useStore()
  
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editAmount, setEditAmount] = useState("")
  
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'))
  
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [newBudgetCategory, setNewBudgetCategory] = useState("")
  const [newBudgetAmount, setNewBudgetAmount] = useState("")
  const [newBudgetMonth, setNewBudgetMonth] = useState(selectedMonth)

  const monthStartDate = startOfMonth(parse(selectedMonth, 'yyyy-MM', new Date()))
  const monthEndDate = endOfMonth(parse(selectedMonth, 'yyyy-MM', new Date()))

  const spentThisMonth = useMemo(() => {
    const currentMonthExpenses = expenses.filter((e) => {
      const d = new Date(e.date)
      return (isAfter(d, monthStartDate) || isSameDay(d, monthStartDate)) && 
             (isBefore(d, monthEndDate) || isSameDay(d, monthEndDate))
    })

    return currentMonthExpenses.reduce((acc: Record<string, number>, e) => {
      acc[e.categoryId] = (acc[e.categoryId] || 0) + e.amount
      return acc
    }, {})
  }, [expenses, monthStartDate, monthEndDate])

  // Get categories that already have a budget FOR THIS MONTH
  const categoriesWithBudgets = useMemo(() => {
    return categories.filter((cat) => budgets.some((b) => b.categoryId === cat.id && b.month === selectedMonth))
  }, [categories, budgets, selectedMonth])



  const handleEdit = (catId: string, currentLimit: number) => {
    setEditingId(catId)
    setEditAmount((currentLimit / 100).toString())
  }

  const handleSave = (catId: string) => {
    const parsed = parseCurrency(editAmount)
    if (!isNaN(parsed) && parsed > 0) {
      setBudget(catId, parsed, selectedMonth)
    }
    setEditingId(null)
  }

  const handleCreateBudget = () => {
    const parsed = parseCurrency(newBudgetAmount)
    const categoryName = newBudgetCategory.trim()
    if (categoryName && !isNaN(parsed) && parsed > 0) {
      const existingCat = categories.find(c => c.name.toLowerCase() === categoryName.toLowerCase())
      
      let catId = existingCat?.id
      if (!catId) {
        addCategory(categoryName)
        const latestCategories = useStore.getState().categories
        const newlyAdded = latestCategories.find(c => c.name === categoryName)
        catId = newlyAdded!.id
      }
      
      setBudget(catId, parsed, newBudgetMonth)
      setIsAddModalOpen(false)
      setNewBudgetCategory("")
      setNewBudgetAmount("")
      setSelectedMonth(newBudgetMonth) // Switch view to the newly created budget's month
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-serif text-3xl">Budgets</h1>
          <p className="text-muted-foreground text-sm mt-1">Set monthly spending limits for each category and track your progress.</p>
        </div>
        <div className="flex items-center gap-3 w-full md:w-auto">
          <Input 
            type="month" 
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-full md:w-40"
          />
          <Button onClick={() => {
            setNewBudgetMonth(selectedMonth)
            setIsAddModalOpen(true)
          }} className="gap-2 shrink-0">
            <Plus className="h-4 w-4" />
            Create Budget
          </Button>
        </div>
      </div>
      
      {categoriesWithBudgets.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {categoriesWithBudgets.map((cat: Category) => {
            const budget = budgets.find((b) => b.categoryId === cat.id && b.month === selectedMonth)!
            const limit = budget.monthlyLimit
            const spent = spentThisMonth[cat.id] || 0
            const progress = limit > 0 ? Math.min((spent / limit) * 100, 100) : 0
            const isOver = limit > 0 && spent > limit

            return (
              <Card key={cat.id} className="bg-surface border-border shadow-sm">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg flex justify-between items-center">
                    <span>{cat.name}</span>
                    <div className="flex items-center gap-2">
                      {editingId === cat.id ? (
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            className="w-24 h-8 text-sm"
                            value={editAmount}
                            onChange={(e) => setEditAmount(e.target.value)}
                            autoFocus
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleSave(cat.id)
                              if (e.key === "Escape") setEditingId(null)
                            }}
                          />
                          <Button size="sm" onClick={() => handleSave(cat.id)}>Save</Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1">
                          <span className="text-muted-foreground text-sm font-medium mr-2">
                            {formatCurrency(limit)}
                          </span>
                          <Button variant="ghost" size="icon" onClick={() => handleEdit(cat.id, limit)} className="h-8 w-8 text-muted-foreground hover:text-foreground">
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => deleteBudget(cat.id, selectedMonth)} className="h-8 w-8 text-danger hover:text-danger hover:bg-danger/10">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex justify-between text-sm mb-2">
                    <span className={isOver ? 'text-danger font-medium' : 'text-muted-foreground'}>
                      {formatCurrency(spent)} spent
                    </span>
                    <span className="text-muted-foreground">
                      {formatCurrency(Math.max(limit - spent, 0))} left
                    </span>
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
      ) : (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-border rounded-lg bg-surface/50">
          <p className="text-muted-foreground mb-4">You haven't set up any budgets yet.</p>
          <Button onClick={() => setIsAddModalOpen(true)} variant="outline">
            Create your first budget
          </Button>
        </div>
      )}

      {/* Create Budget Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[425px] bg-surface">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">Create Budget</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Month</label>
              <Input
                type="month"
                value={newBudgetMonth}
                onChange={(e) => setNewBudgetMonth(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Category Name</label>
              <Input
                placeholder="e.g. Groceries"
                value={newBudgetCategory}
                onChange={(e) => setNewBudgetCategory(e.target.value)}
              />
            </div>
            
            <div className="space-y-2">
              <label className="text-sm font-medium">Monthly Limit (₦)</label>
              <Input
                type="number"
                placeholder="0.00"
                value={newBudgetAmount}
                onChange={(e) => setNewBudgetAmount(e.target.value)}
              />
            </div>
            
            <Button 
              onClick={handleCreateBudget} 
              className="w-full mt-4" 
              disabled={!newBudgetCategory.trim() || !newBudgetAmount}
            >
              Save Budget
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
