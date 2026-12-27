import { MapPin, Truck, Package, ShieldCheck, PhoneCall } from "lucide-react";

const items = [
  { icon: MapPin, strong: "Patna", text: "head office" },
  { icon: Package, strong: "Multi-layer", text: "packing care" },
  { icon: Truck, strong: "Home & office", text: "shifting" },
  { icon: ShieldCheck, strong: "Car & bike", text: "transport" },
  { icon: PhoneCall, strong: "Free quotes", text: "direct team support" },
];

export default function TrustBar() {
  return (
    <section className="bg-white border-b border-border py-5 sm:py-6" aria-label="Plan your move with confidence">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-wrap items-center justify-center lg:justify-between gap-x-6 gap-y-3.5">
        {items.map(({ icon: Icon, strong, text }) => (
          <div key={strong} className="inline-flex items-center gap-2.5 text-sm text-text">
            <span className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Icon size={17} aria-hidden="true" />
            </span>
            <span className="leading-snug">
              <strong className="font-bold text-text">{strong}</strong>{" "}
              <span className="text-text-muted">{text}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}
