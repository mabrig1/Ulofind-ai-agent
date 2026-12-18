'use client';

interface FilterBarProps {
  onFilterChange?: (filters: {
    type?: string;
    minPrice?: number;
    maxPrice?: number;
    q?: string;
  }) => void;
}

export default function FilterBar({ onFilterChange }: FilterBarProps) {
  return (
    <div className="flex flex-wrap gap-3 p-4 bg-white border-b border-gray-100">
      <input
        type="text"
        placeholder="Search keyword…"
        className="border rounded-xl px-3 py-2 text-sm flex-1 min-w-[160px]"
        onChange={(e) => onFilterChange?.({ q: e.target.value })}
      />
      <select
        onChange={(e) => onFilterChange?.({ type: e.target.value })}
        className="border rounded-xl px-3 py-2 text-sm bg-white"
      >
        <option value="">All Categories</option>
        <option value="housing">Housing</option>
        <option value="campus-shop">UNN Campus Shop</option>
        <option value="town-shop">Nsukka Town Shop</option>
      </select>
      <input
        type="number"
        placeholder="Min ₦"
        className="border rounded-xl px-3 py-2 text-sm w-28"
        onChange={(e) =>
          onFilterChange?.({ minPrice: e.target.value ? Number(e.target.value) : undefined })
        }
      />
      <input
        type="number"
        placeholder="Max ₦"
        className="border rounded-xl px-3 py-2 text-sm w-28"
        onChange={(e) =>
          onFilterChange?.({ maxPrice: e.target.value ? Number(e.target.value) : undefined })
        }
      />
    </div>
  );
}
