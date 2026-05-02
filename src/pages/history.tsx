import { useState, useMemo } from "react"
import { format } from "date-fns"
import { Search, Download, Trash2, Edit2, Wallet } from "lucide-react"
import * as Icons from "lucide-react"
import { useStore } from "@/store"
import type { Expense } from "@/store"
import { formatCurrency } from "@/lib/format"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { exportToCSV, exportToPDF } from "@/lib/export"
import { AddExpenseModal } from "@/components/add-expense-modal"

export function History() {
  const { expenses, categories, budgets, deleteExpense } = useStore()
  const [searchTerm, setSearchTerm] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")

  // Only show categories that the user has either created a budget for or has expenses in
  const activeCategories = categories.filter(c => 
    budgets.some(b => b.categoryId === c.id) || expenses.some(e => e.categoryId === c.id)
  )
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>()
  const [isEditModalOpen, setIsEditModalOpen] = useState(false)

  const filteredExpenses = useMemo(() => {
    return expenses
      .filter((e) => {
        const matchesSearch = e.vendor.toLowerCase().includes(searchTerm.toLowerCase()) || 
                              (e.notes || "").toLowerCase().includes(searchTerm.toLowerCase())
        const matchesCat = categoryFilter === "all" || e.categoryId === categoryFilter
        return matchesSearch && matchesCat
      })
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [expenses, searchTerm, categoryFilter])

  const handleExportCSV = () => {
    exportToCSV(filteredExpenses, categories)
  }

  const handleExportPDF = () => {
    exportToPDF(filteredExpenses, categories)
  }

  return (
    <div className="space-y-6">
      <AddExpenseModal 
        open={isEditModalOpen} 
        onOpenChange={(open) => {
          setIsEditModalOpen(open)
          if (!open) setTimeout(() => setEditingExpense(undefined), 300)
        }} 
        initialData={editingExpense} 
      />
      
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="font-serif text-3xl">Expense History</h1>
          <p className="text-muted-foreground text-sm mt-1">Review, filter, and export your past expenses.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-2">
            <Download className="h-4 w-4" /> CSV
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportPDF} className="gap-2">
            <Download className="h-4 w-4" /> PDF
          </Button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search vendor or notes..." 
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <Select value={categoryFilter} onValueChange={setCategoryFilter}>
          <SelectTrigger className="w-full md:w-[200px]">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {activeCategories.map(c => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="rounded-md border border-border bg-surface overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Budget Month</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Vendor</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="w-[100px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredExpenses.length > 0 ? (
              filteredExpenses.map((expense) => {
                const category = categories.find(c => c.id === expense.categoryId)
                const Icon = (Icons as any)[category?.icon || "Wallet"] || Wallet
                return (
                  <TableRow key={expense.id}>
                    <TableCell className="whitespace-nowrap">
                      {format(new Date(expense.date), "MMM d, yyyy")}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      {format(new Date(expense.date), "MMMM yyyy")}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span className="p-1.5 bg-muted rounded-md text-muted-foreground">
                          <Icon className="h-4 w-4" />
                        </span>
                        {category?.name || 'Unknown'}
                      </div>
                    </TableCell>
                    <TableCell className="font-medium">{expense.vendor}</TableCell>
                    <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">
                      {expense.notes || '-'}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatCurrency(expense.amount)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          onClick={() => {
                            setEditingExpense(expense)
                            setIsEditModalOpen(true)
                          }} 
                          className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => deleteExpense(expense.id)} className="h-8 w-8 text-danger hover:text-danger hover:bg-danger/10">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                  No expenses found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
