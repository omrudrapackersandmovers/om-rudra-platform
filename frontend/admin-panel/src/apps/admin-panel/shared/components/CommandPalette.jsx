import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useNavigate } from "react-router";
import {
  Search,
  X,
  UserCheck,
  FileSpreadsheet,
  Truck,
  TrendingUp,
  Receipt,
  FileText,
  Users,
  Settings,
  ArrowRight,
  Briefcase,
  Contact,
  LayoutDashboard,
  Loader2,
} from "lucide-react";
import { useGetLeadsQuery } from "../../../../store/apiSlices/leadsApiSlice";
import { useGetQuotesQuery } from "../../../../store/apiSlices/quotesApiSlice";
import { useGetJobsQuery } from "../../../../store/apiSlices/jobsApiSlice";
import { useGetInvoicesQuery } from "../../../../store/apiSlices/invoicesApiSlice";

// Quick navigation pages with relevant specific icons
const NAV_ITEMS = [
  { title: "Operations Dashboard", category: "Navigation", path: "/", icon: LayoutDashboard },
  { title: "Inquiries & Leads", category: "Navigation", path: "/leads", icon: UserCheck },
  { title: "Customers Directory", category: "Navigation", path: "/customers", icon: Contact },
  { title: "Contact & Support", category: "Navigation", path: "/support", icon: UserCheck },
  { title: "Quotations & Estimates", category: "Navigation", path: "/quotes", icon: FileSpreadsheet },
  { title: "Active Jobs & Dispatch", category: "Navigation", path: "/jobs", icon: Briefcase },
  { title: "Fleet Management", category: "Navigation", path: "/fleet", icon: Truck },
  { title: "Crew & Team", category: "Navigation", path: "/team", icon: Users },
  { title: "Revenue & Finance", category: "Navigation", path: "/finance", icon: TrendingUp },
  { title: "Tax Invoices & Billing", category: "Navigation", path: "/invoices", icon: Receipt },
  { title: "Highway Bilties (LR)", category: "Navigation", path: "/bilties", icon: FileText },
  { title: "System Settings", category: "Navigation", path: "/settings", icon: Settings },
];

// Quick action shortcuts with relevant document/billing icons instead of generic plus
const ACTION_ITEMS = [
  { title: "Create New Quotation", category: "Quick Action", path: "/quotes/new", icon: FileSpreadsheet },
  { title: "Generate Tax Invoice", category: "Quick Action", path: "/invoices/new", icon: Receipt },
  { title: "New Consignment Note (Bilty)", category: "Quick Action", path: "/bilties/new", icon: FileText },
];

const CommandPalette = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const handleClose = useCallback(() => {
    setQuery("");
    setSelectedIndex(0);
    onClose();
  }, [onClose]);

  // Prefetch data for instant searching
  const { data: leads = [], isLoading: leadsLoading } = useGetLeadsQuery({}, { skip: !isOpen });
  const { data: quotes = [], isLoading: quotesLoading } = useGetQuotesQuery({}, { skip: !isOpen });
  const { data: jobs = [], isLoading: jobsLoading } = useGetJobsQuery({}, { skip: !isOpen });
  const { data: invoices = [], isLoading: invoicesLoading } = useGetInvoicesQuery({}, { skip: !isOpen });
  const isDataLoading = leadsLoading || quotesLoading || jobsLoading || invoicesLoading;

  useEffect(() => {
    if (!isOpen) return undefined;
    const timer = setTimeout(() => inputRef.current?.focus(), 50);
    return () => clearTimeout(timer);
  }, [isOpen]);

  // Search filtered results
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return [...ACTION_ITEMS, ...NAV_ITEMS.slice(0, 4)];
    }

    const results = [];

    // Search Quick Actions
    ACTION_ITEMS.forEach((a) => {
      if (a.title.toLowerCase().includes(q)) {
        results.push(a);
      }
    });

    // Search Leads
    leads.forEach((l) => {
      const match =
        (l.name && l.name.toLowerCase().includes(q)) ||
        (l.phone && l.phone.includes(q)) ||
        (l.movingFrom && l.movingFrom.toLowerCase().includes(q)) ||
        (l.movingTo && l.movingTo.toLowerCase().includes(q));
      if (match) {
        results.push({
          id: `lead-${l.id}`,
          title: l.name,
          subtitle: `Lead #${l.id} • +91 ${l.phone} (${l.movingFrom || "Local"} → ${l.movingTo || "Local"})`,
          category: "Leads",
          path: `/leads/${l.id}`,
          icon: UserCheck,
        });
      }
    });

    // Search Quotes
    quotes.forEach((item) => {
      const match =
        (item.quoteNumber && item.quoteNumber.toLowerCase().includes(q)) ||
        (item.customerName && item.customerName.toLowerCase().includes(q)) ||
        (item.customerPhone && item.customerPhone.includes(q));
      if (match) {
        results.push({
          id: `quote-${item.id}`,
          title: item.customerName,
          subtitle: `Quote #${item.quoteNumber || item.id} • ₹${(Number(item.totalAmount) || 0).toLocaleString("en-IN")}`,
          category: "Quotations",
          path: `/quotes/${item.id}`,
          icon: FileSpreadsheet,
        });
      }
    });

    // Search Jobs
    jobs.forEach((j) => {
      const match =
        (j.jobNumber && j.jobNumber.toLowerCase().includes(q)) ||
        (j.customerName && j.customerName.toLowerCase().includes(q)) ||
        (j.customerPhone && j.customerPhone.includes(q));
      if (match) {
        results.push({
          id: `job-${j.id}`,
          title: j.customerName,
          subtitle: `Job #${j.jobNumber || j.id} • Status: ${j.status}`,
          category: "Jobs",
          path: `/jobs/${j.id}`,
          icon: Briefcase,
        });
      }
    });

    // Search Invoices
    invoices.forEach((inv) => {
      const match =
        (inv.invoiceNumber && inv.invoiceNumber.toLowerCase().includes(q)) ||
        (inv.customerName && inv.customerName.toLowerCase().includes(q)) ||
        (inv.customerPhone && inv.customerPhone.includes(q));
      if (match) {
        const invoiceAmount = Number(inv.totalAmount ?? inv.grandTotal) || 0;
        results.push({
          id: `inv-${inv.id}`,
          title: inv.customerName,
          subtitle: `Invoice #${inv.invoiceNumber || inv.id} • ₹${invoiceAmount.toLocaleString("en-IN")}`,
          category: "Invoices",
          path: `/invoices/${inv.id}`,
          icon: Receipt,
        });
      }
    });

    // Search Navigation
    NAV_ITEMS.forEach((n) => {
      if (n.title.toLowerCase().includes(q)) {
        results.push(n);
      }
    });

    return results.slice(0, 8);
  }, [query, leads, quotes, jobs, invoices]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (!isOpen) return;

      if (e.key === "Escape") {
        e.preventDefault();
        handleClose();
      } else if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % Math.max(1, searchResults.length));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + searchResults.length) % Math.max(1, searchResults.length));
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (searchResults[selectedIndex]) {
          navigate(searchResults[selectedIndex].path);
          handleClose();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, searchResults, selectedIndex, navigate, handleClose]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Quick command palette"
      className="fixed inset-0 z-[80] bg-slate-900/60 backdrop-blur-xs flex items-start justify-center p-3 sm:p-6 sm:pt-20 animate-in fade-in duration-150"
    >
      <div
        className="fixed inset-0"
        onClick={handleClose}
        aria-hidden="true"
      />

      <div className="relative bg-white dark:bg-slate-900 w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-150">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3.5 border-b border-slate-100 dark:border-slate-800 gap-3">
          {isDataLoading ? (
            <Loader2 className="w-5 h-5 text-brand-600 dark:text-brand-300 animate-spin shrink-0" />
          ) : (
            <Search className="w-5 h-5 text-slate-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search leads, quotes, jobs, invoices, or type a page..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                setSelectedIndex(0);
                inputRef.current?.focus();
              }}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <span className="hidden sm:inline-flex text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md border border-slate-200 dark:border-slate-700">
            ESC to close
          </span>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {searchResults.length === 0 ? (
            <div className="py-12 text-center text-slate-400 space-y-2">
              {isDataLoading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-brand-600 dark:text-brand-300 mx-auto" />
                  <p className="text-sm font-medium">Searching records...</p>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium">No results found for "{query}"</p>
                  <p className="text-xs text-slate-400">Try searching by customer name, phone number, or job reference</p>
                </>
              )}
            </div>
          ) : (
            searchResults.map((item, idx) => {
              const Icon = item.icon || ArrowRight;
              const isSelected = idx === selectedIndex;
              return (
                <div
                  key={item.id || item.path}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  onClick={() => {
                    navigate(item.path);
                    handleClose();
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-xl cursor-pointer transition-all ${
                    isSelected ? "bg-brand-50 dark:bg-brand-950 text-brand-900 dark:text-brand-300 font-medium" : "hover:bg-slate-50 dark:hover:bg-slate-950 text-slate-700 dark:text-slate-200"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        isSelected ? "bg-brand-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-semibold truncate leading-snug">
                        {item.title}
                      </div>
                      {item.subtitle && (
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md shrink-0 ml-2 ${
                      isSelected
                        ? "bg-brand-200/60 dark:bg-brand-950/60 text-brand-800 dark:text-brand-300"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    {item.category}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Footer shortcuts */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
          <div className="flex items-center gap-2">
            <span>↑↓ Navigate</span>
            <span>•</span>
            <span>↵ Select</span>
            <span>•</span>
            <span>ESC Close</span>
          </div>
          <div className="flex items-center font-medium text-slate-400">
            <span>Instant Search</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CommandPalette;
