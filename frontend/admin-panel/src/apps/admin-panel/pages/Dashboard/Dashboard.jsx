import { useMemo, useState } from "react";
import { Link } from "react-router";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  CreditCard,
  FileSpreadsheet,
  FileText,
  Headphones,
  Inbox,
  IndianRupee,
  LayoutDashboard,
  MapPin,
  Phone,
  Plus,
  Receipt,
  RotateCcw,
  Truck,
  Users,
} from "lucide-react";
import { useGetLeadsQuery } from "../../../../store/apiSlices/leadsApiSlice";
import { useGetQuotesQuery } from "../../../../store/apiSlices/quotesApiSlice";
import { useGetJobsQuery } from "../../../../store/apiSlices/jobsApiSlice";
import { useGetInvoicesQuery } from "../../../../store/apiSlices/invoicesApiSlice";
import { useGetSupportQuery } from "../../../../store/apiSlices/supportApiSlice";
import { useGetPendingPayrollQuery } from "../../../../store/apiSlices/financeApiSlice";
import { KpiGridSkeleton } from "../../shared/components/Skeleton";
import NumberFlow from "../../shared/components/NumberFlow";
import { toast } from "../../shared/utils/toast";

const formatCurrency = (val) =>
  `₹${Math.round(Number(val) || 0).toLocaleString("en-IN")}`;

const formatShortDate = (dateStr) => {
  if (!dateStr) return "TBD";
  const normalized =
    typeof dateStr === "string" && !dateStr.includes("T") && dateStr.includes(" ")
      ? `${dateStr.replace(" ", "T")}Z`
      : dateStr;
  const parsed = new Date(normalized);
  if (Number.isNaN(parsed.getTime())) return String(dateStr);
  return parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
};

const JOB_STATUS_STYLES = {
  scheduled:
    "bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
  packing:
    "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  in_transit:
    "bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
  delivered:
    "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  completed:
    "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
};

const Dashboard = () => {
  const {
    data: leads = [],
    isLoading: leadsLoading,
    refetch: refetchLeads,
  } = useGetLeadsQuery("all");
  const {
    data: quotes = [],
    isLoading: quotesLoading,
    refetch: refetchQuotes,
  } = useGetQuotesQuery();
  const {
    data: jobs = [],
    isLoading: jobsLoading,
    refetch: refetchJobs,
  } = useGetJobsQuery({});
  const {
    data: invoices = [],
    isLoading: invoicesLoading,
    refetch: refetchInvoices,
  } = useGetInvoicesQuery();
  const {
    data: supportMessages = [],
    isLoading: supportLoading,
    refetch: refetchSupport,
  } = useGetSupportQuery();
  const {
    data: pendingPayroll = [],
    refetch: refetchPayroll,
  } = useGetPendingPayrollQuery();

  const [isSyncing, setIsSyncing] = useState(false);
  const [mobileTab, setMobileTab] = useState("moves");

  const isInitialLoading =
    leadsLoading && quotesLoading && jobsLoading && invoicesLoading && supportLoading;

  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await Promise.all([
        refetchLeads(),
        refetchQuotes(),
        refetchJobs(),
        refetchInvoices(),
        refetchSupport(),
        refetchPayroll(),
        new Promise((resolve) => setTimeout(resolve, 450)),
      ]);
      toast.success("Dashboard synced with latest records.");
    } catch {
      toast.error("Some dashboard panels could not refresh.");
    } finally {
      setIsSyncing(false);
    }
  };

  const todayLabel = useMemo(
    () =>
      new Date().toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }),
    []
  );

  const metrics = useMemo(() => {
    const activeLeads = leads.filter((l) => !l.deletedAt);
    const newLeads = activeLeads.filter((l) => l.status === "new");
    const unworkedLeads = activeLeads
      .filter((l) => l.status === "new" || l.status === "contacted")
      .slice(0, 5);

    const activeJobs = jobs
      .filter((j) => ["scheduled", "packing", "in_transit"].includes(j.status))
      .sort((a, b) =>
        String(a.scheduledDate || "9999").localeCompare(String(b.scheduledDate || "9999"))
      );

    const unpaidInvoices = invoices.filter((inv) => inv.paymentStatus !== "paid");
    const pendingCollections = unpaidInvoices.reduce((sum, inv) => {
      const total = Number(inv.totalAmount ?? inv.grandTotal) || 0;
      const paid = Number(inv.amountPaid) || 0;
      return sum + Math.max(0, total - paid);
    }, 0);

    const allPendingQuotes = quotes.filter((q) => q.status === "draft" || q.status === "sent");
    const pendingQuotes = allPendingQuotes.slice(0, 4);

    const openSupport = supportMessages.filter(
      (m) => m.status !== "resolved" && m.status !== "closed"
    );

    const pendingPayrollTotal = pendingPayroll.reduce(
      (sum, item) => sum + (Number(item.balanceOwed) || 0),
      0
    );

    return {
      totalLeads: activeLeads.length,
      newLeadsCount: newLeads.length,
      unworkedLeads,
      activeJobs,
      activeJobsCount: activeJobs.length,
      inTransitCount: activeJobs.filter((j) => j.status === "in_transit").length,
      unpaidInvoicesCount: unpaidInvoices.length,
      pendingCollections,
      pendingQuotes,
      pendingQuotesCount: allPendingQuotes.length,
      openSupportCount: openSupport.length,
      pendingPayrollCount: pendingPayroll.length,
      pendingPayrollTotal,
    };
  }, [leads, quotes, jobs, invoices, supportMessages, pendingPayroll]);

  const attentionItems = useMemo(() => {
    const items = [];
    if (metrics.newLeadsCount > 0) {
      items.push({
        id: "new-leads",
        to: "/leads",
        icon: Inbox,
        tone: "text-brand-600 dark:text-brand-300 bg-brand-50 dark:bg-brand-950",
        title: `${metrics.newLeadsCount} new ${metrics.newLeadsCount === 1 ? "lead" : "leads"} awaiting first call`,
        subtitle: "Respond quickly to improve quote conversion",
      });
    }
    if (metrics.unpaidInvoicesCount > 0) {
      items.push({
        id: "unpaid-invoices",
        to: "/invoices",
        icon: Receipt,
        tone: "text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-950",
        title: `${metrics.unpaidInvoicesCount} unpaid ${metrics.unpaidInvoicesCount === 1 ? "invoice" : "invoices"} (${formatCurrency(metrics.pendingCollections)})`,
        subtitle: "Follow up on pending customer balances",
      });
    }
    if (metrics.pendingPayrollCount > 0) {
      items.push({
        id: "pending-payroll",
        to: "/finance",
        icon: CreditCard,
        tone: "text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-950",
        title: `${metrics.pendingPayrollCount} unsettled crew ${metrics.pendingPayrollCount === 1 ? "payout" : "payouts"} (${formatCurrency(metrics.pendingPayrollTotal)})`,
        subtitle: "Review and clear wages from Finance",
      });
    }
    if (metrics.openSupportCount > 0) {
      items.push({
        id: "open-support",
        to: "/support",
        icon: Headphones,
        tone: "text-rose-600 dark:text-rose-300 bg-rose-50 dark:bg-rose-950",
        title: `${metrics.openSupportCount} open support ${metrics.openSupportCount === 1 ? "ticket" : "tickets"}`,
        subtitle: "Customer messages or complaints needing follow-up",
      });
    }
    return items;
  }, [metrics]);

  const quickActions = [
    {
      to: "/quotes/new",
      label: "New Quote",
      desktopLabel: "Create Quotation",
      icon: FileSpreadsheet,
      tone: "text-brand-600 dark:text-brand-300 bg-brand-50 dark:bg-brand-950",
    },
    {
      to: "/invoices/new",
      label: "Invoice",
      desktopLabel: "Generate Invoice",
      icon: Receipt,
      tone: "text-emerald-600 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950",
    },
    {
      to: "/bilties/new",
      label: "Bilty (LR)",
      desktopLabel: "New Bilty (LR)",
      icon: FileText,
      tone: "text-amber-600 dark:text-amber-300 bg-amber-50 dark:bg-amber-950",
    },
    {
      to: "/customers",
      label: "Customers",
      desktopLabel: "Customers Directory",
      icon: Users,
      tone: "text-purple-600 dark:text-purple-300 bg-purple-50 dark:bg-purple-950",
    },
  ];

  const mobileTabs = [
    { id: "moves", label: "Moves", count: metrics.activeJobsCount },
    { id: "leads", label: "Leads", count: metrics.unworkedLeads.length },
    { id: "alerts", label: "Alerts", count: attentionItems.length },
    { id: "quotes", label: "Quotes", count: metrics.pendingQuotesCount },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 pb-6 sm:pb-8">
      {/* Compact Native-Style Header */}
      <div className="flex items-center justify-between gap-2.5">
        <div className="min-w-0">
          <h1 className="hidden md:flex text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight items-center gap-2">
            <LayoutDashboard className="w-6 h-6 text-brand-600 dark:text-brand-300 shrink-0" />
            <span>Operations Dashboard</span>
          </h1>
          <p className="text-xs sm:text-sm font-medium md:font-normal text-slate-500 dark:text-slate-400 md:mt-0.5 truncate">
            {todayLabel}
            <span className="hidden sm:inline"> · Live enquiries, dispatches, and billing</span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleSync}
            disabled={isSyncing}
            aria-label="Refresh dashboard"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] min-w-[40px] sm:px-3.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.97] transition-all cursor-pointer touch-manipulation disabled:opacity-60"
          >
            <RotateCcw className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">{isSyncing ? "Syncing..." : "Refresh"}</span>
          </button>
          <Link
            to="/quotes/new"
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white shadow-xs active:scale-[0.97] transition-all touch-manipulation"
          >
            <Plus className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
            <span>New Quote</span>
          </Link>
        </div>
      </div>

      {/* KPI Summary Grid (2x2 compact tiles on mobile, 4-up on desktop) */}
      {isInitialLoading ? (
        <KpiGridSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
          <Link
            to="/leads"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-3.5 sm:p-5 shadow-2xs hover:border-brand-300 dark:hover:border-brand-700 active:scale-[0.98] transition-all touch-manipulation select-none min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                New Leads
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-300 flex items-center justify-center shrink-0">
                <Inbox className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 mt-1.5 sm:mt-2 font-mono tabular-nums">
              <NumberFlow value={metrics.newLeadsCount} />
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 truncate">
              {metrics.totalLeads} active total
            </p>
          </Link>

          <Link
            to="/jobs"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-3.5 sm:p-5 shadow-2xs hover:border-brand-300 dark:hover:border-brand-700 active:scale-[0.98] transition-all touch-manipulation select-none min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                Active Moves
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-300 flex items-center justify-center shrink-0">
                <Truck className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 mt-1.5 sm:mt-2 font-mono tabular-nums">
              <NumberFlow value={metrics.activeJobsCount} />
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 truncate">
              {metrics.inTransitCount} in transit
            </p>
          </Link>

          <Link
            to="/invoices"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-3.5 sm:p-5 shadow-2xs hover:border-brand-300 dark:hover:border-brand-700 active:scale-[0.98] transition-all touch-manipulation select-none min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                Pending Dues
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-300 flex items-center justify-center shrink-0">
                <IndianRupee className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p
              title={formatCurrency(metrics.pendingCollections)}
              className="text-xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 mt-1.5 sm:mt-2 font-mono tabular-nums truncate"
            >
              <span className="sm:hidden">
                <NumberFlow value={metrics.pendingCollections} prefix="₹" compact />
              </span>
              <span className="hidden sm:inline">
                <NumberFlow value={metrics.pendingCollections} prefix="₹" />
              </span>
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 truncate">
              {metrics.unpaidInvoicesCount} unpaid {metrics.unpaidInvoicesCount === 1 ? "bill" : "bills"}
            </p>
          </Link>

          <Link
            to="/support"
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-3.5 sm:p-5 shadow-2xs hover:border-brand-300 dark:hover:border-brand-700 active:scale-[0.98] transition-all touch-manipulation select-none min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400 truncate">
                Open Support
              </span>
              <span className="w-7 h-7 sm:w-8 sm:h-8 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                <Headphones className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100 mt-1.5 sm:mt-2 font-mono tabular-nums">
              <NumberFlow value={metrics.openSupportCount} />
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 sm:mt-1 truncate">
              {metrics.pendingQuotesCount} open {metrics.pendingQuotesCount === 1 ? "quote" : "quotes"}
            </p>
          </Link>
        </div>
      )}

      {/* Quick Actions: Horizontal snap rail on phones, 4-col grid on tablet/desktop */}
      <div className="flex gap-2.5 overflow-x-auto no-scrollbar snap-x snap-mandatory -mx-3 px-3 pb-0.5 sm:mx-0 sm:px-0 sm:grid sm:grid-cols-4">
        {quickActions.map((shortcut) => {
          const Icon = shortcut.icon;
          return (
            <Link
              key={shortcut.to}
              to={shortcut.to}
              className="snap-start shrink-0 min-w-[132px] sm:min-w-0 flex items-center gap-2.5 px-3 py-2.5 sm:p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 hover:border-brand-300 dark:hover:border-brand-700 active:scale-[0.97] shadow-2xs transition-all touch-manipulation select-none group"
            >
              <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${shortcut.tone}`}>
                <Icon className="w-4 h-4" />
              </span>
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 group-hover:text-brand-600 dark:group-hover:text-brand-300 truncate">
                <span className="sm:hidden">{shortcut.label}</span>
                <span className="hidden sm:inline">{shortcut.desktopLabel}</span>
              </span>
            </Link>
          );
        })}
      </div>

      {/* Native Segmented Control on Mobile / Tablet (< lg) */}
      <div
        role="tablist"
        aria-label="Dashboard sections"
        className="lg:hidden grid grid-cols-4 gap-1 p-1 rounded-2xl bg-slate-200/70 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700/70"
      >
        {mobileTabs.map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setMobileTab(tab.id)}
              className={`min-h-[38px] px-1.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer touch-manipulation select-none ${
                active
                  ? "bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-300 shadow-xs"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <span className="truncate">{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={`text-[10px] font-mono font-bold px-1.5 py-0.2 rounded-full ${
                    active
                      ? "bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-300"
                      : "bg-slate-300/70 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Operational Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Upcoming & Active Moves */}
        <section
          className={`${
            mobileTab === "moves" ? "block" : "hidden"
          } lg:block lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-4 sm:p-5 shadow-2xs space-y-3.5 sm:space-y-4`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Truck className="w-4 h-4 text-brand-600 dark:text-brand-300" />
              <span>Active & Upcoming Moves</span>
            </h2>
            <Link
              to="/jobs"
              className="text-xs font-semibold text-brand-600 dark:text-brand-300 hover:underline inline-flex items-center gap-1 py-1"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {jobsLoading ? (
            <div className="space-y-2.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              ))}
            </div>
          ) : metrics.activeJobs.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
              <Truck className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No active moves scheduled</p>
              <p className="text-[11px] text-slate-400">Convert an approved quotation to schedule a move.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {metrics.activeJobs.slice(0, 5).map((job) => (
                <Link
                  key={job.id}
                  to={`/jobs/${job.id}`}
                  className="flex items-center gap-2.5 p-3.5 rounded-xl bg-slate-50/70 dark:bg-slate-950/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 active:scale-[0.99] border border-slate-200/70 dark:border-slate-800 transition-all touch-manipulation"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        <span className="font-mono text-xs font-bold text-brand-600 dark:text-brand-300 shrink-0">
                          {job.jobNumber || `JOB-${job.id}`}
                        </span>
                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                          {job.customerName || "Customer"}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border shrink-0 ${
                          JOB_STATUS_STYLES[job.status] ||
                          "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        {(job.status || "scheduled").replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-1.5 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">
                        {job.movingFrom || "Origin"} → {job.movingTo || "Destination"}
                      </span>
                    </p>
                    <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {formatShortDate(job.scheduledDate)}
                      </span>
                      {job.scheduledTime && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {job.scheduledTime}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 lg:hidden" />
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Latest Unworked Leads */}
        <section
          className={`${
            mobileTab === "leads" ? "block" : "hidden"
          } lg:block lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-4 sm:p-5 shadow-2xs space-y-3.5 sm:space-y-4`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Inbox className="w-4 h-4 text-brand-600 dark:text-brand-300" />
              <span>Recent Enquiries</span>
            </h2>
            <Link
              to="/leads"
              className="text-xs font-semibold text-brand-600 dark:text-brand-300 hover:underline inline-flex items-center gap-1 py-1"
            >
              <span>All leads</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {leadsLoading ? (
            <div className="space-y-2.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="h-16 rounded-xl bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              ))}
            </div>
          ) : metrics.unworkedLeads.length === 0 ? (
            <div className="py-10 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">All enquiries followed up</p>
              <p className="text-[11px] text-slate-400">New website and manual leads will appear here.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {metrics.unworkedLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="flex items-center gap-2 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-950/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 border border-slate-200/70 dark:border-slate-800 transition-colors"
                >
                  <Link
                    to={`/leads/${lead.id}`}
                    className="min-w-0 flex-1 active:opacity-80 touch-manipulation"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {lead.name || `Lead #${lead.id}`}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full shrink-0 ${
                          lead.status === "new"
                            ? "bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300"
                            : "bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        }`}
                      >
                        {lead.status || "new"}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 truncate">
                      {lead.movingFrom || "Local"} → {lead.movingTo || "Local"}
                    </p>
                    <div className="flex items-center justify-between gap-2 mt-1 text-[11px] text-slate-400">
                      <span className="font-mono truncate">{lead.phone || "—"}</span>
                      <span className="shrink-0">{formatShortDate(lead.createdAt)}</span>
                    </div>
                  </Link>
                  {lead.phone && (
                    <a
                      href={`tel:${lead.phone}`}
                      aria-label={`Call ${lead.name || "customer"}`}
                      className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900 active:scale-95 flex items-center justify-center shrink-0 transition-all touch-manipulation"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Bottom 2-Column Actionable Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Attention Needed */}
        <section
          className={`${
            mobileTab === "alerts" ? "block" : "hidden"
          } lg:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-4 sm:p-5 shadow-2xs space-y-3.5`}
        >
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <AlertCircle className="w-4 h-4 text-amber-500" />
            <span>Needs Attention</span>
          </h2>

          {attentionItems.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-emerald-200 dark:border-emerald-900 rounded-xl space-y-1.5">
              <CheckCircle2 className="w-6 h-6 text-emerald-500 mx-auto" />
              <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                Everything is up to date
              </p>
              <p className="text-[11px] text-slate-400">
                No urgent leads, unpaid balances, payroll dues, or open tickets.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {attentionItems.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    to={item.to}
                    className="flex items-center gap-3 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-950/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 active:scale-[0.99] border border-slate-200/70 dark:border-slate-800 transition-all touch-manipulation"
                  >
                    <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.tone}`}>
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {item.subtitle}
                      </p>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        {/* Open Quotations */}
        <section
          className={`${
            mobileTab === "quotes" ? "block" : "hidden"
          } lg:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-4 sm:p-5 shadow-2xs space-y-3.5`}
        >
          <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-brand-600 dark:text-brand-300" />
              <span>Pending Quotations</span>
            </h2>
            <Link
              to="/quotes"
              className="text-xs font-semibold text-brand-600 dark:text-brand-300 hover:underline inline-flex items-center gap-1 py-1"
            >
              <span>All quotes</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {quotesLoading ? (
            <div className="space-y-2.5">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="h-14 rounded-xl bg-slate-100 dark:bg-slate-800/70 animate-pulse" />
              ))}
            </div>
          ) : metrics.pendingQuotes.length === 0 ? (
            <div className="py-8 text-center border border-dashed border-slate-200 dark:border-slate-700 rounded-xl space-y-1.5">
              <FileSpreadsheet className="w-6 h-6 text-slate-300 dark:text-slate-600 mx-auto" />
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">No pending quotations</p>
              <p className="text-[11px] text-slate-400">Draft and sent estimates awaiting approval show up here.</p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {metrics.pendingQuotes.map((quote) => (
                <Link
                  key={quote.id}
                  to={`/quotes/${quote.id}`}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50/70 dark:bg-slate-950/70 hover:bg-slate-100/80 dark:hover:bg-slate-800/70 active:scale-[0.99] border border-slate-200/70 dark:border-slate-800 transition-all touch-manipulation"
                >
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                      {quote.customerName || "Customer"}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                      {quote.quoteNumber || `QT-${quote.id}`} · {quote.status || "draft"}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono tabular-nums text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                      {formatCurrency(quote.totalAmount)}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-400 lg:hidden" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default Dashboard;
