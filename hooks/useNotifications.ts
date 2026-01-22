"use client";

import { useCallback, useEffect, useState } from "react";

export type NotificationState = {
  message: string;
  type: "success" | "error" | "warning";
};

export const useNotifications = () => {
  const [notification, setNotification] = useState<NotificationState | null>(null);

  useEffect(() => {
    if (notification) {
      const timer = setTimeout(() => setNotification(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [notification]);

  const showNotification = useCallback((message: string, type: NotificationState["type"]) => {
    setNotification({ message, type });
  }, []);

  return { notification, showNotification };
};
