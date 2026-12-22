import React, { useMemo } from 'react';
import { formatDateKey, formatDisplayDate } from '../lib/date';
import { EventItem, MonthlyEventItem, EventColor, COLOR_THEMES } from '../types';
import { motion } from 'framer-motion';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';


interface DayTileProps {
  date: Date;
  events?: EventItem[];
  monthlyEvents?: MonthlyEventItem[];
  isCurrentMonth: boolean;
  isSelected?: boolean;
  isToday: boolean;
  onClick: (date: Date) => void;
}

const DayTileComponent: React.FC<DayTileProps> = ({
  date,
  events = [],
  monthlyEvents = [],
  isCurrentMonth,
  isSelected,
  isToday: isCurrentDay,
  onClick,
}) => {
  const dayNumber = formatDisplayDate(date);

  const allItems = useMemo(() => {
    const applicableMonthly = monthlyEvents.filter(me => {
      const dayMatches = me.dayOfMonth === date.getDate();
      const dateKey = formatDateKey(date);
      return dayMatches && !me.exceptions.includes(dateKey);
    });

    const merged = [...events, ...applicableMonthly];
    if (merged.length <= 1) return merged;

    return merged.sort((a, b) => {
      if (!a.time && !b.time) return 0;
      if (!a.time) return 1;
      if (!b.time) return -1;
      return a.time!.localeCompare(b.time!);
    });
  }, [events, monthlyEvents, date]);

  const displayItems = allItems.slice(0, 3);
  const remainingCount = Math.max(0, allItems.length - 3);

  return (
    <motion.div
      layoutId={isSelected ? "selected-day" : undefined}
      onClick={() => onClick(date)}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      whileHover={{ backgroundColor: "rgba(255, 255, 255, 0.1)" }}
      className={twMerge(
        "relative min-h-[4rem] sm:min-h-[6rem] lg:h-32 rounded-xl p-1 sm:p-2 md:p-3 border transition-colors cursor-pointer group flex flex-col justify-start overflow-hidden will-change-transform",
        isCurrentMonth
          ? "bg-white/5 border-white/10 text-white"
          : "bg-white/[0.02] border-white/5 text-white/30",
        isCurrentDay && "border-blue-400/50 shadow-[0_0_15px_rgba(59,130,246,0.2)]",
        isSelected && "ring-2 ring-blue-500/50 bg-white/10"
      )}
    >
      <div className="flex justify-between items-start mb-1 md:mb-2">
        <span className={clsx(
          "text-sm sm:text-base md:text-xl font-semibold select-none",
          isCurrentDay ? "text-blue-400" : "text-inherit"
        )}>
          {dayNumber}
        </span>
      </div>

      <div className="flex flex-row flex-wrap md:flex-col gap-1 md:gap-1.5 w-full">
        {displayItems.map((item) => {
          const theme = COLOR_THEMES[(item.color as EventColor) || 'blue'];
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex items-center gap-1.5 w-auto md:w-full overflow-hidden"
              title={item.title}
            >
              <div className={twMerge("w-1.5 h-1.5 md:w-2 md:h-2 lg:w-1.5 lg:h-1.5 shrink-0 rounded-full", theme.dot, theme.shadow)} />
              <div className="hidden md:flex items-baseline gap-1.5 min-w-0 text-xs">
                {item.time && <span className={twMerge("font-mono text-[10px]", theme.text)}>{item.time}</span>}
                <span className={twMerge("truncate font-medium", theme.text)}>{item.title}</span>
              </div>
            </motion.div>
          );
        })}

        {remainingCount > 0 && (
          <div className="text-[10px] text-white/40 sm:pl-3">
            <span className="sm:hidden">+{remainingCount}</span>
            <span className="hidden sm:inline">+{remainingCount} more</span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

// Optimization: Only re-render if visual props change
export const DayTile = React.memo(DayTileComponent, (prev, next) => {
  return (
    prev.date.getTime() === next.date.getTime() &&
    prev.isCurrentMonth === next.isCurrentMonth &&
    prev.isSelected === next.isSelected &&
    prev.isToday === next.isToday &&
    prev.events === next.events &&
    prev.monthlyEvents === next.monthlyEvents
  );
});