import { format } from "date-fns"
import Papa from "papaparse"
import jsPDF from "jspdf"
import autoTable from "jspdf-autotable"
import type { Expense, Category } from "@/store"

export function exportToCSV(expenses: Expense[], categories: Category[]) {
  const data = expenses.map(e => {
    const category = categories.find(c => c.id === e.categoryId)
    return {
      Date: format(new Date(e.date), "yyyy-MM-dd"),
      Vendor: e.vendor,
      Category: category?.name || 'Unknown',
      Amount: (e.amount / 100).toFixed(2), // NGN representation
      Notes: e.notes || ''
    }
  })

  const csv = Papa.unparse(data)
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement("a")
  link.setAttribute("href", url)
  link.setAttribute("download", `expenses_export_${format(new Date(), "yyyy-MM-dd")}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}

export function exportToPDF(expenses: Expense[], categories: Category[]) {
  const doc = new jsPDF()
  
  doc.setFontSize(18)
  doc.text("Expense Tracker Report", 14, 22)
  doc.setFontSize(11)
  doc.text(`Generated on: ${format(new Date(), "PPP")}`, 14, 30)

  const tableColumn = ["Date", "Vendor", "Category", "Notes", "Amount (NGN)"]
  const tableRows = expenses.map(e => {
    const category = categories.find(c => c.id === e.categoryId)
    return [
      format(new Date(e.date), "yyyy-MM-dd"),
      e.vendor,
      category?.name || 'Unknown',
      e.notes || '',
      (e.amount / 100).toFixed(2)
    ]
  })

  autoTable(doc, {
    head: [tableColumn],
    body: tableRows,
    startY: 40,
    theme: 'grid',
    styles: { fontSize: 10, cellPadding: 3 },
    headStyles: { fillColor: [44, 74, 110] } // accent-fg color
  })

  doc.save(`expenses_export_${format(new Date(), "yyyy-MM-dd")}.pdf`)
}
