import { useState } from "react";
import BiltyDetails from "./BiltyDetails";
import { useParams, useNavigate } from "react-router";
import {
  ArrowLeft,
  Printer,
  MessageSquare,
  Truck,
  ShieldCheck,
  Building2,
  FileText,
  Download,
} from "lucide-react";
import { useGetBiltyByIdQuery } from "../../../../store/apiSlices/biltiesApiSlice";
import { useGetSettingsQuery } from "../../../../store/apiSlices/settingsApiSlice";
import { companyConfig, getDocumentCompanyName } from "../../../../configs/company.config";
import { normalizeWhatsAppDigits } from "../../shared/utils/phone";

const BiltyView = () => {
  const { id } = useParams();
  const [copyType, setCopyType] = useState("Consignor copy");
  const navigate = useNavigate();

  const { data: bilty, isLoading: loading } = useGetBiltyByIdQuery(id);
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

  const formatDate = (dateStr) => {
    if (!dateStr || dateStr === "CURRENT_TIMESTAMP" || dateStr === "null" || dateStr === "undefined") {
      return "-";
    }
    try {
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return new Date(`${dateStr}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
      const s = dateStr.includes("T") ? dateStr : dateStr.replace(" ", "T") + "Z";
      const d = new Date(s);
      return isNaN(d.getTime())
        ? (dateStr.length > 20 ? "-" : dateStr)
        : d.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
          });
    } catch {
      return "-";
    }
  };

  const handleDownloadPdf = () => {
    const prevTitle = document.title;
    document.title = `Bilty-${bilty?.lrNumber || "LR"}-${(bilty?.consignorName || "Consignor").replace(/[^a-zA-Z0-9]/g, "-")}`;
    window.print();
    setTimeout(() => {
      document.title = prevTitle;
    }, 1000);
  };

  if (loading) {
    return <div className="text-center py-12 text-slate-400 text-sm">Loading consignment note...</div>;
  }

  if (!bilty) {
    return <div className="text-center py-12 text-rose-500 text-sm">Bilty not found.</div>;
  }

  const whatsAppMessage = `*Official Consignment Note (LR/Bilty) from ${company.name || "Om Rudra Packers and Movers"}*
LR No: ${bilty.lrNumber}
Truck No: ${bilty.truckNumber}
Driver: ${bilty.driverName} (${bilty.driverPhone || "N/A"})
From: ${bilty.fromCity} ➔ To: ${bilty.toCity}
Packages: ${bilty.packagesCount} units
Freight: ₹${bilty.freightAmount.toLocaleString("en-IN")} (${bilty.freightStatus.toUpperCase()})
Risk: ${bilty.riskType.toUpperCase().replace("_", " ")}
-----------------------------
Emergency Transport Helpline: ${company.phone || "+91 7033488691"}`;

  return (
    <div className="print-document-page space-y-6 pb-10 max-w-5xl mx-auto">
      <div className="print:hidden"><button
          onClick={() => navigate("/bilties")}
          className="inline-flex items-center gap-1.5 self-start px-2 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-brand-600 dark:hover:text-brand-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Bilties List</span>
        </button></div>
      {/* Top Bar (Hidden in Print) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 print:hidden bg-white dark:bg-slate-900 sm:bg-transparent p-3 sm:p-0 rounded-2xl border sm:border-0 border-slate-200/80 dark:border-slate-700/80 shadow-2xs sm:shadow-none">


        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <button type="button" onClick={() => navigate(`/bilties/${id}/edit`)} className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold">Edit / record delivery</button>
          <label className="text-xs">Print copy
            <select aria-label="Print copy" value={copyType} onChange={event => setCopyType(event.target.value)} className="ml-2 p-2 rounded-xl border border-slate-300 bg-white dark:bg-slate-900">
              {["Consignor copy", "Consignee copy", "Transporter copy"].map(copy => <option key={copy}>{copy}</option>)}
            </select>
          </label>
          <button
            onClick={handleDownloadPdf}
            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-xl shadow-xs transition-colors cursor-pointer"
            title="Download Bilty as PDF"
          >
            <Download className="w-4 h-4 text-white" />
            <span>Download PDF</span>
          </button>

          <a
            href={`https://wa.me/${normalizeWhatsAppDigits(bilty.consignorPhone)}?text=${encodeURIComponent(
              whatsAppMessage
            )}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 py-2 px-3 bg-emerald-50 dark:bg-emerald-950 hover:bg-emerald-100 dark:hover:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/80 font-semibold text-xs rounded-xl transition-colors text-center"
          >
            <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-300" />
            <span>WhatsApp</span>
          </a>
        </div>
      </div>

      {/* Official Lorry Receipt / Bilty Printable Sheet */}
      <div className="print-document bg-white dark:bg-slate-900 rounded-2xl p-3.5 sm:p-8 shadow-sm space-y-5 print:shadow-none print:p-4">
        <p className="text-right text-[10px] uppercase font-bold text-slate-500">{copyType}</p>
        {bilty.hazardousGoods && <p className="font-bold text-brand-700 text-sm">DANGEROUS AND HAZARDOUS GOODS</p>}
        {/* Centered Brand Logo at Top */}
        <div className="flex justify-center items-center pb-2">
          <img
            src={company.logo?.print || "/brand/lockup-red-1080.png"}
            alt={company.name || "Company Logo"}
            className="h-14 sm:h-16 w-auto object-contain max-w-60 drop-shadow-xs dark:hidden print:block"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <img
            src={company.logo?.reverse || "/brand/lockup-reverse.svg"}
            alt={company.name || "Company Logo"}
            className="hidden dark:block print:hidden h-14 sm:h-16 w-auto object-contain max-w-60 drop-shadow-xs"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
        </div>

        {/* LR Top Header Row (Data on Both Sides) */}
        <div className="border-b-2 border-slate-800 pb-4 flex flex-col sm:flex-row justify-between items-start gap-4">
          <div className="space-y-1 text-left max-w-md">
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 uppercase tracking-tight leading-tight">
              {company.name || "Om Rudra Packers and Movers"}
            </h1>
            <p className="text-[11px] font-semibold text-brand-800 dark:text-brand-300">
              GOVT. REGD. PACKERS & HIGHWAY TRANSPORT CONTRACTORS (IBA APPROVED)
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-snug">
              {company.headOffice?.address
                ? `${company.headOffice.address}, ${company.headOffice.city}, ${company.headOffice.state} - ${company.headOffice.pincode}`
                : "Ram Krishna Nagar, Soranpur, Goraiya Asthan, Patna, Bihar - 800027"}
            </p>
            <div className="pt-1 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-300">
              <p>Phone: <strong className="text-slate-900 dark:text-slate-100">{company.phone || "+91 7033488691"}</strong></p>
              <p>Email: <strong className="text-slate-900 dark:text-slate-100">{company.email || "hello@omrudrapackersandmovers.com"}</strong></p>
              <p>Web: <strong className="text-slate-900 dark:text-slate-100">{company.website?.replace(/^https?:\/\//, "") || "omrudrapackersandmovers.com"}</strong></p>
            </div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-100 pt-0.5 font-mono">
              {isRealGstin ? `GSTIN: ${company.gstin} ${isRealPan ? `| PAN: ${company.pan}` : ""}` : "Govt Approved Transport Carrier"}
            </p>
          </div>

          <div className="sm:text-right p-2 rounded-xl bg-slate-50 dark:bg-slate-950 min-w-44 shrink-0">
            <span className="block text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400">
              CONSIGNMENT NOTE (LR)
            </span>
            <p className="text-base font-black font-mono text-brand-900 dark:text-brand-300">{bilty.lrNumber}</p>
            <p className="text-xs text-slate-700 dark:text-slate-200 font-semibold">
              Date: {formatDate(bilty.documentDate || bilty.createdAt)}
            </p>
          </div>
        </div>

        {/* Consignor & Consignee Columns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border border-slate-300 dark:border-slate-600 rounded-xl p-3 text-xs">
          <div className="border-b sm:border-b-0 sm:border-r border-slate-200 dark:border-slate-700 pb-3 sm:pb-0 sm:pr-3 space-y-1">
            <span className="bg-slate-800 text-white font-bold text-[10px] px-2 py-0.5 rounded uppercase">
              CONSIGNOR (SENDER)
            </span>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 pt-1">{bilty.consignorName}</p>
            <p className="text-slate-600 dark:text-slate-300">Phone: <span className="font-mono">{bilty.consignorPhone}</span></p>
            <p className="text-slate-700 dark:text-slate-200">From City: <span className="font-bold">{bilty.fromCity}</span></p>
            <p className="text-slate-600 dark:text-slate-300">Pickup Address: {bilty.consignorAddress}</p>
          </div>

          <div className="space-y-1 sm:pl-2">
            <span className="bg-slate-800 text-white font-bold text-[10px] px-2 py-0.5 rounded uppercase">
              CONSIGNEE (RECEIVER)
            </span>
            <p className="text-sm font-bold text-slate-900 dark:text-slate-100 pt-1">{bilty.consigneeName}</p>
            <p className="text-slate-600 dark:text-slate-300">Phone: <span className="font-mono">{bilty.consigneePhone}</span></p>
            <p className="text-slate-700 dark:text-slate-200">To City: <span className="font-bold">{bilty.toCity}</span></p>
            <p className="text-slate-600 dark:text-slate-300">Delivery Address: {bilty.consigneeAddress}</p>
          </div>
        </div>

        {/* Vehicle & Highway Details Bar */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-xl p-3 text-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">Vehicle Reg No.</span>
            <span className="font-black font-mono text-sm text-slate-900 dark:text-slate-100">{bilty.truckNumber}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">Driver Name</span>
            <span className="font-bold text-slate-900 dark:text-slate-100">{bilty.driverName}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">Driver Mobile</span>
            <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{bilty.driverPhone || "N/A"}</span>
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase block">Risk Coverage</span>
            <span className="font-bold text-amber-700 dark:text-amber-300 uppercase">{bilty.riskType.replace("_", " ")}</span>
          </div>
        </div>

        {/* Goods Description & Packages */}
        <div className="border border-slate-300 dark:border-slate-600 rounded-xl overflow-x-auto text-xs">
          <table className="w-full text-left min-w-[500px]">
            <thead className="bg-slate-800 text-white font-semibold">
              <tr>
                <th className="py-2 px-3">No. of Pkgs</th>
                <th className="py-2 px-3">Description of Goods (Said to Contain)</th>
                <th className="py-2 px-3 text-right">Declared Value (₹)</th>
                <th className="py-2 px-3 text-right">Freight Charges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-slate-800 dark:text-slate-100">
              <tr>
                <td className="py-3 px-3 font-mono font-bold text-sm">{bilty.packagesCount} {bilty.packageType || "Packages"}</td>
                <td className="py-3 px-3">
                  <p className="font-semibold">{bilty.goodsDescription}</p>

                </td>
                <td className="py-3 px-3 text-right font-mono font-bold">
                  ₹{bilty.declaredValue.toLocaleString("en-IN")}
                </td>
                <td className="py-3 px-3 text-right font-mono">
                  <span className="block font-black text-sm text-slate-900 dark:text-slate-100">
                    ₹{bilty.freightAmount.toLocaleString("en-IN")}
                  </span>
                  <span className="text-[10px] font-bold uppercase text-brand-700 dark:text-brand-300">
                    [{bilty.freightStatus.replace("_", " ")}]
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <BiltyDetails bilty={bilty} />

        {/* Legal Terms & Signatures */}
        <div className="space-y-4 pt-2 print-avoid-break">
          <div className="text-[10px] text-slate-500 dark:text-slate-400 space-y-0.5 border-t border-slate-200 dark:border-slate-700 pt-2">
            <p className="font-bold text-slate-700 dark:text-slate-200">NOTICE & CONDITIONS:</p>
            <ul className="list-disc pl-4 space-y-0.5">
              {(company.terms?.bilty || [
                "Consignment is carried strictly under Carrier by Road Act.",
                "Goods carried at Owner's risk unless Transit Insurance receipt is attached.",
                "Consignee must inspect all packages at delivery before signing receipt.",
                "No claims entertained after delivery verification is signed."
              ]).map((term, i) => (
                <li key={i}>{term}</li>
              ))}
            </ul>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-4 pt-6 text-center text-[11px] font-bold text-slate-700 dark:text-slate-200">
            <div className="border-t border-slate-400 pt-1">
              Consignor / Sender Signature
            </div>
            <div className="border-t border-slate-400 pt-1">
              Driver Signature
            </div>
            <div className="border-t border-slate-400 pt-1">Receiver Signature / Stamp</div>
            <div className="border-t border-slate-400 pt-1">
              For {company.name || "Om Rudra Packers and Movers"}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BiltyView;
