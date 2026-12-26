import { useEffect, useState } from "react";
import NumberFlowLib from "@number-flow/react";

/**
 * KPI numeric flow wrapper around @number-flow/react.
 * Starts at 0 on mount so values smoothly roll up from 0 to their actual value
 * on page load, and smoothly transitions on subsequent live updates.
 */
const NumberFlow = ({
  value = 0,
  prefix = "",
  suffix = "",
  locale = "en-IN",
  compact = false,
  className = "",
}) => {
  const numericValue = Math.round(Number(value) || 0);
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    let raf2;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setDisplayValue(numericValue));
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, [numericValue]);

  const format = compact
    ? { notation: "compact", maximumFractionDigits: 1 }
    : { maximumFractionDigits: 0 };

  return (
    <NumberFlowLib
      value={displayValue}
      locales={locale}
      format={format}
      prefix={prefix}
      suffix={suffix}
      willChange
      className={className}
    />
  );
};

export default NumberFlow;
