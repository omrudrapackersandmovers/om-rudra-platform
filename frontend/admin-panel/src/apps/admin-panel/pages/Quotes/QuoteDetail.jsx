import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router";
import {
  ArrowLeft,
  Printer,
  MessageSquare,
  CheckCircle,
  Truck,
  Building2,
  Calendar,
  Phone,
  MapPin,
  Clock,
  X,
  UserCheck,
  AlertCircle,
  Loader2,
  Edit2,
  Trash2,
  XCircle,
  RotateCcw,
  Mail,
  Globe,
  Download,
} from "lucide-react";
import { companyConfig, getDocumentCompanyName } from "../../../../configs/company.config";
import {
  useGetQuoteByIdQuery,
  useUpdateQuoteStatusMutation,
  useDeleteQuoteMutation,
} from "../../../../store/apiSlices/quotesApiSlice";
import { useCreateJobMutation } from "../../../../store/apiSlices/jobsApiSlice";
import { useGetSettingsQuery } from "../../../../store/apiSlices/settingsApiSlice";
import { useGetVehiclesQuery } from "../../../../store/apiSlices/vehiclesApiSlice";
import { useGetStaffQuery } from "../../../../store/apiSlices/staffApiSlice";
import { FormField } from "../../../../components/FormField";
import { Select } from "../../shared/components/Select";
import { getErrorMessage, toast } from "../../shared/utils/toast";
import { normalizeWhatsAppDigits } from "../../shared/utils/phone";

const QuoteDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: quote, isLoading: loading } = useGetQuoteByIdQuery(id);
  const { data: dbSettings } = useGetSettingsQuery();
  const company = {
    ...companyConfig,
    ...(dbSettings || {}),
    name: getDocumentCompanyName(dbSettings?.name),
    headOffice: {
      ...companyConfig.headOffice,
      ...(dbSettings?.headOffice || {}),
    },
    bankDetails: {
      ...companyConfig.bankDetails,
      ...(dbSettings?.bankDetails || {}),
    },
  };

  const isRealGstin = company.gstin && !company.gstin.includes("XXXXX");
  const isRealPan = company.pan && !company.pan.includes("XXXXX");
  const isRealAccount =
    company.bankDetails?.accountNumber &&
    company.bankDetails?.accountNumber !== "000000000000" &&
    !company.bankDetails?.accountNumber.includes("00000");

  const [updateQuoteStatus] = useUpdateQuoteStatusMutation();
  const [deleteQuote, { isLoading: deleting }] = useDeleteQuoteMutation();
  const [createJob, { isLoading: converting }] = useCreateJobMutation();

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

  const handleDownloadPdf = () => {
    const prevTitle = document.title;
    document.title = `Quotation-${quote?.quoteNumber || "Quote"}-${(quote?.customerName || "Customer").replace(/[^a-zA-Z0-9]/g, "-")}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 1000);
  };

  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const handleConfirmDelete = async () => {
    try {
      setDeleteError("");
      await deleteQuote(id).unwrap();
      setIsDeleteModalOpen(false);
      navigate(quote.leadId ? `/leads/${quote.leadId}` : "/quotes");
    } catch (err) {
      setDeleteError(err.data?.error || err.message || "Failed to delete quotation");
    }
  };

  const { data: availableVehicles = [] } = useGetVehiclesQuery({});
  const { data: allStaff = [] } = useGetStaffQuery({});

  const [isJobModalOpen, setIsJobModalOpen] = useState(false);
  const [modalErrors, setModalErrors] = useState({});
  const [convertError, setConvertError] = useState("");

  // Job form state
  const [jobForm, setJobForm] = useState({
    scheduledDate: "",
    scheduledTime: "08:00 AM",
    vehicleAssigned: "Tata 407 (Closed Container)",
    driverName: "",
    driverPhone: "",
    crewMembers: "4 Loaders + 1 Supervisor",
    specialNotes: "",
  });

  useEffect(() => {
    if (quote?.moveDate) {
      setJobForm((prev) => ({ ...prev, scheduledDate: quote.moveDate }));
    }
  }, [quote]);

  const handleUpdateStatus = async (status) => {
    try {
      await updateQuoteStatus({ id, status }).unwrap();
      toast.success(`Quote status updated to ${status}.`);
    } catch (err) {
      toast.error("Failed to update quote status: " + getErrorMessage(err));
    }
  };

  const validateModal = () => {
    const errs = {};
    if (!jobForm.scheduledDate) errs.scheduledDate = "Scheduled moving date is required";
    if (!jobForm.vehicleAssigned.trim()) errs.vehicleAssigned = "Vehicle allocation is required";
    if (!jobForm.driverName.trim()) errs.driverName = "Driver name is required";
    if (jobForm.driverPhone.trim() && !/^\d{10}$/.test(jobForm.driverPhone.trim())) {
      errs.driverPhone = "Driver phone must be 10 digits";
    }
    setModalErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleConvertToJob = async (e) => {
    e.preventDefault();
    setConvertError("");
    if (!validateModal()) return;

    try {
      const res = await createJob({
        quoteId: quote.id,
        leadId: quote.leadId,
        customerName: quote.customerName,
        customerPhone: quote.customerPhone,
        pickupAddress: quote.movingFrom,
        deliveryAddress: quote.movingTo,
        scheduledDate: jobForm.scheduledDate,
        scheduledTime: jobForm.scheduledTime,
        vehicleAssigned: jobForm.vehicleAssigned,
        driverName: jobForm.driverName,
        driverPhone: jobForm.driverPhone,
        crewMembers: jobForm.crewMembers,
        specialNotes: jobForm.specialNotes,
      }).unwrap();

      setIsJobModalOpen(false);
      navigate(`/jobs/${res.job.id}`);
    } catch (err) {
      setConvertError(err.data?.error || err.message || "Failed to convert quote to job");
    }
  };

  if (loading) {
    return <div className="text-center py-12 text-slate-400 text-sm">Loading quotation...</div>;
  }

  if (!quote) {
    return <div className="text-center py-12 text-rose-500 text-sm">Quotation not found.</div>;
  }

  const inventory = quote.inventoryData ? JSON.parse(quote.inventoryData) : [];

  const whatsAppMessage = `*Official Relocation Quotation from ${company.name || "Om Rudra Packers and Movers"}*
Quote No: ${quote.quoteNumber}
Client: ${quote.customerName}
Route: ${quote.movingFrom} ➔ ${quote.movingTo}
Move Date: ${quote.moveDate || "To be confirmed"}

*Estimated Charges:*
• Freight / Transport: ₹${quote.transportCharges}
• Packing & Materials: ₹${quote.packagingCharges}
• Loading & Placement: ₹${quote.loadingCharges + quote.unloadingCharges}
${quote.insuranceCharges ? `• Insurance Cover: ₹${quote.insuranceCharges}\n` : ""}${
    quote.discount ? `• Special Discount: -₹${quote.discount}\n` : ""
}• GST (${quote.gstRate}%): ₹${quote.gstAmount}
━━━━━━━━━━━━━━━━━━
*Total Amount Payable: ₹${quote.totalAmount}*
━━━━━━━━━━━━━━━━━━

For booking confirmation, reply to this message or call ${company.phone || "+91 7033488691"}.
Govt Approved & Verified Mover.`;

  return (
    <div className="print-document-page space-y-6 pb-12 max-w-5xl mx-auto">
      <div className="print:hidden"><button
              onClick={() => navigate("/quotes")}
              className="inline-flex items-center gap-1.5 self-start px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quotes</span>
            </button></div>
      {/* Relational Action Bar (Hidden on Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs print:hidden">
        {/* Row 1 on Mobile / Left on Desktop: Navigation Breadcrumbs & Status Badge */}
        <div className="flex items-center justify-between gap-2 w-full sm:w-auto">
          <div className="flex items-center gap-2 min-w-0">


            {quote.leadId && (
              <Link
                to={`/leads/${quote.leadId}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-brand-50 dark:bg-brand-950 hover:bg-brand-100 dark:hover:bg-brand-950 text-brand-700 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/80 rounded-xl text-xs font-semibold transition-colors truncate"
              >
                <UserCheck className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">Lead #{quote.leadId}</span>
              </Link>
            )}
          </div>

          {/* Current Status Pill Badge */}
          <div className="shrink-0">
            {quote.status === "accepted" && (
              <span className="inline-flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 text-xs font-bold px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                Accepted (Won)
              </span>
            )}
            {quote.status === "sent" && (
              <span className="inline-flex items-center gap-1.5 bg-brand-50 dark:bg-brand-950 text-brand-800 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/80 text-xs font-bold px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-500"></span>
                Sent
              </span>
            )}
            {quote.status === "rejected" && (
              <span className="inline-flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950 text-rose-800 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 text-xs font-bold px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                Rejected
              </span>
            )}
            {quote.status !== "accepted" && quote.status !== "sent" && quote.status !== "rejected" && (
              <span className="inline-flex items-center gap-1.5 bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium px-2.5 py-1 rounded-full">
                {quote.status}
              </span>
            )}
          </div>
        </div>

        {/* Row 2 on Mobile / Right on Desktop: Context-Aware Workflow Actions */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
          {/* Primary Action Button (Full width on mobile) */}
          {quote.status === "accepted" && (
            <button
              onClick={() => setIsJobModalOpen(true)}
              className="flex items-center justify-center gap-1.5 py-2 px-3.5 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer w-full sm:w-auto"
            >
              <Truck className="w-4 h-4" />
              <span>Convert to Move Job</span>
            </button>
          )}

          {quote.status === "sent" && (
            <div className="grid grid-cols-2 sm:flex items-center gap-1.5 w-full sm:w-auto">
              <button
                onClick={() => handleUpdateStatus("accepted")}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
                title="Mark quote as accepted by customer"
              >
                <CheckCircle className="w-4 h-4" />
                <span>Mark Accepted</span>
              </button>
              <button
                onClick={() => handleUpdateStatus("rejected")}
                className="flex items-center justify-center gap-1.5 py-2 px-3 bg-rose-50 dark:bg-rose-950 hover:bg-rose-100 dark:hover:bg-rose-950 text-rose-700 dark:text-rose-300 border border-rose-200/80 dark:border-rose-800/80 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
                title="Mark quote as rejected or lost"
              >
                <XCircle className="w-4 h-4" />
                <span>Reject Quote</span>
              </button>
            </div>
          )}

          {quote.status === "rejected" && (
            <button
              onClick={() => handleUpdateStatus("sent")}
              className="flex items-center justify-center gap-1.5 py-2 px-3 bg-amber-50 dark:bg-amber-950 hover:bg-amber-100 dark:hover:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80 font-semibold text-xs rounded-xl transition-colors cursor-pointer w-full sm:w-auto"
              title="Reopen quote for customer negotiation"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reopen Quote</span>
            </button>
          )}

          {/* Secondary Action Row: WhatsApp, Download PDF, Edit, Delete */}
          <div className="flex items-center gap-1.5 w-full sm:w-auto justify-end">
            <a
              href={`https://wa.me/${normalizeWhatsAppDigits(quote.customerPhone)}?text=${encodeURIComponent(
                whatsAppMessage
              )}`}
              target="_blank"
              rel="noreferrer"
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 font-semibold text-xs rounded-xl transition-colors"
              title="Send via WhatsApp"
            >
              <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
              <span className="sm:inline">WhatsApp</span>
            </a>

            <button
              onClick={handleDownloadPdf}
              className="flex-1 sm:flex-initial flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
              title="Download Quote as PDF"
            >
              <Download className="w-4 h-4 text-white" />
              <span>PDF</span>
            </button>

            <button
              onClick={() => navigate(`/quotes/${quote.id}/edit`)}
              className="flex items-center justify-center gap-1.5 py-2 px-2.5 sm:px-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-xs rounded-xl transition-colors cursor-pointer"
              title="Edit Quote"
            >
              <Edit2 className="w-4 h-4 text-brand-600 dark:text-brand-300" />
              <span className="hidden sm:inline">Edit</span>
            </button>

            <button
              onClick={() => {
                setDeleteError("");
                setIsDeleteModalOpen(true);
              }}
              disabled={deleting}
              className="p-2 text-slate-400 hover:text-rose-600 dark:hover:text-rose-300 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950 transition-colors cursor-pointer shrink-0"
              title="Delete Quotation"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Official Printable Quotation Document */}
      <div className="print-document bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-700 p-3.5 sm:p-8 shadow-sm space-y-5 print:border-none print:shadow-none print:p-0">
        {/* Centered Brand Logo at Top */}
        <div className="flex justify-center items-center pb-2">
          <img
            src={company.logo?.print || "/brand/lockup-red-1080.png"}
            alt={company.name || "Company Logo"}
            className="h-16 sm:h-20 w-auto object-contain max-w-64 drop-shadow-xs dark:hidden print:block"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <img
            src={company.logo?.reverse || "/brand/lockup-reverse.svg"}
            alt={company.name || "Company Logo"}
            className="hidden dark:block print:hidden h-16 sm:h-20 w-auto object-contain max-w-64 drop-shadow-xs"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        {/* Company & Quotation Details Row (Data on Both Sides) */}
        <div className="flex flex-col sm:flex-row justify-between items-start gap-4 border-b border-slate-200 dark:border-slate-700 pb-5">
          {/* Left Side: Company Contact & Credentials */}
          <div className="space-y-1 text-left max-w-md">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 tracking-tight leading-tight">
              {company.name || "Om Rudra Packers and Movers"}
            </h1>
            <p className="text-xs text-brand-600 dark:text-brand-300 font-semibold">{company.tagline || "Safer Moves, Brighter Tomorrows"}</p>
            <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 leading-snug">
              {company.headOffice?.address
                ? `${company.headOffice.address}, ${company.headOffice.city}, ${company.headOffice.state} - ${company.headOffice.pincode}`
                : "Ram Krishna Nagar, Soranpur, Goraiya Asthan, Patna, Bihar - 800027"}
            </p>
            <div className="pt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
              <p>Phone: <strong className="text-slate-900 dark:text-slate-100">{company.phone || "+91 7033488691"}</strong></p>
              <p>Email: <strong className="text-slate-900 dark:text-slate-100">{company.email || "hello@omrudrapackersandmovers.com"}</strong></p>
              <p>Web: <strong className="text-slate-900 dark:text-slate-100">{company.website?.replace(/^https?:\/\//, "") || "omrudrapackersandmovers.com"}</strong></p>
            </div>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-mono pt-0.5">
              {isRealGstin
                ? `GSTIN: ${company.gstin} ${isRealPan ? `| PAN: ${company.pan}` : ""}`
                : "Govt. Registered Relocation & Highway Transport Service (IBA Approved Standards)"}
            </p>
          </div>

          {/* Right Side: Quotation Metadata */}
          <div className="text-left sm:text-right space-y-1 shrink-0">
            <span className="inline-block px-3 py-1 bg-brand-50 dark:bg-brand-950 text-brand-700 dark:text-brand-300 font-black text-xs rounded-lg uppercase tracking-wider mb-1 font-mono border border-brand-200/60 dark:border-brand-800/60">
              Quotation / Estimate
            </span>
            <div className="text-base font-mono font-bold text-slate-900 dark:text-slate-100">{quote.quoteNumber}</div>
            <div className="text-xs text-slate-600 dark:text-slate-300">
              Date: <strong className="text-slate-800 dark:text-slate-100">{formatDate(quote.createdAt)}</strong>
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Validity: <strong>15 Days</strong>
            </div>
          </div>
        </div>

        {/* Customer & Relocation Route Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50/80 dark:bg-slate-950/80 p-4 rounded-xl border border-slate-200/80 dark:border-slate-700/80">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Quotation Prepared For
            </span>
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100 mt-0.5">{quote.customerName}</div>
            <div className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1 font-mono mt-0.5">
              <Phone className="w-3 h-3 text-slate-400" />
              <span>+91 {quote.customerPhone}</span>
            </div>
          </div>

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Relocation Route & Schedule
            </span>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200 mt-1 flex items-start gap-1">
              <MapPin className="w-3.5 h-3.5 text-brand-600 dark:text-brand-300 shrink-0 mt-0.5" />
              <span>
                <strong>Origin (From):</strong> {quote.movingFrom}
              </span>
            </div>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200 mt-1 flex items-start gap-1">
              <MapPin className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-300 shrink-0 mt-0.5" />
              <span>
                <strong>Destination (To):</strong> {quote.movingTo}
              </span>
            </div>
            <div className="text-xs font-medium text-slate-700 dark:text-slate-200 mt-1 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span>
                <strong>Target Move Date:</strong> {quote.moveDate || "To be confirmed upon booking"}
              </span>
            </div>
          </div>

          {(quote.lead?.service || quote.lead?.moveType) && (
            <div className="col-span-1 sm:col-span-2 bg-white dark:bg-slate-900 p-2.5 rounded-lg border border-slate-200/70 dark:border-slate-700/70 flex flex-wrap gap-6 text-xs">
              {quote.lead?.service && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-300 block">
                    Service Requested
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{quote.lead.service}</span>
                </div>
              )}
              {quote.lead?.moveType && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-300 block">
                    Move Category
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">{quote.lead.moveType}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Inventory Articles Table (if items added) */}
        {inventory.length > 0 && (
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Goods & Articles Included for Relocation
            </h4>
            <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-x-auto">
              <table className="w-full text-xs min-w-[440px]">
                <thead className="bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-300 font-semibold border-b border-slate-200 dark:border-slate-700">
                  <tr>
                    <th className="py-2 px-3 text-left w-12">#</th>
                    <th className="py-2 px-3 text-left">Article Description</th>
                    <th className="py-2 px-3 text-center w-24">Quantity</th>
                    <th className="py-2 px-3 text-right w-28">Est. Volume</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {inventory.map((item, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/50">
                      <td className="py-2 px-3 text-slate-400 font-mono">{idx + 1}</td>
                      <td className="py-2 px-3 font-medium text-slate-800 dark:text-slate-100">{item.name}</td>
                      <td className="py-2 px-3 text-center font-mono font-bold text-slate-700 dark:text-slate-200">
                        {item.qty}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-slate-500 dark:text-slate-400">
                        {item.cft * item.qty} CFT
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Professional Charge Breakdown Sheet */}
        <div className="space-y-2 print-avoid-break">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Professional Charge Breakdown
          </h4>
          <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            <div className="flex justify-between py-2.5 px-4 bg-slate-50/50 dark:bg-slate-950/50 font-medium">
              <span className="text-slate-700 dark:text-slate-200">Safe Highway Container Transport Freight</span>
              <span className="font-mono font-semibold">
                ₹{quote.transportCharges.toLocaleString("en-IN")}
              </span>
            </div>
            <div className="flex justify-between py-2.5 px-4">
              <span className="text-slate-600 dark:text-slate-300">
                Multi-layer Protective Packing Materials & Labor
              </span>
              <span className="font-mono">₹{quote.packagingCharges.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between py-2.5 px-4">
              <span className="text-slate-600 dark:text-slate-300">Skilled Loading Operations</span>
              <span className="font-mono">₹{quote.loadingCharges.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between py-2.5 px-4">
              <span className="text-slate-600 dark:text-slate-300">Unloading & Placement at Destination</span>
              <span className="font-mono">₹{quote.unloadingCharges.toLocaleString("en-IN")}</span>
            </div>
            {quote.insuranceCharges > 0 && (
              <div className="flex justify-between py-2.5 px-4">
                <span className="text-slate-600 dark:text-slate-300">
                  Transit Insurance Cover (Declared Goods Value: ₹
                  {quote.insuranceDeclaredValue?.toLocaleString("en-IN") || "-"})
                </span>
                <span className="font-mono">
                  ₹{quote.insuranceCharges.toLocaleString("en-IN")}
                </span>
              </div>
            )}
            {quote.discount > 0 && (
              <div className="flex justify-between py-2.5 px-4 text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/50">
                <span className="font-medium">Special Promotional Discount</span>
                <span className="font-mono font-bold">
                  -₹{quote.discount.toLocaleString("en-IN")}
                </span>
              </div>
            )}
            <div className="flex justify-between py-2.5 px-4 bg-slate-50 dark:bg-slate-950 font-semibold">
              <span className="text-slate-800 dark:text-slate-100">Taxable Subtotal</span>
              <span className="font-mono text-slate-900 dark:text-slate-100">
                ₹{(quote.totalAmount - (quote.gstAmount || 0)).toLocaleString("en-IN")}
              </span>
            </div>
            {quote.gstRate > 0 && (
              <div className="flex justify-between py-2.5 px-4 text-slate-700 dark:text-slate-200">
                <span>Goods & Service Tax (GST {quote.gstRate}%)</span>
                <span className="font-mono font-semibold">
                  ₹{quote.gstAmount.toLocaleString("en-IN")}
                </span>
              </div>
            )}
            <div className="flex justify-between py-3 px-4 bg-brand-50/80 dark:bg-brand-950/80 text-brand-900 dark:text-brand-300 text-sm font-black border-t-2 border-brand-200 dark:border-brand-800">
              <span>Total Estimated Investment (All-Inclusive)</span>
              <span className="font-mono text-base text-brand-700 dark:text-brand-300">
                ₹{quote.totalAmount.toLocaleString("en-IN")}
              </span>
            </div>
          </div>
        </div>

        {/* Banking Details & Terms */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 print-avoid-break">
          <div className="bg-slate-50/60 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70 space-y-1">
            <h5 className="font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-1">
              Payment & Bank Details
            </h5>
            <p>
              Bank: <strong>{company.bankDetails?.bankName || "State Bank of India"}</strong>
            </p>
            <p>
              Official UPI ID: <strong>{company.upi?.id || company.bankDetails?.upiId || "1stompackers@sbi"}</strong>
            </p>
            {isRealAccount ? (
              <>
                <p>Account: <strong>{company.bankDetails.accountNumber}</strong></p>
                <p>IFSC: <strong>{company.bankDetails.ifsc}</strong></p>
              </>
            ) : (
              <p className="text-slate-500 dark:text-slate-400 italic">
                Direct NEFT / RTGS account details will be shared on booking confirmation.
              </p>
            )}
            <p className="text-[10px] text-slate-500 dark:text-slate-400 pt-0.5">
              Payment Terms: 50% advance at loading, 50% balance before unloading.
            </p>
          </div>

          <div className="bg-slate-50/60 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200/70 dark:border-slate-700/70 space-y-1">
            <h5 className="font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider mb-1">
              Terms & Conditions
            </h5>
            <ul className="list-disc pl-4 space-y-0.5 text-slate-600 dark:text-slate-300">
              {(company.terms?.quotation || [
                "Quotation is valid for 15 days from the date of issue.",
                "Toll tax, octroi, parking & state entry tax will be charged as actual if applicable.",
                "Transit Insurance will be charged extra at 3% on declared goods value.",
                "Packing materials remain company property unless explicitly purchased."
              ]).slice(0, 4).map((term, i) => (
                <li key={i}>{term}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Computer-Generated Document Notice (No signature needed) */}
        <div className="pt-6 border-t border-slate-200 dark:border-slate-700 text-center text-xs text-slate-500 dark:text-slate-400 space-y-1 print-avoid-break">
          <p className="font-semibold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
            This is a computer-generated quotation and does not require any signature or seal.
          </p>
          <p className="text-[11px] text-slate-400">
            {company.name} • Patna, Bihar • Helpline: +91 7033488691 • Email: hello@omrudrapackersandmovers.com
          </p>
        </div>
      </div>

      {/* Convert to Job Modal */}
      {isJobModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full p-4 sm:p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto border border-slate-100 dark:border-slate-800">
            <div className="flex justify-between items-center pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Truck className="w-5 h-5 text-brand-600 dark:text-brand-300" />
                <h3 className="font-bold text-slate-900 dark:text-slate-100 text-base">
                  Convert Quotation to Active Job
                </h3>
              </div>
              <button
                onClick={() => setIsJobModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {convertError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{convertError}</span>
              </div>
            )}

            <form onSubmit={handleConvertToJob} className="space-y-3.5 text-xs">
              <FormField label="Scheduled Moving Date" required error={modalErrors.scheduledDate}>
                <input
                  type="date"
                  value={jobForm.scheduledDate}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, scheduledDate: e.target.value })
                  }
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm focus:border-brand-500 outline-none"
                />
              </FormField>

              <FormField label="Preferred Time Slot">
                <Select
                  value={jobForm.scheduledTime}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, scheduledTime: e.target.value })
                  }
                  buttonClassName="bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600"
                >
                  {["06:00 AM","07:00 AM","08:00 AM","09:00 AM","10:00 AM","11:00 AM","12:00 PM","01:00 PM","02:00 PM","03:00 PM","04:00 PM","05:00 PM"].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </Select>
              </FormField>

              <FormField label="Allocated Vehicle" required error={modalErrors.vehicleAssigned}>
                {availableVehicles.filter((v) => v.status !== "retired").length === 0 ? (
                  <div className="w-full px-3 py-2 border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950 rounded-xl text-xs text-amber-700 dark:text-amber-300">
                    No vehicles added yet - add vehicles in Fleet section first.
                  </div>
                ) : (
                  <Select
                    value=""
                    placeholder="-- Select from fleet --"
                    onChange={(e) => {
                      const v = availableVehicles.find((v) => v.id === parseInt(e.target.value));
                      if (v) setJobForm({
                        ...jobForm,
                        vehicleAssigned: `${v.vehicleNumber} (${v.vehicleType})`,
                        driverName: v.defaultDriverName || jobForm.driverName,
                        driverPhone: v.defaultDriverPhone || jobForm.driverPhone,
                      });
                    }}
                    buttonClassName="bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600"
                  >
                    <option value="">-- Select from fleet --</option>
                    {availableVehicles.filter((v) => v.status !== "retired").map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.vehicleNumber} - {v.vehicleType} [{v.status}]
                      </option>
                    ))}
                  </Select>
                )}
                {jobForm.vehicleAssigned && (
                  <div className="mt-1.5 px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl text-xs text-slate-700 dark:text-slate-200 flex justify-between items-center">
                    <span>{jobForm.vehicleAssigned}</span>
                    <button type="button" onClick={() => setJobForm({ ...jobForm, vehicleAssigned: "" })} className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 font-bold ml-2">×</button>
                  </div>
                )}
              </FormField>

              <div className="grid grid-cols-2 gap-3">
                <FormField label="Primary Driver Name" required error={modalErrors.driverName}>
                  <input
                    type="text"
                    value={jobForm.driverName}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, driverName: e.target.value })
                    }
                    placeholder="Driver Name"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm focus:border-brand-500 outline-none"
                  />
                </FormField>
                <FormField label="Driver Phone" error={modalErrors.driverPhone}>
                  <input
                    type="tel"
                    maxLength={10}
                    value={jobForm.driverPhone}
                    onChange={(e) =>
                      setJobForm({ ...jobForm, driverPhone: e.target.value })
                    }
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm font-mono focus:border-brand-500 outline-none"
                  />
                </FormField>
              </div>

              <FormField label="Crew Members">
                <div className="space-y-1.5">
                  {allStaff.filter((s) => s.status !== "inactive").length === 0 ? (
                    <div className="px-3 py-2 border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950 rounded-xl text-xs text-amber-700 dark:text-amber-300">
                      No crew added yet - add staff in Team section.
                    </div>
                  ) : (
                    <Select
                      value=""
                      placeholder="+ Add crew member from team..."
                      onChange={(e) => {
                        if (!e.target.value) return;
                        const s = allStaff.find((s) => s.id === parseInt(e.target.value));
                        if (!s) return;
                        const entry = `${s.name} (${s.role})`;
                        const current = jobForm.crewMembers ? jobForm.crewMembers.split(", ").filter(Boolean) : [];
                        if (!current.includes(entry)) {
                          setJobForm({ ...jobForm, crewMembers: [...current, entry].join(", ") });
                        }
                      }}
                      buttonClassName="bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600"
                    >
                      <option value="">+ Add crew member from team...</option>
                      {allStaff.filter((s) => s.status !== "inactive").map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name} - {s.role} [{s.status}]
                        </option>
                      ))}
                    </Select>
                  )}
                  {jobForm.crewMembers && (
                    <div className="p-2 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] text-slate-700 dark:text-slate-200 flex justify-between items-start gap-2">
                      <span>{jobForm.crewMembers}</span>
                      <button type="button" onClick={() => setJobForm({ ...jobForm, crewMembers: "" })} className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 font-bold shrink-0">Clear</button>
                    </div>
                  )}
                </div>
              </FormField>


              <FormField label="Special Handling Instructions">
                <textarea
                  rows={2}
                  value={jobForm.specialNotes}
                  onChange={(e) =>
                    setJobForm({ ...jobForm, specialNotes: e.target.value })
                  }
                  placeholder="Fragile items, mirror, floor climbing without lift, etc."
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm focus:border-brand-500 outline-none"
                />
              </FormField>

              <button
                type="submit"
                disabled={converting}
                className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm rounded-xl transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {converting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating Active Job Record...</span>
                  </>
                ) : (
                  <span>Confirm & Create Active Job</span>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-slate-100 dark:border-slate-800 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-300 flex items-center justify-center border border-rose-100 dark:border-rose-800 shrink-0">
                <Trash2 className="w-6 h-6" />
              </div>
              <button
                onClick={() => setIsDeleteModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                Delete Quotation?
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Are you sure you want to permanently delete quotation{" "}
                <span className="font-mono font-bold text-slate-800 dark:text-slate-100">{quote.quoteNumber}</span> for{" "}
                <span className="font-semibold text-slate-800 dark:text-slate-100">{quote.customerName}</span>? This action cannot be undone.
              </p>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-xs space-y-1">
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Quotation Value:</span>
                <span className="font-mono font-bold text-slate-900 dark:text-slate-100">₹{Number(quote.totalAmount || 0).toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Moving Route:</span>
                <span className="font-medium text-slate-800 dark:text-slate-100 truncate max-w-[200px]">{quote.movingFrom} ➔ {quote.movingTo}</span>
              </div>
            </div>

            {deleteError && (
              <div className="p-3 bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
                <span>{deleteError}</span>
              </div>
            )}

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleting}
                className="flex-1 py-2.5 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-700 text-white font-semibold rounded-xl text-xs shadow-xs shadow-rose-500/20 transition-all cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-70"
              >
                {deleting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Deleting...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Delete Quote</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default QuoteDetail;
