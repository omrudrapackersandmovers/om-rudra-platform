import LeadDeleteButton from "./LeadDeleteButton";
import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router";
import {
  ArrowLeft,
  Phone,
  MessageSquare,
  Plus,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  CheckCircle,
  FileSpreadsheet,
  Truck,
  Receipt,
  FileText,
  DollarSign,
  User,
  AlertCircle,
  ChevronRight,
  ExternalLink,
  Edit2,
  Mail,
} from "lucide-react";
import {
  useGetLeadByIdQuery,
  useGetLeadPipelineQuery,
  useUpdateLeadMutation,
} from "../../../../store/apiSlices/leadsApiSlice";
import { getErrorMessage, toast } from "../../shared/utils/toast";
import { normalizeWhatsAppDigits } from "../../shared/utils/phone";

const LeadDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: pipelineData, isLoading: loading } = useGetLeadPipelineQuery(id);
  const [updateLead] = useUpdateLeadMutation();

  const formatDate = (dateStr) => {
    if (!dateStr || dateStr === "CURRENT_TIMESTAMP" || dateStr === "null" || dateStr === "undefined") {
      return "-";
    }
    try {
      const s = dateStr.includes("T") ? dateStr : dateStr.replace(" ", "T") + "Z";
      const d = new Date(s);
      return isNaN(d.getTime()) ? (dateStr.length > 20 ? "-" : dateStr) : d.toLocaleDateString("en-IN");
    } catch {
      return "-";
    }
  };

  const [notes, setNotes] = useState("");
  const [isEditingNotes, setIsEditingNotes] = useState(false);

  const lead = pipelineData?.lead;
  const quotes = pipelineData?.quotes || [];

  const handleStatusChange = async (newStatus) => {
    try {
      await updateLead({ id, status: newStatus }).unwrap();
      toast.success(`Lead status updated to ${newStatus.replaceAll("_", " ")}.`);
    } catch (err) {
      toast.error("Failed to update lead status: " + getErrorMessage(err));
    }
  };

  const handleSaveNotes = async () => {
    try {
      await updateLead({ id, notes }).unwrap();
      setIsEditingNotes(false);
      toast.success("Lead notes saved.");
    } catch (err) {
      toast.error("Failed to save notes: " + getErrorMessage(err));
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-slate-400 text-sm">Loading lead details...</div>;
  }

  if (!lead) {
    return <div className="text-center py-12 text-rose-500 text-sm">Lead not found.</div>;
  }

  return (
    <div className="space-y-6 pb-12 max-w-5xl mx-auto">
      <div className="print:hidden"><button
            onClick={() => navigate("/leads")}
            className="inline-flex items-center gap-1.5 self-start px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Leads</span>
          </button></div>
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
        <div className="flex items-center gap-3">

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Lead #{lead.id}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Details, progress and documents for this enquiry</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <LeadDeleteButton lead={lead} iconOnly/>
          {lead.customerId && <Link to={`/customers/${lead.customerId}`} title="Customer Profile & History" aria-label="Customer Profile & History" className="cursor-pointer w-10 h-10 inline-flex items-center justify-center rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-brand-600 dark:hover:text-brand-300 transition-colors"><User className="w-4 h-4"/></Link>}
          {lead.deletedAt && <span className="text-amber-700 text-xs">Deleted enquiry</span>}
          {quotes.length > 0 ? (
            <>
              <Link
                to={`/quotes/${quotes[0].id}`}
                title="View / Edit Quote"
                className="w-10 h-10 flex items-center justify-center bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold  rounded-xl shadow-xs shadow-brand-500/20 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileSpreadsheet className="w-4 h-4" />
                <span className="sr-only">View / Edit Quote</span>
              </Link>
              <button
                disabled={!!lead.deletedAt}
                onClick={() =>
                  navigate(
                    `/quotes/new?leadId=${lead.id}&name=${encodeURIComponent(
                      lead.name
                    )}&phone=${encodeURIComponent(
                      lead.phone
                    )}&email=${encodeURIComponent(
                      lead.email || ""
                    )}&from=${encodeURIComponent(
                      lead.movingFrom
                    )}&to=${encodeURIComponent(lead.movingTo)}&service=${encodeURIComponent(lead.service || "")}&moveType=${encodeURIComponent(lead.moveType || "")}&timeline=${encodeURIComponent(lead.timeline || "")}`
                  )
                }
                className="w-10 h-10 flex items-center justify-center bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold  rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                title="Add Another Quote"
              >
                <Plus className="w-4 h-4" />
                <span className="sr-only">Add Another Quote</span>
              </button>
            </>
          ) : (
            <button title="Create Quote"
              disabled={!!lead.deletedAt}
              onClick={() =>
                navigate(
                  `/quotes/new?leadId=${lead.id}&name=${encodeURIComponent(
                    lead.name
                  )}&phone=${encodeURIComponent(
                    lead.phone
                  )}&email=${encodeURIComponent(
                    lead.email || ""
                  )}&from=${encodeURIComponent(
                    lead.movingFrom
                  )}&to=${encodeURIComponent(lead.movingTo)}&service=${encodeURIComponent(lead.service || "")}&moveType=${encodeURIComponent(lead.moveType || "")}&timeline=${encodeURIComponent(lead.timeline || "")}`
                )
              }
              className="w-10 h-10 flex items-center justify-center bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold  rounded-xl shadow-xs shadow-brand-500/20 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              <span className="sr-only">Create Quote</span>
            </button>
          )}
        </div>
      </div>

      {/* Lead Customer Info Card */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-4 sm:p-5 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1.5 min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-xl font-bold text-slate-900 dark:text-slate-100">{lead.name}</h3>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full uppercase ${
                  lead.status === "converted"
                    ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                    : lead.status === "contacted"
                    ? "bg-amber-50 dark:bg-amber-950 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                    : lead.status === "lost"
                    ? "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                    : "bg-rose-50 dark:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800"
                }`}
              >
                {lead.status}
              </span>
            </div>

            {/* Row 1 Contact: Phone & WhatsApp */}
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
              <a href={`tel:${lead.phone}`} className="flex items-center gap-1 font-mono text-brand-600 dark:text-brand-300 hover:underline">
                <Phone className="w-3.5 h-3.5" />
                <span>+91 {lead.phone}</span>
              </a>
              <a
                href={`https://wa.me/${normalizeWhatsAppDigits(lead.phone)}?text=${encodeURIComponent(
                  `Hello ${lead.name}, this is from Om Rudra Packers and Movers regarding your relocation inquiry.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-emerald-600 dark:text-emerald-300 hover:underline font-medium"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>

            {/* Row 2 Contact: Email */}
            {lead.email && (
              <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 pt-0.5">
                <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <a
                  href={`mailto:${lead.email}`}
                  className="text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300 hover:underline truncate max-w-xs sm:max-w-md"
                  title={`Send email to ${lead.email}`}
                >
                  {lead.email}
                </a>
              </div>
            )}
          </div>

          {/* Quick status switch buttons */}
          <div className="grid grid-cols-4 sm:flex gap-1.5 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-800">
            {["new", "contacted", "converted", "lost"].map((st) => (
              <button
                key={st}
                disabled={!!lead.deletedAt}
                onClick={() => handleStatusChange(st)}
                className={`py-1.5 px-2 sm:px-3 text-center rounded-lg capitalize text-xs transition-colors cursor-pointer ${
                  lead.status === st
                    ? "bg-slate-900 text-white font-bold shadow-xs"
                    : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 font-medium"
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Route & Inquiry details */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 bg-slate-50 dark:bg-slate-950 rounded-xl text-xs text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-800">
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Route</span>
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              {lead.movingFrom} ➔ {lead.movingTo}
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Service & Move Type</span>
            <div className="font-medium text-slate-800 dark:text-slate-100">
              {lead.service} ({lead.moveType})
            </div>
          </div>
          <div>
            <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">Timeline</span>
            <div className="font-medium text-slate-800 dark:text-slate-100">{lead.timeline}</div>
          </div>
        </div>

        {/* Notes */}
        <div className="text-xs space-y-1.5">
          <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 font-semibold">
            <span>Lead Notes / Communication Log:</span>
            {!isEditingNotes && (
              <button
                onClick={() => {
                  setNotes(lead.notes || "");
                  setIsEditingNotes(true);
                }}
                className="text-brand-600 dark:text-brand-300 hover:underline cursor-pointer"
              >
                Edit Notes
              </button>
            )}
          </div>
          {isEditingNotes ? (
            <div className="space-y-2">
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-xs focus:border-brand-500 outline-none"
              />
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setIsEditingNotes(false)}
                  className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  disabled={!!lead.deletedAt}
                  onClick={handleSaveNotes}
                  className="px-3 py-1 bg-brand-600 text-white font-semibold rounded-lg text-xs"
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <p className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl text-slate-700 dark:text-slate-200 border border-slate-100 dark:border-slate-800 italic">
              {lead.notes || "No notes logged yet."}
            </p>
          )}
        </div>
      </div>

      {/* PIPELINE VISUALIZER TREE */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-600"></span>
            <span>Relocation Journey & Associated Documents</span>
          </h3>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
            {quotes.length} {quotes.length === 1 ? "Quotation" : "Quotations"} Generated
          </span>
        </div>

        {quotes.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-300 dark:border-slate-600 p-8 text-center space-y-3">
            <div className="w-12 h-12 bg-brand-50 dark:bg-brand-950 text-brand-600 dark:text-brand-300 rounded-2xl flex items-center justify-center mx-auto">
              <FileSpreadsheet className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-slate-900 dark:text-slate-100 text-sm">No Quotations Created Yet</h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto mt-1">
                Generate a quote with inventory and pricing for this enquiry.
              </p>
            </div>
            <button
              disabled={!!lead.deletedAt}
              onClick={() =>
                navigate(
                  `/quotes/new?leadId=${lead.id}&name=${encodeURIComponent(
                    lead.name
                  )}&phone=${encodeURIComponent(
                    lead.phone
                  )}&from=${encodeURIComponent(
                    lead.movingFrom
                  )}&to=${encodeURIComponent(lead.movingTo)}&service=${encodeURIComponent(lead.service || "")}&moveType=${encodeURIComponent(lead.moveType || "")}&timeline=${encodeURIComponent(lead.timeline || "")}`
                )
              }
              className="inline-flex items-center gap-1.5 bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Quote →</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {quotes.map((q) => (
              <div
                key={q.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 shadow-2xs space-y-4"
              >
                {/* Quote Header Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 rounded-xl shrink-0">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm">{q.quoteNumber}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                            q.status === "accepted"
                              ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300"
                              : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                          }`}
                        >
                          {q.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Created on {formatDate(q.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-0 border-slate-100 dark:border-slate-800">
                    <span className="font-mono font-bold text-base text-slate-900 dark:text-slate-100 mr-1">
                      ₹{q.totalAmount.toLocaleString("en-IN")}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/quotes/${q.id}/edit`}
                        className="px-2.5 py-1.5 bg-brand-50 dark:bg-brand-950 hover:bg-brand-100 dark:hover:bg-brand-950 text-brand-700 dark:text-brand-300 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
                        title="Edit this quotation"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </Link>
                      <Link
                        to={`/quotes/${q.id}`}
                        className="px-3 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center gap-1 transition-colors"
                      >
                        <span>View</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Sub-level Jobs under this quote */}
                {q.jobs && q.jobs.length > 0 ? (
                  <div className="pl-3 sm:pl-6 border-l-2 border-purple-200 dark:border-purple-800 space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                      <Truck className="w-3.5 h-3.5 text-brand-600 dark:text-brand-300" />
                      <span>Converted Move Job:</span>
                    </div>

                    {q.jobs.map((j) => (
                      <div
                        key={j.id}
                        className="bg-slate-50/80 dark:bg-slate-950/80 rounded-xl border border-slate-200/80 dark:border-slate-700/80 p-3.5 sm:p-4 space-y-3"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-brand-700 dark:text-brand-300 text-xs">{j.jobNumber}</span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase ${
                                  j.status === "completed"
                                    ? "bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                                    : "bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200 dark:border-brand-800"
                                }`}
                              >
                                {j.status.replace("_", " ")}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              Scheduled Date: <strong>{j.scheduledDate}</strong>
                            </p>
                          </div>

                          <Link
                            to={`/jobs/${j.id}`}
                            className="px-3 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1 shadow-xs transition-colors w-full sm:w-auto"
                          >
                            <span>Manage Job & Resources</span>
                            <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>

                        {/* Invoices and Bilties inside the Job */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 text-xs">
                          {/* Invoices */}
                          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                              <Receipt className="w-3 h-3 text-brand-600 dark:text-brand-300" />
                              <span>Invoices ({j.invoices?.length || 0})</span>
                            </span>
                            {j.invoices && j.invoices.length > 0 ? (
                              j.invoices.map((inv) => (
                                <div key={inv.id} className="flex justify-between items-center pt-1">
                                  <div>
                                    <div className="font-mono font-bold text-slate-900 dark:text-slate-100">{inv.invoiceNumber}</div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                      Bal: ₹{inv.balanceDue} • {inv.paymentStatus.toUpperCase()}
                                    </div>
                                  </div>
                                  <Link
                                    to={`/invoices/${inv.id}`}
                                    className="text-brand-600 dark:text-brand-300 font-semibold text-xs hover:underline flex items-center gap-0.5"
                                  >
                                    <span>View</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </Link>
                                </div>
                              ))
                            ) : (
                              <div className="text-slate-400 text-[11px]">No invoice generated yet</div>
                            )}
                          </div>

                          {/* Bilties */}
                          <div className="bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70 space-y-1.5">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                              <FileText className="w-3 h-3 text-amber-500" />
                              <span>Highway Bilties / LR ({j.bilties?.length || 0})</span>
                            </span>
                            {j.bilties && j.bilties.length > 0 ? (
                              j.bilties.map((b) => (
                                <div key={b.id} className="flex justify-between items-center pt-1">
                                  <div>
                                    <div className="font-mono font-bold text-slate-900 dark:text-slate-100">{b.lrNumber}</div>
                                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                                      Truck: {b.truckNumber} • {b.freightStatus.toUpperCase()}
                                    </div>
                                  </div>
                                  <Link
                                    to={`/bilties/${b.id}`}
                                    className="text-amber-600 dark:text-amber-300 font-semibold text-xs hover:underline flex items-center gap-0.5"
                                  >
                                    <span>View</span>
                                    <ExternalLink className="w-3 h-3" />
                                  </Link>
                                </div>
                              ))
                            ) : (
                              <div className="text-slate-400 text-[11px]">No Bilty issued yet</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="pl-4 sm:pl-6 border-l-2 border-slate-200 dark:border-slate-700 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 py-1">
                    <span>This quote has not yet been converted into an active move job.</span>
                    <Link
                      to={`/quotes/${q.id}`}
                      className="text-brand-600 dark:text-brand-300 font-bold hover:underline"
                    >
                      Convert to Job →
                    </Link>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LeadDetail;
