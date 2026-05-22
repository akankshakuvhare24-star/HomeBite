import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  Plus,
  Trash2,
  Star,
  Home,
  Briefcase,
  MapPinned,
  Check,
  X,
} from "lucide-react";
import { useAddressBook, type NewAddressPayload, type UserAddress } from "../../hooks/useAddressBook";

interface AddressBookCardProps {
  userId: string | undefined;
}

export function AddressBookCard({ userId }: AddressBookCardProps) {
  const { addresses, isLoading, addAddress, deleteAddress, setDefault } =
    useAddressBook(userId);
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState<NewAddressPayload>({
    label: "Home",
    line1: "",
    line2: "",
    landmark: "",
    pincode: "",
    addressType: "home",
    isDefault: false,
  });
  const [isSaving, setIsSaving] = useState(false);

  const iconFor = (type: string) => {
    switch (type) {
      case "home":
        return <Home className="w-4 h-4" />;
      case "work":
        return <Briefcase className="w-4 h-4" />;
      default:
        return <MapPinned className="w-4 h-4" />;
    }
  };

  const handleSave = async () => {
    if (!formData.line1.trim() || !formData.pincode.trim()) return;
    setIsSaving(true);
    await addAddress(formData);
    setIsSaving(false);
    setShowForm(false);
    setFormData({
      label: "Home",
      line1: "",
      line2: "",
      landmark: "",
      pincode: "",
      addressType: "home",
      isDefault: false,
    });
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-5 h-5 text-brand-400" />
          <h3 className="text-lg font-bold text-white">Saved Addresses</h3>
          <span className="text-xs text-stone-500 bg-white/5 px-2 py-0.5 rounded-full">
            {addresses.length}
          </span>
        </div>
        <button
          onClick={() => setShowForm((p) => !p)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-500/10 border border-brand-500/20 text-brand-400 text-xs font-bold hover:bg-brand-500/20 transition-all"
        >
          {showForm ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          {showForm ? "Cancel" : "Add New"}
        </button>
      </div>

      {/* Add Form */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-4 bg-white/5 border border-white/10 rounded-2xl space-y-3">
              {/* Label & Type */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-stone-500 mb-1 block">Label</label>
                  <input
                    value={formData.label}
                    onChange={(e) =>
                      setFormData((d) => ({ ...d, label: e.target.value }))
                    }
                    placeholder="e.g. Home, Mom's Place"
                    className="w-full px-3 py-2 bg-surface-900 border border-white/10 rounded-xl text-sm text-white placeholder:text-stone-600 focus:outline-none focus:border-brand-500/50"
                  />
                </div>
                <div>
                  <label className="text-xs text-stone-500 mb-1 block">Type</label>
                  <select
                    value={formData.addressType}
                    onChange={(e) =>
                      setFormData((d) => ({
                        ...d,
                        addressType: e.target.value as NewAddressPayload["addressType"],
                      }))
                    }
                    className="w-full px-3 py-2 bg-surface-900 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-brand-500/50"
                  >
                    <option value="home">Home</option>
                    <option value="work">Work</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>

              {/* Address Lines */}
              <input
                value={formData.line1}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, line1: e.target.value }))
                }
                placeholder="Address line 1 *"
                className="w-full px-3 py-2 bg-surface-900 border border-white/10 rounded-xl text-sm text-white placeholder:text-stone-600 focus:outline-none focus:border-brand-500/50"
              />
              <input
                value={formData.line2}
                onChange={(e) =>
                  setFormData((d) => ({ ...d, line2: e.target.value }))
                }
                placeholder="Address line 2"
                className="w-full px-3 py-2 bg-surface-900 border border-white/10 rounded-xl text-sm text-white placeholder:text-stone-600 focus:outline-none focus:border-brand-500/50"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  value={formData.landmark}
                  onChange={(e) =>
                    setFormData((d) => ({ ...d, landmark: e.target.value }))
                  }
                  placeholder="Landmark"
                  className="w-full px-3 py-2 bg-surface-900 border border-white/10 rounded-xl text-sm text-white placeholder:text-stone-600 focus:outline-none focus:border-brand-500/50"
                />
                <input
                  value={formData.pincode}
                  onChange={(e) =>
                    setFormData((d) => ({ ...d, pincode: e.target.value }))
                  }
                  placeholder="Pincode *"
                  className="w-full px-3 py-2 bg-surface-900 border border-white/10 rounded-xl text-sm text-white placeholder:text-stone-600 focus:outline-none focus:border-brand-500/50"
                />
              </div>

              {/* Default toggle */}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isDefault}
                  onChange={(e) =>
                    setFormData((d) => ({ ...d, isDefault: e.target.checked }))
                  }
                  className="accent-brand-500"
                />
                <span className="text-xs text-stone-400">
                  Set as default address
                </span>
              </label>

              {/* Save button */}
              <button
                onClick={handleSave}
                disabled={isSaving || !formData.line1.trim() || !formData.pincode.trim()}
                className="w-full py-2.5 bg-gradient-to-r from-brand-500 to-brand-600 text-white font-bold rounded-xl text-sm disabled:opacity-40 hover:opacity-90 transition-all"
              >
                {isSaving ? "Saving…" : "Save Address"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Address List */}
      {isLoading ? (
        <div className="text-center text-stone-500 text-sm py-8">
          Loading addresses…
        </div>
      ) : addresses.length === 0 ? (
        <div className="text-center py-8">
          <MapPin className="w-8 h-8 text-stone-700 mx-auto mb-2" />
          <p className="text-stone-500 text-sm">No saved addresses yet.</p>
          <p className="text-stone-600 text-xs mt-1">
            Add your first address to speed up checkout.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {addresses.map((addr) => (
            <AddressRow
              key={addr.id}
              address={addr}
              icon={iconFor(addr.addressType)}
              onSetDefault={() => setDefault(addr.id)}
              onDelete={() => deleteAddress(addr.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Single address row ─────────────────────────────────── */
function AddressRow({
  address,
  icon,
  onSetDefault,
  onDelete,
}: {
  address: UserAddress;
  icon: React.ReactNode;
  onSetDefault: () => void;
  onDelete: () => void;
}) {
  return (
    <motion.div
      layout
      className={`flex items-start gap-3 p-3 rounded-2xl border transition-all ${
        address.isDefault
          ? "bg-brand-500/5 border-brand-500/20"
          : "bg-white/5 border-white/10 hover:border-white/20"
      }`}
    >
      {/* Icon */}
      <div
        className={`mt-0.5 p-2 rounded-xl flex-shrink-0 ${
          address.isDefault
            ? "bg-brand-500/10 text-brand-400"
            : "bg-white/5 text-stone-500"
        }`}
      >
        {icon}
      </div>

      {/* Details */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-0.5">
          <span className="text-sm font-bold text-white truncate">
            {address.label}
          </span>
          {address.isDefault && (
            <span className="text-[10px] bg-brand-500/10 text-brand-400 px-1.5 py-0.5 rounded-md font-bold uppercase tracking-wider">
              Default
            </span>
          )}
        </div>
        <p className="text-xs text-stone-400 truncate">
          {address.line1}
          {address.line2 ? `, ${address.line2}` : ""}
        </p>
        {address.landmark && (
          <p className="text-xs text-stone-500 truncate">
            Near {address.landmark}
          </p>
        )}
        <p className="text-xs text-stone-500">{address.pincode}</p>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-1 flex-shrink-0">
        {!address.isDefault && (
          <button
            onClick={onSetDefault}
            title="Set as default"
            className="p-1.5 rounded-lg hover:bg-brand-500/10 text-stone-500 hover:text-brand-400 transition-colors"
          >
            <Star className="w-3.5 h-3.5" />
          </button>
        )}
        <button
          onClick={onDelete}
          title="Delete address"
          className="p-1.5 rounded-lg hover:bg-red-500/10 text-stone-500 hover:text-red-400 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}
