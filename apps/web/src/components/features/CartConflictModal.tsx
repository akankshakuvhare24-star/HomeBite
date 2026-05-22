import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ShoppingCart, X, AlertTriangle, Trash2 } from "lucide-react";
import { useCart } from "../../context/CartContext";

export function CartConflictModal() {
  const { conflictItem, resolveConflict } = useCart();

  return (
    <AnimatePresence>
      {conflictItem && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9998] bg-black/70 backdrop-blur-sm"
            onClick={() => resolveConflict(false)}
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: "spring", damping: 20, stiffness: 300 }}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="pointer-events-auto w-full max-w-sm bg-surface-900 border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
              {/* Header stripe */}
              <div className="h-1 w-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500" />

              <div className="p-6">
                {/* Icon */}
                <div className="flex items-center justify-between mb-5">
                  <div className="w-12 h-12 bg-amber-500/10 border border-amber-500/20 rounded-2xl flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-amber-400" />
                  </div>
                  <button
                    onClick={() => resolveConflict(false)}
                    className="p-2 rounded-xl hover:bg-white/5 transition-colors"
                  >
                    <X className="w-4 h-4 text-stone-500" />
                  </button>
                </div>

                {/* Content */}
                <h2 className="text-lg font-bold text-white mb-2">
                  Start a new cart?
                </h2>
                <p className="text-sm text-stone-400 leading-relaxed mb-6">
                  Your cart has items from{" "}
                  <span className="text-white font-semibold">
                    {conflictItem._currentKitchenName ?? "another kitchen"}
                  </span>
                  . Adding from{" "}
                  <span className="text-brand-400 font-semibold">
                    {conflictItem.kitchenName ?? "this kitchen"}
                  </span>{" "}
                  will clear your existing cart.
                </p>

                {/* New item preview */}
                <div className="flex items-center gap-3 p-3 bg-white/5 border border-white/10 rounded-2xl mb-6">
                  <img
                    src={conflictItem.imageUrl}
                    alt={conflictItem.name}
                    className="w-12 h-12 rounded-xl object-cover border border-white/10 flex-shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {conflictItem.name}
                    </p>
                    <p className="text-xs text-stone-500">
                      ₹{conflictItem.price}
                    </p>
                  </div>
                  <ShoppingCart className="w-4 h-4 text-brand-400 flex-shrink-0" />
                </div>

                {/* Actions */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => resolveConflict(false)}
                    className="py-3 px-4 rounded-2xl border border-white/10 bg-white/5 hover:bg-white/10 text-stone-300 text-sm font-bold transition-all"
                  >
                    Keep Current
                  </button>
                  <button
                    onClick={() => resolveConflict(true)}
                    className="py-3 px-4 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 text-stone-950 text-sm font-bold flex items-center justify-center gap-2 hover:opacity-90 transition-all shadow-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Start Fresh
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
