import React, { useState, useCallback } from 'react';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatCurrency } from '@/lib/financial-data';

interface CurrencyInputProps {
  value: number;
  onChange: (val: number) => void;
  tooltip?: string;
  className?: string;
}

export function CurrencyInput({ value, onChange, tooltip, className = '' }: CurrencyInputProps) {
  const [editing, setEditing] = useState(false);
  const [raw, setRaw] = useState('');

  const handleFocus = useCallback(() => {
    setEditing(true);
    setRaw(value === 0 ? '' : value.toString());
  }, [value]);

  const handleBlur = useCallback(() => {
    setEditing(false);
    const parsed = parseFloat(raw.replace(',', '.'));
    if (!isNaN(parsed) && parsed >= 0) {
      onChange(Math.round(parsed * 100) / 100);
    } else if (raw === '') {
      onChange(0);
    }
  }, [raw, onChange]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    if (/^[0-9]*[.,]?[0-9]{0,2}$/.test(v) || v === '') {
      setRaw(v);
    }
  }, []);

  const input = (
    <Input
      type="text"
      inputMode="decimal"
      value={editing ? raw : formatCurrency(value)}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onChange={handleChange}
      className={`h-8 text-right text-sm font-medium text-editable border-editable/30 bg-transparent focus:border-editable ${className}`}
    />
  );

  if (tooltip) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>{input}</TooltipTrigger>
        <TooltipContent><p>{tooltip}</p></TooltipContent>
      </Tooltip>
    );
  }

  return input;
}
