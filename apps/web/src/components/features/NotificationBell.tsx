import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellOff, CheckCircle2, Clock, ChefHat, Package, Truck, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../context/AuthContext";

export interface DbNotification {
  id: string;
  user_id: string;
  type: string;
  payload: {
    order_id?: string;
    title: string;
    body: string;
    status?: string;
    kitchen_name?: string;
  };
  read_at: string | null;
  created_at: string;
}

export function NotificationBell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState<DbNotification[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [activeToast, setActiveToast] = useState<DbNotification | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Load notifications from DB
  const loadNotifications = async () => {
    if (!user?.id) return;
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      console.error("Failed to load notifications:", error);
    } else if (data) {
      setNotifications(data as DbNotification[]);
    }
  };

  useEffect(() => {
    void loadNotifications();

    if (!user?.id) return;

    // Subscribe to real-time notification inserts
    const channel = supabase
      .channel(`user-notifications-${user.id}`)
      .on(
        "postgres_changes" as any,
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${user.id}`,
        },
        (payload: any) => {
          const newNotif = payload.new as DbNotification;
          setNotifications(prev => [newNotif, ...prev].slice(0, 10));
          
          // Display live Toast
          setActiveToast(newNotif);
          // Auto dismiss toast after 6s
          setTimeout(() => {
            setActiveToast(current => current?.id === newNotif.id ? null : current);
          }, 6000);
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user?.id]);

  // Click outside listener to close dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read_at).length;

  const markAllAsRead = async () => {
    if (!user?.id || unreadCount === 0) return;
    const { error } = await supabase
      .from("notifications")
      .update({ read_at: new Date().toISOString() })
      .eq("user_id", user.id)
      .is("read_at", null);

    if (error) {
      console.error("Failed to mark notifications as read:", error);
    } else {
      setNotifications(prev => prev.map(n => ({ ...n, read_at: new Date().toISOString() })));
    }
  };

  const handleNotificationClick = async (notif: DbNotification) => {
    setIsOpen(false);
    // Mark as read in DB if unread
    if (!notif.read_at) {
      await supabase
        .from("notifications")
        .update({ read_at: new Date().toISOString() })
        .eq("id", notif.id);
      
      setNotifications(prev => prev.map(n => n.id === notif.id ? { ...n, read_at: new Date().toISOString() } : n));
    }

    if (notif.payload.order_id) {
      navigate(`/track/${notif.payload.order_id}`);
    }
  };

  const getNotificationIcon = (status?: string) => {
    switch (status) {
      case "pending": return <Clock className="w-4 h-4 text-amber-400" />;
      case "accepted": return <CheckCircle2 className="w-4 h-4 text-blue-400" />;
      case "preparing": return <ChefHat className="w-4 h-4 text-brand-400" />;
      case "ready": return <Package className="w-4 h-4 text-purple-400" />;
      case "picked_up": return <Truck className="w-4 h-4 text-indigo-400" />;
      case "delivered": return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      default: return <Bell className="w-4 h-4 text-stone-400" />;
    }
  };

  const getRelativeTime = (dateStr: string) => {
    const elapsed = Date.now() - new Date(dateStr).getTime();
    const minutes = Math.floor(elapsed / 60000);
    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(dateStr).toLocaleDateString();
  };

  if (!user) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Bell Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative btn-ghost p-2 rounded-xl flex items-center justify-center hover:bg-white/5 transition-colors"
      >
        <Bell className={`w-5 h-5 text-stone-300 transition-transform ${unreadCount > 0 ? "animate-pulse" : ""}`} />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 w-4 h-4 bg-brand-500 rounded-full text-[9px] font-bold text-white flex items-center justify-center border border-surface-950">
            {unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-80 glass-card bg-surface-900/95 backdrop-blur-xl border border-white/10 shadow-2xl rounded-2xl overflow-hidden z-[100]"
          >
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="font-semibold text-sm text-white">Notifications</h3>
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-[10px] font-bold text-brand-400 hover:text-brand-300 uppercase tracking-wider transition-colors"
                >
                  Mark all as read
                </button>
              )}
            </div>

            <div className="max-h-80 overflow-y-auto scrollbar-none divide-y divide-white/5">
              {notifications.length > 0 ? (
                notifications.map(notif => (
                  <button
                    key={notif.id}
                    onClick={() => handleNotificationClick(notif)}
                    className={`w-full text-left p-3.5 flex gap-3 hover:bg-white/5 transition-colors items-start ${
                      !notif.read_at ? "bg-brand-500/[0.03]" : ""
                    }`}
                  >
                    <div className="p-2 bg-white/5 rounded-xl flex-shrink-0 mt-0.5 border border-white/5">
                      {getNotificationIcon(notif.payload.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-1">
                        <p className="font-semibold text-xs text-stone-200 truncate pr-2">
                          {notif.payload.title}
                        </p>
                        {!notif.read_at && (
                          <span className="w-1.5 h-1.5 bg-brand-500 rounded-full flex-shrink-0 mt-1" />
                        )}
                      </div>
                      <p className="text-[11px] text-stone-400 line-clamp-2 mt-0.5 leading-relaxed">
                        {notif.payload.body}
                      </p>
                      <p className="text-[9px] text-stone-500 mt-1">
                        {getRelativeTime(notif.created_at)}
                      </p>
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-8 text-center text-stone-500 space-y-2">
                  <BellOff className="w-8 h-8 mx-auto text-stone-700" />
                  <p className="text-xs font-medium">All caught up!</p>
                  <p className="text-[10px] text-stone-600">No new notifications</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Toast Alert (Overlay) */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: -50, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: -50, x: "-50%" }}
            className="fixed top-20 left-1/2 -translate-x-1/2 w-[90%] max-w-sm glass-card bg-surface-900/95 backdrop-blur-xl border border-brand-500/30 shadow-brand shadow-glow-sm p-4 z-[999] flex gap-3 items-start"
          >
            <div className="p-2 bg-brand-500/10 border border-brand-500/20 rounded-xl text-brand-400 mt-0.5">
              {getNotificationIcon(activeToast.payload.status)}
            </div>
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handleNotificationClick(activeToast)}>
              <p className="font-bold text-xs text-white uppercase tracking-wider">
                {activeToast.payload.title}
              </p>
              <p className="text-xs text-stone-300 mt-0.5 leading-relaxed">
                {activeToast.payload.body}
              </p>
              <p className="text-[10px] text-brand-400 font-semibold mt-1">
                Tap to track order →
              </p>
            </div>
            <button
              onClick={() => setActiveToast(null)}
              className="p-1 hover:bg-white/10 rounded-lg text-stone-500 hover:text-stone-300 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
