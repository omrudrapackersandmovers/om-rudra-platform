import { useState } from "react";
import { useNavigate } from "react-router";
import {
  Users,
  User,
  Search,
  X,
  RotateCcw,
  Phone,
  Mail,
  Copy,
  Check,
  TrendingUp,
  ArrowRight,
  Download,
  MapPin,
  Truck,
  CheckCircle,
  MessageSquare,
} from "lucide-react";
import { useGetLeadsQuery } from "../../../../store/apiSlices/leadsApiSlice";
import { useGetSettingsQuery } from "../../../../store/apiSlices/settingsApiSlice";
import { exportToCsv } from "../../shared/utils/csvExport";
import { normalizeWhatsAppDigits } from "../../shared/utils/phone";
import NumberFlow from "../../shared/components/NumberFlow";

export default function CustomersList({ customers, search, setSearch, refetch, isFetching }) {
  const navigate = useNavigate();
  const [copied, setCopied] = useState(null);
  const [filter, setFilter] = useState("all");

  const active = useGetLeadsQuery("all");
  const deleted = useGetLeadsQuery("deleted");
  const { data: dbSettings } = useGetSettingsQuery();
  const companyName = dbSettings?.name || "Om Rudra Packers and Movers";

  const allLeads = [...(active.data || []), ...(deleted.data || [])];

  const counts = new Map();
  for (const lead of allLeads) {
    if (lead.customerId) counts.set(lead.customerId, (counts.get(lead.customerId) || 0) + 1);
  }

  const repeatCount = customers.filter((c) => (counts.get(c.id) || 0) > 1).length;
  const convertedMovesCount = allLeads.filter((l) => l.status === "converted").length;

  const filtered = customers.filter(
    (c) =>
      `${c.name} ${c.phone} ${c.email || ""}`.toLowerCase().includes(search.trim().toLowerCase()) &&
      (filter !== "repeat" || (counts.get(c.id) || 0) > 1)
  );

  async function copyPhone(customer) {
    try {
      await navigator.clipboard.writeText(customer.phone);
      setCopied(customer.id);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied(null);
    }
  }

  function refresh() {
    refetch();
    active.refetch();
    deleted.refetch();
  }

  const refreshing = isFetching || active.isFetching || deleted.isFetching;

  const handleExportCSV = () => {
    const columns = [
      { header: "Customer ID", accessor: (c) => c.id },
      { header: "Customer Name", accessor: (c) => c.name || "" },
      { header: "Phone", accessor: (c) => c.phone || "" },
      { header: "Email", accessor: (c) => c.email || "" },
      { header: "Total Enquiries", accessor: (c) => counts.get(c.id) || 0 },
      { header: "Repeat Customer", accessor: (c) => ((counts.get(c.id) || 0) > 1 ? "Yes" : "No") },
    ];
    exportToCsv("om-rudra-customers", columns, filtered);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Top Action Bar */}
      <div className="flex items-center justify-end gap-2">
        <button
          onClick={handleExportCSV}
          className="flex items-center gap-2 px-3 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-2xs cursor-pointer"
          title="Export customers as CSV"
        >
          <Download className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          <span className="hidden sm:inline">Export CSV</span>
        </button>

        <button
          onClick={refresh}
          disabled={refreshing}
          aria-label="Refresh customers"
          title="Refresh customers"
          className="p-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-500 hover:text-brand-600 transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
        >
          <RotateCcw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
        </button>
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
        <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Total Customers
            </span>
            <span className="p-1.5 sm:p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 mt-1 sm:mt-2 font-mono">
            <NumberFlow value={customers.length} />
          </p>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">Customer profiles</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Repeat Clients
            </span>
            <span className="p-1.5 sm:p-2 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-300 shrink-0">
              <TrendingUp className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-300 mt-1 sm:mt-2 font-mono">
            <NumberFlow value={repeatCount} />
          </p>
          <p className="text-[10px] sm:text-[11px] text-emerald-600 dark:text-emerald-300 font-medium mt-0.5 truncate">
            {customers.length > 0 ? `${Math.round((repeatCount / customers.length) * 100)}% repeat rate` : "Multiple inquiries"}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Total Enquiries
            </span>
            <span className="p-1.5 sm:p-2 rounded-xl bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-300 shrink-0">
              <Truck className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-brand-600 dark:text-brand-300 mt-1 sm:mt-2 font-mono">
            <NumberFlow value={allLeads.length} />
          </p>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">Linked moving leads</p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider truncate">
              Converted Moves
            </span>
            <span className="p-1.5 sm:p-2 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-300 shrink-0">
              <CheckCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-300 mt-1 sm:mt-2 font-mono">
            <NumberFlow value={convertedMovesCount} />
          </p>
          <p className="text-[10px] sm:text-[11px] text-slate-400 mt-0.5 truncate">Booked relocations</p>
        </div>
      </div>

      {/* Search & Filter Tabs */}
      <div className="bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            aria-label="Search customers"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, phone number, or email..."
            className="w-full pl-10 pr-9 py-2.5 bg-slate-50/70 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-600 focus:bg-white dark:focus:bg-slate-900 transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              aria-label="Clear customer search"
              className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
          {[
            { id: "all", label: "All Customers", count: customers.length },
            { id: "repeat", label: "Repeat Clients", count: repeatCount },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer border ${
                filter === tab.id
                  ? "bg-brand-600 text-white border-brand-600 shadow-xs"
                  : "bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100 border-slate-200/70 dark:border-slate-700/70"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-medium ${
                  filter === tab.id
                    ? "bg-white/20 dark:bg-slate-900/20 text-white"
                    : "bg-slate-200/70 dark:bg-slate-700/70 text-slate-600 dark:text-slate-300"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Customer Cards Grid */}
      {!filtered.length ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 text-center py-12 px-4 space-y-3 shadow-2xs">
          <div className="w-14 h-14 bg-slate-100 dark:bg-slate-800 text-slate-400 rounded-2xl flex items-center justify-center mx-auto">
            <Users className="w-7 h-7" />
          </div>
          <h2 className="font-bold text-slate-900 dark:text-slate-100 text-base">
            {search || filter === "repeat" ? "No matching customers" : "No customers yet"}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            {search || filter === "repeat"
              ? "Try another keyword or switch back to All Customers."
              : "Customer profiles are created automatically whenever inquiries are received or logged."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((customer) => {
            const customerLeads = allLeads.filter((l) => l.customerId === customer.id);
            const latestLead = customerLeads[0];
            const isRepeat = (counts.get(customer.id) || 0) > 1;

            return (
              <div
                key={customer.id}
                className={`bg-white dark:bg-slate-900 rounded-2xl border p-4 sm:p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-3 group ${
                  isRepeat
                    ? "border-emerald-300/80 dark:border-emerald-900/60 ring-1 ring-emerald-500/20"
                    : "border-slate-200/80 dark:border-slate-700/80 hover:border-slate-300 dark:hover:border-slate-600"
                }`}
              >
                <div>
                  {/* Row 1: Header (Customer ID & Type) */}
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100 dark:border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-xs font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md shrink-0">
                        Customer #{customer.id}
                      </span>
                      <span className="text-[11px] text-slate-400 dark:text-slate-500 truncate">
                        {customerLeads.length} {customerLeads.length === 1 ? "inquiry" : "inquiries"}
                      </span>
                    </div>

                    <div className="shrink-0">
                      {isRepeat ? (
                        <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 text-[11px] font-bold px-2.5 py-1 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          Repeat Client
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700 text-[11px] font-medium px-2.5 py-1 rounded-full">
                          <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                          Client Account
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Customer Name & Contact */}
                  <div className="mt-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/customers/${customer.id}`)}
                      className="text-left font-bold text-base text-slate-900 dark:text-slate-100 hover:text-brand-600 dark:hover:text-brand-300 transition-colors truncate cursor-pointer block w-full"
                      title={`Open profile for ${customer.name}`}
                    >
                      {customer.name}
                    </button>

                    {/* Phone & Email line */}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-600 dark:text-slate-300">
                      <div className="flex items-center gap-1">
                        <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="font-mono font-medium">{customer.phone}</span>
                        <button
                          type="button"
                          onClick={() => copyPhone(customer)}
                          className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded cursor-pointer transition-colors"
                          title="Copy phone number"
                        >
                          {copied === customer.id ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      {customer.email && (
                        <div className="flex items-center gap-1 text-slate-400 min-w-0 max-w-[200px]">
                          <span className="text-slate-300 dark:text-slate-600">•</span>
                          <Mail className="w-3 h-3 text-slate-400 shrink-0" />
                          <a
                            href={`mailto:${customer.email}`}
                            className="text-xs text-slate-500 dark:text-slate-400 hover:text-brand-600 dark:hover:text-brand-300 hover:underline truncate"
                            title={`Email ${customer.email}`}
                          >
                            <span className="truncate">{customer.email}</span>
                          </a>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Row 3: Unified Move Details Box */}
                  <div className="mt-3 bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800/80 rounded-xl p-3 space-y-2.5">
                    {latestLead ? (
                      <>
                        {/* Route line */}
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200 min-w-0">
                          <MapPin className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400 shrink-0" />
                          <span className="truncate" title={latestLead.movingFrom}>
                            {latestLead.movingFrom}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span
                            className="truncate text-brand-700 dark:text-brand-300 font-bold"
                            title={latestLead.movingTo}
                          >
                            {latestLead.movingTo}
                          </span>
                        </div>

                        {/* Badges */}
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200/70 dark:border-slate-700/70 font-medium text-slate-700 dark:text-slate-300">
                            📦 {latestLead.service || "Home Shifting"}
                          </span>
                          {latestLead.moveType && (
                            <span className="bg-white dark:bg-slate-900 px-2 py-0.5 rounded-md border border-slate-200/70 dark:border-slate-700/70 font-medium text-slate-700 dark:text-slate-300">
                              🚚 {latestLead.moveType}
                            </span>
                          )}
                          <span className="bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200/70 dark:border-slate-700/70 px-2 py-0.5 rounded-md font-medium">
                            ⏱️ {latestLead.timeline || "Within a week"}
                          </span>
                        </div>

                        {/* Move Size from form */}
                        {latestLead.notes && (
                          <div className="pt-2 border-t border-slate-200/50 dark:border-slate-800/60 text-xs flex items-baseline gap-1.5">
                            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                              Move size:
                            </span>
                            <p className="line-clamp-2 leading-relaxed text-slate-800 dark:text-slate-200 font-medium min-w-0">
                              {latestLead.notes.replace(/^move\s*size\s*:\s*/i, "")}
                            </p>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 py-1">
                        <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>Registered direct client • Ready for moving quotes & transport</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Action Area: Clean & Decisive */}
                <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <a
                      href={`tel:${customer.phone}`}
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/70 rounded-xl text-xs font-semibold transition-colors shrink-0"
                      title={`Call ${customer.name}`}
                    >
                      <Phone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Call</span>
                    </a>

                    <a
                      href={`https://wa.me/${normalizeWhatsAppDigits(customer.phone)}?text=${encodeURIComponent(
                        `Hello ${customer.name}, greetings from ${companyName}! How can we assist you with your moving and transport requirements today?`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center justify-center gap-1 px-2.5 py-2 bg-green-50 dark:bg-green-950/60 hover:bg-green-100 dark:hover:bg-green-900/60 text-green-700 dark:text-green-300 border border-green-200/70 dark:border-green-800/70 rounded-xl text-xs font-semibold transition-colors shrink-0"
                      title="Chat on WhatsApp"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-green-600 dark:text-green-400" />
                      <span>WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => navigate(`/customers/${customer.id}`)}
                      className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 bg-slate-900 hover:bg-slate-800 dark:bg-slate-800 dark:hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-colors shadow-2xs cursor-pointer min-w-0"
                      title={`Open complete profile & history for ${customer.name}`}
                    >
                      <User className="w-3.5 h-3.5 text-brand-400 shrink-0" />
                      <span className="truncate">View Profile</span>
                      <ArrowRight className="w-3 h-3 text-slate-400 ml-auto shrink-0" />
                    </button>
                  </div>

                  {/* Sub Row */}
                  <div className="flex items-center justify-between text-[11px] pt-1 text-slate-400">
                    <span>
                      {customerLeads.length > 0
                        ? `${customerLeads.length} moving ${customerLeads.length === 1 ? "deal" : "deals"} on record`
                        : "Ready for move quotation"}
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        navigate(
                          `/quotes/new?name=${encodeURIComponent(customer.name || "")}&phone=${encodeURIComponent(
                            customer.phone || ""
                          )}&email=${encodeURIComponent(customer.email || "")}`
                        )
                      }
                      className="inline-flex items-center gap-1 text-brand-600 dark:text-brand-300 hover:underline font-semibold cursor-pointer transition-colors"
                    >
                      <span>New Quote</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
