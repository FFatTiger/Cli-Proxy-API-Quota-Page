"use client";

import { SVGProps } from "react";
import { NotificationState } from "@/hooks/useNotifications";
import { cn } from "@/utils/classnames";

const Check = (props: SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const Alert = (props: SVGProps<SVGSVGElement>) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
    <circle cx="12" cy="12" r="10" />
    <line x1="12" y1="8" x2="12" y2="12" />
    <line x1="12" y1="16" x2="12.01" y2="16" />
  </svg>
);

interface NotificationProps {
  notification: NotificationState | null;
}

export const Notification = ({ notification }: NotificationProps) => {
  if (!notification) return null;

  return (
    <div className={cn(
      "fixed top-4 right-4 z-50 px-4 py-3 rounded-lg shadow-lg transition-all duration-300",
      notification.type === "success" && "bg-emerald-50 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-700",
      notification.type === "error" && "bg-red-50 dark:bg-red-900/50 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-700",
      notification.type === "warning" && "bg-amber-50 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 border border-amber-200 dark:border-amber-700",
    )}>
      <div className="flex items-center gap-2">
        {notification.type === "success" && <Check className="w-4 h-4" />}
        {notification.type === "error" && <Alert className="w-4 h-4" />}
        {notification.type === "warning" && <Alert className="w-4 h-4" />}
        <span className="text-sm font-medium">{notification.message}</span>
      </div>
    </div>
  );
};
