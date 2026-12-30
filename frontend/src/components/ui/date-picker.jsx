import * as React from "react";
import { format } from "date-fns";
import { Calendar as CalendarIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";

export function DatePicker({ date, setDate, label = "Pick a date" }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant={"outline"}
          className={cn(
            "w-full justify-start text-left font-normal p-3 h-auto border-gray-300 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 rounded-md hover:bg-green-50 dark:hover:bg-emerald-950/40 hover:text-[#1B6A31] dark:hover:text-green-400 focus:ring-2 focus:ring-[#8CC63F] focus:border-[#4A9E46]",
            !date && "text-gray-500 dark:text-zinc-400"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4 text-[#4A9E46] dark:text-green-400" />
          {date ? format(date, "PPP") : <span>{label}</span>}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-auto p-0 bg-white dark:bg-zinc-900 border-gray-200 dark:border-zinc-700 shadow-xl"
        align="start"
      >
        <Calendar
          mode="single"
          selected={date}
          onSelect={setDate}
          initialFocus
          className="text-gray-800 dark:text-zinc-100"
          classNames={{
            day_selected:
              "bg-[#1B6A31] text-white hover:bg-[#4A9E46] hover:text-white focus:bg-[#1B6A31] focus:text-white",
            day_today:
              "bg-green-50 dark:bg-emerald-950/60 text-[#1B6A31] dark:text-green-400 font-bold",
          }}
        />
      </PopoverContent>
    </Popover>
  );
}
