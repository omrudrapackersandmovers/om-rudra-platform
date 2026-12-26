import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, Receipt, Building2, Calculator, AlertCircle, Loader2, Truck } from "lucide-react";
import { useCreateInvoiceMutation } from "../../../../store/apiSlices/invoicesApiSlice";
import { useGetJobByIdQuery } from "../../../../store/apiSlices/jobsApiSlice";
import { useGetSettingsQuery } from "../../../../store/apiSlices/settingsApiSlice";
import { FormField } from "../../../../components/FormField";
import { useUnsavedChanges } from "../../../../hooks/useUnsavedChanges";
import { Select } from "../../shared/components/Select";

const InvoiceBuilder = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { setIsDirty, confirmNavigation, UnsavedModal } = useUnsavedChanges(navigate);

  const jobId = searchParams.get("jobId") || "";
  const { data: job } = useGetJobByIdQuery(jobId, { skip: !jobId });
  const { data: dbSettings } = useGetSettingsQuery();

  const [customerName, setCustomerName] = useState(searchParams.get("name") || "");
  const [customerPhone, setCustomerPhone] = useState(searchParams.get("phone") || "");
  const [customerGstin, setCustomerGstin] = useState("");
  const [pickupAddress, setPickupAddress] = useState(searchParams.get("pickup") || "");
  const [deliveryAddress, setDeliveryAddress] = useState(searchParams.get("delivery") || "");
  const [sacCodeOverride, setSacCodeOverride] = useState(null);
  const sacCode = sacCodeOverride ?? dbSettings?.sacCode ?? "9965";

  const [subtotal, setSubtotal] = useState("");
  const [gstRate, setGstRate] = useState(18); // 0, 5, 18
  const [advancePaid, setAdvancePaid] = useState("");
  const [paymentMode, setPaymentMode] = useState("UPI");

  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");

  const [createInvoice, { isLoading: saving }] = useCreateInvoiceMutation();

  const handleFieldChange = (setter) => (e) => {
    setIsDirty(true);
    setter(e.target.value);
  };

  // Calculations
  const gstAmount = Math.round(((Number(subtotal) || 0) * (Number(gstRate) || 0)) / 100);
  const totalAmount = (Number(subtotal) || 0) + gstAmount;
  const balanceDue = Math.max(0, totalAmount - (Number(advancePaid) || 0));

  const validate = () => {
    const errs = {};
    if (!customerName.trim()) errs.customerName = "Customer name is required";
    if (!customerPhone.trim()) {
      errs.customerPhone = "Phone number is required";
    } else if (!/^\d{10}$/.test(customerPhone.trim())) {
      errs.customerPhone = "Must be a 10-digit mobile number";
    }
    if (!pickupAddress.trim()) errs.pickupAddress = "Pickup address is required";
    if (!deliveryAddress.trim()) errs.deliveryAddress = "Delivery address is required";
    if (!Number.isFinite(Number(subtotal)) || Number(subtotal) <= 0) errs.subtotal = "Subtotal must be greater than 0";
    if (!Number.isFinite(Number(advancePaid)) || Number(advancePaid) < 0) errs.advancePaid = "Advance payment cannot be negative";
    else if (Number(advancePaid) > totalAmount) errs.advancePaid = "Advance payment cannot exceed the invoice total";
    const normalizedGstin = customerGstin.trim().toUpperCase();
    if (normalizedGstin && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(normalizedGstin)) {
      errs.customerGstin = "Invalid GSTIN format (e.g. 20AAAAA0000A1Z5)";
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    try {
      const payload = {
        jobId: jobId ? Number(jobId) : undefined,
        quoteId: job?.quoteId ? Number(job.quoteId) : undefined,
        customerName,
        customerPhone,
        customerGstin: customerGstin.trim().toUpperCase() || undefined,
        pickupAddress,
        deliveryAddress,
        sacCode,
        subtotal: Number(subtotal) || 0,
        gstRate: Number(gstRate) || 0,
        gstAmount,
        totalAmount,
        advancePaid: Number(advancePaid) || 0,
        balanceDue,
        paymentMode,
      };

      const res = await createInvoice(payload).unwrap();
      setIsDirty(false);
      navigate(`/invoices/${res.invoice.id}`);
    } catch (err) {
      setSubmitError(err.data?.error || err.message || "Failed to generate invoice");
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <UnsavedModal />

      <div className="print:hidden"><button aria-label="Back"
            type="button"
            onClick={() => confirmNavigation(jobId ? `/jobs/${jobId}` : "/invoices")}
            className="inline-flex items-center gap-1.5 self-start px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          <span>Back</span></button></div>
      {/* Top Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 shadow-2xs">
        <div className="flex items-center gap-2.5 sm:gap-3">

          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">Create GST Tax Invoice</h2>
            <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400">Official moving invoice with HSN/SAC code & UPI QR code</p>
          </div>
        </div>

        {jobId ? (
          <div className="flex items-center gap-2 bg-brand-50 dark:bg-brand-950 text-brand-800 dark:text-brand-300 border border-brand-200/80 dark:border-brand-800/80 px-3 py-1.5 rounded-xl text-xs font-semibold self-start sm:self-auto">
            <Truck className="w-4 h-4 text-brand-600 dark:text-brand-300 shrink-0" />
            <span>Linked to Job #{jobId}</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-amber-50 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-200/80 dark:border-amber-800/80 px-3 py-1.5 rounded-xl text-xs font-semibold self-start sm:self-auto">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-300 shrink-0" />
            <span>Standalone Invoice</span>
          </div>
        )}
      </div>

      {/* Submit Error Banner */}
      {submitError && (
        <div className="p-3.5 bg-rose-50 dark:bg-rose-950 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-700 dark:text-rose-300 font-medium flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
            <span>{submitError}</span>
          </div>
          <button onClick={() => setSubmitError("")} className="text-rose-500 hover:text-rose-700 dark:hover:text-rose-300 font-bold">×</button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Customer & Route */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-4 sm:p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-brand-600 dark:text-brand-300" />
            <span>Bill To & Relocation Addresses</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            <FormField label="Customer / Company Name" required error={errors.customerName}>
              <input
                type="text"
                placeholder="Enter customer / company name"
                value={customerName}
                onChange={handleFieldChange(setCustomerName)}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              />
            </FormField>

            <FormField label="Phone Number" required error={errors.customerPhone}>
              <input
                type="tel"
                maxLength={10}
                value={customerPhone}
                onChange={handleFieldChange(setCustomerPhone)}
                placeholder="10-digit mobile"
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm font-mono focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              />
            </FormField>

            <FormField label="Customer GSTIN (Optional - Corporate Claims)" error={errors.customerGstin}>
              <input
                type="text"
                value={customerGstin}
                onChange={(e) => {
                  setCustomerGstin(e.target.value.toUpperCase());
                  setIsDirty(true);
                }}
                placeholder="e.g. 20AAAAA0000A1Z5"
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm font-mono uppercase focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              />
            </FormField>

            <FormField label="HSN / SAC Code">
              <input
                type="text"
                placeholder="Enter HSN / SAC code"
                value={sacCode}
                onChange={handleFieldChange(setSacCodeOverride)}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm font-mono focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              />
            </FormField>

            <FormField label="Pickup Address" required error={errors.pickupAddress}>
              <input
                type="text"
                placeholder="Enter complete pickup address"
                value={pickupAddress}
                onChange={handleFieldChange(setPickupAddress)}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              />
            </FormField>

            <FormField label="Delivery Address" required error={errors.deliveryAddress}>
              <input
                type="text"
                placeholder="Enter complete delivery address"
                value={deliveryAddress}
                onChange={handleFieldChange(setDeliveryAddress)}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl text-xs sm:text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              />
            </FormField>
          </div>
        </div>

        {/* Amount & Payments */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 p-5 shadow-2xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
            <span>Charges & Payment Breakdown</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <FormField label="Total Shifting Charges (Subtotal ₹)" required error={errors.subtotal}>
              <input
                type="number"
                min="1"
                placeholder="Enter total shifting charges"
                value={subtotal}
                onChange={handleFieldChange(setSubtotal)}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl font-mono text-xs sm:text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              />
            </FormField>

            <FormField label="GST Tax Rate Applicable">
              <div className="flex gap-2">
                {[0, 5, 18].map((rate) => (
                  <button
                    type="button"
                    key={rate}
                    onClick={() => {
                      setIsDirty(true);
                      setGstRate(rate);
                    }}
                    className={`flex-1 py-2.5 rounded-xl font-bold transition-all cursor-pointer ${
                      gstRate === rate
                        ? "bg-brand-600 text-white shadow-xs"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700"
                    }`}
                  >
                    {rate}%
                  </button>
                ))}
              </div>
            </FormField>

            <FormField label="Advance Paid Amount (₹)" error={errors.advancePaid}>
              <input
                type="number"
                min="0"
                placeholder="0 if no advance payment received"
                value={advancePaid}
                onChange={handleFieldChange(setAdvancePaid)}
                className="w-full px-3.5 py-2.5 border border-slate-300 dark:border-slate-600 rounded-xl font-mono text-xs sm:text-sm focus:border-brand-500 focus:ring-1 focus:ring-brand-500 outline-none"
              />
            </FormField>

            <FormField label="Advance Payment Mode">
              <Select
                value={paymentMode}
                onChange={handleFieldChange(setPaymentMode)}
                buttonClassName="bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600"
              >
                <option value="UPI">UPI</option>
                <option value="Bank Transfer / NEFT">Bank Transfer / NEFT</option>
                <option value="Cash">Cash</option>
                <option value="Cheque">Cheque</option>
              </Select>
            </FormField>
          </div>

          {/* Real-time Summary Box */}
          <div className="bg-slate-900 text-white rounded-xl p-4 space-y-2 text-xs">
            <div className="flex justify-between text-slate-300">
              <span>Subtotal:</span>
              <span className="font-mono font-medium">₹{Number(subtotal).toLocaleString("en-IN")}</span>
            </div>
            {gstRate > 0 && (
              <div className="flex justify-between text-slate-300">
                <span>GST ({gstRate}%):</span>
                <span className="font-mono font-medium">₹{gstAmount.toLocaleString("en-IN")}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-slate-800">
              <span>Total Invoice Amount:</span>
              <span className="font-mono">₹{totalAmount.toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-xs text-emerald-400">
              <span>Advance Paid:</span>
              <span className="font-mono">₹{Number(advancePaid).toLocaleString("en-IN")}</span>
            </div>
            <div className="flex justify-between text-sm font-black text-amber-400 pt-2 border-t border-slate-800">
              <span>Balance Due on Delivery:</span>
              <span className="font-mono">₹{balanceDue.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full py-3.5 bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm rounded-xl shadow-md shadow-brand-500/20 transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Generating Tax Invoice...</span>
            </>
          ) : (
            <>
              <Receipt className="w-4 h-4" />
              <span>Generate Official Tax Invoice</span>
            </>
          )}
        </button>
      </form>
    </div>
  );
};

export default InvoiceBuilder;
