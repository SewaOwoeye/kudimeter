import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { format } from "date-fns"
import { useEffect } from "react"
import { useStore } from "@/store"
import type { Expense } from "@/store"
import { parseCurrency } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { CalendarIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const expenseSchema = z.object({
  amount: z.string().min(1, "Amount is required"),
  categoryId: z.string().min(1, "Category is required"),
  vendor: z.string().min(1, "Vendor is required"),
  date: z.string().min(1, "Date is required"),
  notes: z.string().optional(),
})

type ExpenseFormValues = z.infer<typeof expenseSchema>

export function AddExpenseModal({ 
  open, 
  onOpenChange, 
  initialData 
}: { 
  open: boolean, 
  onOpenChange: (open: boolean) => void,
  initialData?: Expense
}) {
  const { categories, budgets, addExpense, updateExpense } = useStore()
  
  const form = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      amount: initialData ? (initialData.amount / 100).toString() : "",
      categoryId: initialData?.categoryId || "",
      vendor: initialData?.vendor || "",
      date: initialData ? new Date(initialData.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
      notes: initialData?.notes || "",
    },
  })

  const selectedDate = form.watch("date")
  const selectedMonth = selectedDate ? selectedDate.substring(0, 7) : new Date().toISOString().substring(0, 7)

  const budgetedCategories = categories.filter(cat => 
    budgets.some(b => b.categoryId === cat.id && b.month === selectedMonth)
  )

  useEffect(() => {
    if (open) {
      if (initialData) {
        form.reset({
          amount: (initialData.amount / 100).toString(),
          categoryId: initialData.categoryId,
          vendor: initialData.vendor,
          date: format(new Date(initialData.date), "yyyy-MM-dd"),
          notes: initialData.notes || "",
        })
      } else {
        form.reset({
          amount: "",
          categoryId: "",
          vendor: "",
          date: format(new Date(), "yyyy-MM-dd"),
          notes: "",
        })
      }
    }
  }, [open, initialData, form])

  function onSubmit(data: ExpenseFormValues) {
    const amountKobo = parseCurrency(data.amount)
    
    if (isNaN(amountKobo) || amountKobo <= 0) {
      form.setError("amount", { message: "Invalid amount" })
      return
    }

    if (initialData) {
      updateExpense(initialData.id, {
        amount: amountKobo,
        categoryId: data.categoryId,
        vendor: data.vendor,
        date: data.date,
        notes: data.notes,
      })
    } else {
      addExpense({
        amount: amountKobo,
        categoryId: data.categoryId,
        vendor: data.vendor,
        date: data.date,
        notes: data.notes,
      })
    }
    
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-surface">
        <DialogHeader>
          <DialogTitle className="font-serif text-2xl">
            {initialData ? "Edit Expense" : "Add Expense"}
          </DialogTitle>
        </DialogHeader>
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Amount (₦)</FormLabel>
                  <FormControl>
                    <Input placeholder="0.00" {...field} className="text-lg" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="categoryId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Category</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {budgetedCategories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                      {budgetedCategories.length === 0 && (
                        <div className="p-2 text-sm text-muted-foreground text-center">
                          Please create a budget first
                        </div>
                      )}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="vendor"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Vendor</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g. Uber, Shoprite..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                 <FormItem className="flex flex-col">
                  <FormLabel>Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(new Date(field.value), "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value ? new Date(field.value) : undefined}
                        onSelect={(date) => {
                          if (date) field.onChange(format(date, "yyyy-MM-dd"))
                        }}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes (Optional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Add a note" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full mt-4 bg-accent text-accent-fg hover:bg-accent/90">
              {initialData ? "Update Expense" : "Save Expense"}
            </Button>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
