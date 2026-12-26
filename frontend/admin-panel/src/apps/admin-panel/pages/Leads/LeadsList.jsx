import LeadDeleteButton from "./LeadDeleteButton";
import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import {
  Phone,
  MessageSquare,
  Plus,
  Search,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  Filter,
  CheckCircle,
  FileSpreadsheet,
  X,
  User,
  Truck,
  RotateCcw,
  Copy,
  Check,
  TrendingUp,
  AlertCircle,
  Sparkles,
  Loader2,
  Mail,
  Download,
} from "lucide-react";
import {
  useGetLeadsQuery,
  useCreateManualLeadMutation,
  useUpdateLeadMutation,
} from "../../../../store/apiSlices/leadsApiSlice";
import { useGetQuotesQuery } from "../../../../store/apiSlices/quotesApiSlice";
import { useGetSettingsQuery } from "../../../../store/apiSlices/settingsApiSlice";
import { FormField } from "../../../../components/FormField";
import { CardGridSkeleton } from "../../shared/components/Skeleton";
import { exportToCsv } from "../../shared/utils/csvExport";
import { Select } from "../../shared/components/Select";
import NumberFlow from "../../shared/components/NumberFlow";
import { getErrorMessage, toast } from "../../shared/utils/toast";
import { normalizeWhatsAppDigits } from "../../shared/utils/phone";

const LeadsList = () => {
  const [statusFilter, setStatusFilter] = useState("all");
  const { data: leads = [], isLoading, isFetching, refetch: fetchLeads } =
    useGetLeadsQuery(statusFilter);
  const { data: quotes = [], refetch: fetchQuotes } = useGetQuotesQuery();
  const [isSyncing, setIsSyncing] = useState(false);

  const quoteByLeadId = React.useMemo(() => {
    const map = {};
    for (const q of quotes) {
      if (q.leadId) {
        map[q.leadId] = q;
      }
    }
    return map;
  }, [quotes]);

  const findQuoteForLead = lead => quoteByLeadId[lead.id] || null;

  const handleSync = async () => {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      await Promise.all([
        fetchLeads(),
        fetchQuotes(),
        new Promise((resolve) => setTimeout(resolve, 750)),
      ]);
    } finally {
      setIsSyncing(false);
    }
  };

  const { data: dbSettings } = useGetSettingsQuery();
  const companyName = dbSettings?.name || "Om Rudra Packers and Movers";
  const [createManualLead, { isLoading: creatingLead }] = useCreateManualLeadMutation();
  const [updateLead] = useUpdateLeadMutation();

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedLead, setSelectedLead] = useState(null);

  const formatLeadDate = (dateStr) => {
    if (!dateStr || dateStr === "CURRENT_TIMESTAMP" || dateStr === "null" || dateStr === "undefined") {
      return "-";
    }
    try {
      const s = dateStr.includes("T") ? dateStr : dateStr.replace(" ", "T") + "Z";
      const d = new Date(s);
      return isNaN(d.getTime())
        ? (dateStr.length > 20 ? "-" : dateStr)
        : d.toLocaleDateString("en-IN", {
            month: "short",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
          });
    } catch {
      return "-";
    }
  };
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [copiedPhoneId, setCopiedPhoneId] = useState(null);

  // New Lead Form state
  const [newLeadForm, setNewLeadForm] = useState({
    name: "",
    phone: "",
    email: "",
    movingFrom: "",
    movingTo: "",
    moveType: "Within City",
    service: "Home Shifting",
    timeline: "Within a week",
    notes: "",
  });
  const [leadErrors, setLeadErrors] = useState({});
  const [leadSubmitError, setLeadSubmitError] = useState("");

  const navigate = useNavigate();

  const handleUpdateStatus = async (leadId, newStatus) => {
    try {
      await updateLead({ id: leadId, status: newStatus }).unwrap();
      if (selectedLead && selectedLead.id === leadId) {
        setSelectedLead((prev) => ({ ...prev, status: newStatus }));
      }
      toast.success(`Lead status updated to ${newStatus.replaceAll("_", " ")}.`);
    } catch (err) {
      toast.error("Failed to update status: " + getErrorMessage(err));
    }
  };

  const handleSaveNotes = async (leadId, notes) => {
    try {
      await updateLead({ id: leadId, notes }).unwrap();
      toast.success("Notes saved.");
    } catch (err) {
      toast.error("Failed to save notes: " + getErrorMessage(err));
    }
  };

  const validateLeadForm = () => {
    const errs = {};
    if (!newLeadForm.name.trim()) errs.name = "Customer name is required";
    if (!newLeadForm.phone.trim()) {
      errs.phone = "Phone number is required";
    } else if (!/^\d{10}$/.test(newLeadForm.phone.trim())) {
      errs.phone = "Enter a valid 10-digit mobile number";
    }
    if (!newLeadForm.movingFrom.trim()) errs.movingFrom = "Moving from address is required";
    if (!newLeadForm.movingTo.trim()) errs.movingTo = "Moving to address is required";
    setLeadErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleCreateLead = async (e) => {
    e.preventDefault();
    setLeadSubmitError("");
    if (!validateLeadForm()) return;

    try {
      await createManualLead(newLeadForm).unwrap();
      setIsAddModalOpen(false);
      setNewLeadForm({
        name: "",
        phone: "",
        email: "",
        movingFrom: "",
        movingTo: "",
        moveType: "Within City",
        service: "Home Shifting",
        timeline: "Within a week",
        notes: "",
      });
      setLeadErrors({});
    } catch (err) {
      setLeadSubmitError(err.data?.error || err.message || "Failed to create lead");
    }
  };

  const copyToClipboard = (phone, id) => {
    navigator.clipboard.writeText(phone);
    setCopiedPhoneId(id);
    setTimeout(() => setCopiedPhoneId(null), 2000);
  };

  const filteredLeads = leads.filter((l) => {
    const q = searchQuery.toLowerCase();
    return (
      (l.name && l.name.toLowerCase().includes(q)) ||
      (l.phone && l.phone.includes(q)) ||
      (l.email && l.email.toLowerCase().includes(q)) ||
      (l.movingFrom && l.movingFrom.toLowerCase().includes(q)) ||
      (l.movingTo && l.movingTo.toLowerCase().includes(q))
    );
  });

  const { data: activeLeads = [] } = useGetLeadsQuery("all");
  // KPI Calculations
  const totalLeads = activeLeads.length;
  const newLeadsCount = activeLeads.filter((l) => l.status === "new").length;
  const contactedCount = activeLeads.filter((l) => l.status === "contacted").length;
  const convertedCount = activeLeads.filter((l) => l.status === "converted").length;

  const getStatusBadge = (status) => {
    switch (status) {
      case "new":
        return (
          <span className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 text-[11px] font-bold px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
            New Lead
          </span>
        );
      case "contacted":
        return (
          <span className="inline-flex items-center gap-1.5 bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80 text-[11px] font-bold px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Contacted
          </span>
        );
      case "converted":
        return (
          <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 text-[11px] font-bold px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Converted
          </span>
        );
      case "lost":
        return (
          <span className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-medium px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Lost
          </span>
        );
      default:
        return (
          <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-[11px] px-2.5 py-1 rounded-full">
            {status}
          </span>
        );
    }
  };

  const handleExportCSV = () => {
    const columns = [
      { header: "Lead ID", accessor: (l) => l.id },
      { header: "Customer Name", accessor: (l) => l.name || "" },
      { header: "Phone", accessor: (l) => l.phone || "" },
      { header: "Email", accessor: (l) => l.email || "" },
      { header: "Moving From", accessor: (l) => l.movingFrom || "" },
      { header: "Moving To", accessor: (l) => l.movingTo || "" },
      { header: "Move Type", accessor: (l) => l.moveType || "" },
      { header: "Service", accessor: (l) => l.service || "" },
      { header: "Timeline", accessor: (l) => l.timeline || "" },
      { header: "Status", accessor: (l) => l.status || "" },
      { header: "Notes", accessor: (l) => l.notes || "" },
      { header: "Created Date", accessor: (l) => l.createdAt || "" },
    ];
    exportToCsv("leads_export", columns, filteredLeads);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Action Row */}
      <div className="flex items-center justify-end gap-2 sm:gap-2.5">
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-1.5 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-950 text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 text-xs sm:text-sm font-semibold px-3 sm:px-3.5 py-2 sm:py-2.5 rounded-xl shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95"
          title="Export filtered leads to CSV"
        >
          <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span className="hidden sm:inline">Export CSV</span>
        </button>
        <button
          onClick={handleSync}
          disabled={isSyncing}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-950 text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300 border border-slate-200/80 dark:border-slate-700/80 shadow-2xs hover:shadow-xs transition-all cursor-pointer active:scale-95 disabled:opacity-70"
          title="Refresh & sync leads"
          aria-label="Refresh & sync leads"
        >
          <RotateCcw className={`w-4 h-4 ${isSyncing || isFetching ? "animate-spin text-brand-600 dark:text-brand-300" : ""}`} />
        </button>
        <button
          onClick={() => setIsAddModalOpen(true)}
          className="flex items-center gap-1.5 sm:gap-2 bg-brand-600 hover:bg-brand-700 text-white text-xs sm:text-sm font-semibold px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl shadow-xs shadow-brand-500/20 transition-all cursor-pointer active:scale-98"
        >
          <Plus className="w-4 h-4" />
          <span>Log Call Lead</span>
        </button>
      </div>

      {/* KPI Metric Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">Total Leads</span>
            <span className="p-1.5 sm:p-2 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-300 shrink-0">
              <User className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1 sm:mt-2 font-mono"><NumberFlow value={totalLeads} /></p>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">All channel inquiries</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">New Inquiries</span>
            <span className="p-1.5 sm:p-2 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-300 shrink-0">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-300 mt-1 sm:mt-2 font-mono"><NumberFlow value={newLeadsCount} /></p>
          <p className="text-[10px] sm:text-[11px] text-rose-500 font-medium mt-0.5 truncate">Needs follow-up</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">In Progress</span>
            <span className="p-1.5 sm:p-2 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-300 shrink-0">
              <Clock className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-300 mt-1 sm:mt-2 font-mono"><NumberFlow value={contactedCount} /></p>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">Quote discussed</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs hover:shadow-xs transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">Converted</span>
            <span className="p-1.5 sm:p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300 shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-300 mt-1 sm:mt-2 font-mono"><NumberFlow value={convertedCount} /></p>
          <p className="text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-300 font-medium mt-0.5 truncate">
            {totalLeads > 0 ? `${Math.round((convertedCount / totalLeads) * 100)}% conversion` : "Active deals"}
          </p>
        </div>
      </div>

      {/* Search & Status Filters */}
      <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer name, phone number, origin, or destination city..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-50/70 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 transition-all"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-0.5"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs with Dynamic Count Badges */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {[
            { id: "all", label: "All Leads", count: totalLeads },
            { id: "deleted", label: "Deleted" },
            { id: "new", label: "New", count: newLeadsCount },
            { id: "contacted", label: "Contacted", count: contactedCount },
            { id: "converted", label: "Converted", count: convertedCount },
            { id: "lost", label: "Lost", count: activeLeads.filter((l) => l.status === "lost").length },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                statusFilter === tab.id
                  ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                  : "bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-600 border-slate-200/70 dark:border-slate-700/70"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-medium ${
                    statusFilter === tab.id
                      ? "bg-white/20 dark:bg-slate-900/20 text-white"
                      : "bg-slate-200/70 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300"
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Leads Grid / Cards */}
      {isLoading || isFetching || isSyncing ? (
        <CardGridSkeleton count={6} />
      ) : filteredLeads.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-12 text-center space-y-3">
          <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
            <User className="w-7 h-7" />
          </div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100">No leads found</h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {searchQuery
              ? `No inquiries match "${searchQuery}". Try searching by another keyword.`
              : 'Submit a quote on the public website or click "Quick Call Lead" to log a customer inquiry.'}
          </p>
          <button
            onClick={() => setIsAddModalOpen(true)}
            className="inline-flex items-center gap-2 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-4 py-2 rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Customer Call</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredLeads.map((lead) => {
            const existingQuote = findQuoteForLead(lead);
            const isNew = lead.status === "new";
            const isImmediate =
              lead.timeline?.toLowerCase().includes("immediate") ||
              lead.timeline?.toLowerCase().includes("today");

            return (
              <div
                key={lead.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3 group ${
                  isNew
                    ? "border-rose-300 dark:border-rose-900/60 ring-1 ring-rose-500/20"
                    : "border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                <div>
                  {/* Row 1: Header (Lead ID, Date & Status) */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md shrink-0">
                        Lead #{lead.id}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                        {formatLeadDate(lead.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div>{getStatusBadge(lead.status)}</div>
                      <LeadDeleteButton lead={lead} iconOnly={true} />
                    </div>
                  </div>

                  {/* Row 2: Customer Name & Contact */}
                  <div className="mt-3">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/leads/${lead.id}`)}
                        className="text-left font-bold text-base text-slate-900 dark:text-slate-100 hover:text-brand-600 dark:hover:text-brand-300 transition-colors truncate cursor-pointer"
                        title={`View lead details for ${lead.name}`}
                      >
                        {lead.name}
                      </button>

                      {lead.customerId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/customers/${lead.customerId}`)}
                          title="View customer profile & booking history"
                          className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md transition-colors cursor-pointer shrink-0"
                        >
                          <span>History</span>
                          <ArrowRight className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </div>

                    {/* Phone & Email line */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="font-mono font-medium">{lead.phone}</span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(lead.phone, `phone-${lead.id}`)}
                          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer transition-colors"
                          title="Copy phone number"
                        >
                          {copiedPhoneId === `phone-${lead.id}` ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      {lead.email && (
                        <div className="flex items-center gap-1 text-slate-400 min-w-0 max-w-[200px]">
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <a
                            href={`mailto:${lead.email}`}
                            className="text-xs text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-300 hover:underline truncate"
                            title={`Email ${lead.email}`}
                          >
                            <span className="truncate">{lead.email}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Unified Move Details Box */}
                  <div className="mt-3 bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-3 space-y-2.5">
                    {/* Route line */}
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 min-w-0">
                      <MapPin className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
                      <span className="truncate" title={lead.movingFrom}>{lead.movingFrom}</span>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate text-brand-700 dark:text-brand-300 font-bold" title={lead.movingTo}>{lead.movingTo}</span>
                    </div>

                    {/* Service, Move Type & Timeline pills from form */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200/70 dark:border-slate-700/70 font-medium text-slate-700 dark:text-slate-300">
                        📦 {lead.service || "Home Shifting"}
                      </span>
                      {lead.moveType && (
                        <span className="bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200/70 dark:border-slate-700/70 font-medium text-slate-700 dark:text-slate-300">
                          🚚 {lead.moveType}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded-md font-medium border ${
                          isImmediate
                            ? "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200/70 dark:border-rose-800/70"
                            : "bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70"
                        }`}
                      >
                        ⏱️ {lead.timeline || "Within a week"}
                      </span>
                    </div>

                    {/* Home / Move Size from form */}
                    {lead.notes && (
                      <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/60 text-xs flex items-baseline gap-1.5">
                        <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                          Move size:
                        </span>
                        <p className="line-clamp-2 leading-relaxed text-slate-800 dark:text-slate-200 font-medium min-w-0">
                          {lead.notes.replace(/^move\s*size\s*:\s*/i, "")}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Action Area: Clean & Decisive */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {/* Primary Decision Action Bar */}
                  {!lead.deletedAt && (
                    <div className="flex items-center gap-1.5">
                      <a
                        href={`tel:${lead.phone}`}
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-2 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70 rounded-xl text-xs font-semibold transition-colors shrink-0"
                        title={`Call ${lead.name}`}
                      >
                        <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        <span>Call</span>
                      </a>

                      <a
                        href={`https://wa.me/${normalizeWhatsAppDigits(lead.phone)}?text=${encodeURIComponent(
                          `Hello ${lead.name}, greetings from ${companyName}! We received your shifting inquiry for ${lead.movingFrom} to ${lead.movingTo}. How can we assist you with best rates today?`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center gap-1 px-2.5 py-2 bg-green-50 dark:bg-green-950/60 hover:bg-green-100 dark:hover:bg-green-900/60 text-green-700 dark:text-green-300 border border-green-200/70 dark:border-green-800/70 rounded-xl text-xs font-semibold transition-colors shrink-0"
                        title="Chat on WhatsApp"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                        <span>WhatsApp</span>
                      </a>

                      {existingQuote ? (
                        <button
                          type="button"
                          onClick={() => navigate(`/quotes/${existingQuote.id}`)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-2xs cursor-pointer min-w-0"
                          title={`Open Quotation #${existingQuote.quoteNumber || existingQuote.id}`}
                        >
                          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          <span className="truncate">
                            {existingQuote.totalAmount
                              ? `Quote ₹${Number(existingQuote.totalAmount).toLocaleString("en-IN")}`
                              : "View Quote"}
                          </span>
                          <ArrowRight className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            navigate(
                              `/quotes/new?leadId=${lead.id}&name=${encodeURIComponent(
                                lead.name
                              )}&phone=${encodeURIComponent(
                                lead.phone
                              )}&email=${encodeURIComponent(
                                lead.email || ""
                              )}&from=${encodeURIComponent(
                                lead.movingFrom
                              )}&to=${encodeURIComponent(lead.movingTo)}&service=${encodeURIComponent(
                                lead.service || ""
                              )}&moveType=${encodeURIComponent(
                                lead.moveType || ""
                              )}&timeline=${encodeURIComponent(lead.timeline || "")}`
                            );
                          }}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-2xs cursor-pointer min-w-0"
                          title="Generate quotation for this inquiry"
                        >
                          <Plus className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">Create Quote</span>
                          <ArrowRight className="w-3 h-3 text-brand-200 ml-auto shrink-0" />
                        </button>
                      )}
                    </div>
                  )}

                  {/* Pipeline Stage Bar & Details Link */}
                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/80 p-0.5 rounded-lg">
                      {["new", "contacted", "converted", "lost"].map((st) => (
                        <button
                          key={st}
                          disabled={!!lead.deletedAt}
                          onClick={() => handleUpdateStatus(lead.id, st)}
                          className={`px-2 py-0.5 rounded-md capitalize font-medium transition-all cursor-pointer ${
                            lead.status === st
                              ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs font-bold"
                              : "text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate(`/leads/${lead.id}`)}
                      className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-300 font-semibold cursor-pointer transition-colors"
                      title="View complete inquiry & documents"
                    >
                      <span>Details</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Add Manual Lead Modal (Full screen on mobile, elegant dialog on desktop) */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[70] bg-white dark:bg-slate-900 sm:bg-slate-900/60 sm:backdrop-blur-xs flex flex-col sm:items-center sm:justify-center sm:p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 w-full h-full sm:h-auto sm:max-h-[90vh] sm:max-w-lg sm:rounded-2xl flex flex-col sm:shadow-2xl sm:border sm:border-slate-200 dark:sm:border-slate-700 overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:p-5 border-b border-slate-100 dark:border-slate-800 shrink-0 bg-white dark:bg-slate-900">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                  Log Incoming Call / Walk-In Lead
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Capture customer details to track and generate estimate
                </p>
              </div>
              <button
                onClick={() => setIsAddModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateLead} className="flex-1 flex flex-col min-h-0 text-xs">
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
                {leadSubmitError && (
                  <div className="p-3 bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-medium flex items-center justify-between">
                    <span>{leadSubmitError}</span>
                    <button type="button" onClick={() => setLeadSubmitError("")} className="font-bold">×</button>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Customer Name" required error={leadErrors.name}>
                    <input
                      type="text"
                      value={newLeadForm.name}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, name: e.target.value })
                      }
                      placeholder="e.g. Ramesh Kumar"
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm"
                    />
                  </FormField>

                  <FormField label="Phone Number" required error={leadErrors.phone}>
                    <input
                      type="tel"
                      maxLength={10}
                      value={newLeadForm.phone}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, phone: e.target.value })
                      }
                      placeholder="10-digit mobile number"
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm font-mono"
                    />
                  </FormField>
                </div>

                <FormField label="Email Address (Optional)">
                  <input
                    type="email"
                    value={newLeadForm.email || ""}
                    onChange={(e) =>
                      setNewLeadForm({ ...newLeadForm, email: e.target.value })
                    }
                    placeholder="e.g. customer@example.com"
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm"
                  />
                </FormField>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormField label="Moving From" required error={leadErrors.movingFrom}>
                    <input
                      type="text"
                      value={newLeadForm.movingFrom}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, movingFrom: e.target.value })
                      }
                      placeholder="e.g. Kankarbagh, Patna"
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm"
                    />
                  </FormField>

                  <FormField label="Moving To" required error={leadErrors.movingTo}>
                    <input
                      type="text"
                      value={newLeadForm.movingTo}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, movingTo: e.target.value })
                      }
                      placeholder="e.g. Ranchi / New Delhi"
                      className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm"
                    />
                  </FormField>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <FormField label="Move Scope">
                    <Select
                      value={newLeadForm.moveType}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, moveType: e.target.value })
                      }
                      buttonClassName="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700"
                    >
                      <option value="Within City">Within City</option>
                      <option value="Domestic">Interstate (Domestic)</option>
                      <option value="Vehicle Shifting">Vehicle Only</option>
                    </Select>
                  </FormField>

                  <FormField label="Service Category">
                    <Select
                      value={newLeadForm.service}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, service: e.target.value })
                      }
                      buttonClassName="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700"
                    >
                      <option value="Home Shifting">Home Shifting</option>
                      <option value="Office Relocation">Office Relocation</option>
                      <option value="Car & Bike Transport">Car / Bike Transport</option>
                      <option value="Warehousing">Storage / Warehousing</option>
                    </Select>
                  </FormField>

                  <FormField label="Timeline">
                    <Select
                      value={newLeadForm.timeline}
                      onChange={(e) =>
                        setNewLeadForm({ ...newLeadForm, timeline: e.target.value })
                      }
                      buttonClassName="bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-700"
                    >
                      <option value="Immediate">Today / Tomorrow</option>
                      <option value="Within a week">Within a week</option>
                      <option value="Next month">Next month</option>
                      <option value="Just inquiring">Just inquiring</option>
                    </Select>
                  </FormField>
                </div>

                <FormField label="Notes & Special Requirements">
                  <textarea
                    rows={3}
                    value={newLeadForm.notes}
                    onChange={(e) =>
                      setNewLeadForm({ ...newLeadForm, notes: e.target.value })
                    }
                    placeholder="e.g. 2BHK, 3rd floor without elevator, includes refrigerator..."
                    className="w-full px-3 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 text-xs sm:text-sm resize-none"
                  />
                </FormField>
              </div>

              <div className="p-3.5 sm:p-4 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 sm:bg-slate-50/60 dark:sm:bg-slate-950/60 flex items-center justify-end gap-2.5 shrink-0 pb-[max(env(safe-area-inset-bottom),0.875rem)]">
                <button
                  type="button"
                  disabled={creatingLead}
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setLeadErrors({});
                    setLeadSubmitError("");
                  }}
                  className="flex-1 sm:flex-initial px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl transition-colors cursor-pointer text-xs sm:text-sm text-center disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingLead}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold rounded-xl shadow-xs transition-colors cursor-pointer text-xs sm:text-sm text-center disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {creatingLead && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{creatingLead ? "Saving..." : "Save Lead Record"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default LeadsList;
