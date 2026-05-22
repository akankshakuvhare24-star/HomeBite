import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import type { CartItem, MenuItem } from "@homebite/shared";

/**
 * Extended MenuItem with metadata used by the conflict modal.
 * _currentKitchenName is injected at conflict time so the modal
 * can display both kitchen names.
 */
export interface ConflictMenuItem extends MenuItem {
  _currentKitchenName?: string;
  kitchenName?: string;
}

interface CartContextType {
  items: CartItem[];
  addItem: (menuItem: MenuItem) => void;
  removeItem: (id: string) => void;
  updateQty: (id: string, qty: number) => void;
  clearCart: () => void;
  total: number;
  itemCount: number;
  /** Non-null when a cross-kitchen conflict is pending user decision */
  conflictItem: ConflictMenuItem | null;
  /** Resolve a pending conflict: true = clear cart & add new item, false = cancel */
  resolveConflict: (accept: boolean) => void;
}

const CartContext = createContext<CartContextType | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [conflictItem, setConflictItem] = useState<ConflictMenuItem | null>(null);

  const addItem = useCallback((menuItem: MenuItem) => {
    setItems((prev) => {
      const itemKitchenId = menuItem.kitchenId || (menuItem as any).kitchen_id;

      // Check for cross-kitchen conflict
      if (
        prev.length > 0 &&
        prev[0].kitchenId !== itemKitchenId
      ) {
        // Store the conflicting item with metadata for the modal
        const conflict: ConflictMenuItem = {
          ...menuItem,
          kitchenId: itemKitchenId,
          _currentKitchenName: prev[0].name ? `${prev[0].name}'s kitchen` : "another kitchen",
          kitchenName: (menuItem as any).kitchenName ?? (menuItem as any).kitchen_name,
        };
        setConflictItem(conflict);
        return prev; // Don't modify the cart yet
      }

      // Same kitchen — add or increment
      const existing = prev.find((i) => i.menuItemId === menuItem.id);
      if (existing) {
        return prev.map((i) =>
          i.menuItemId === menuItem.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [
        ...prev,
        {
          menuItemId: menuItem.id,
          kitchenId: itemKitchenId,
          name: menuItem.name,
          price: menuItem.price,
          quantity: 1,
          imageUrl: menuItem.imageUrl,
          menuItem,
        },
      ];
    });
  }, []);

  const resolveConflict = useCallback(
    (accept: boolean) => {
      if (!conflictItem) return;

      if (accept) {
        // Clear cart and add the new item
        const kitchenId =
          conflictItem.kitchenId || (conflictItem as any).kitchen_id;
        setItems([
          {
            menuItemId: conflictItem.id,
            kitchenId,
            name: conflictItem.name,
            price: conflictItem.price,
            quantity: 1,
            imageUrl: conflictItem.imageUrl,
            menuItem: conflictItem,
          },
        ]);
      }
      // Either way, dismiss the conflict
      setConflictItem(null);
    },
    [conflictItem]
  );

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((i) => i.menuItemId !== id));
  }, []);

  const updateQty = useCallback((id: string, qty: number) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.menuItemId !== id));
    } else {
      setItems((prev) =>
        prev.map((i) => (i.menuItemId === id ? { ...i, quantity: qty } : i))
      );
    }
  }, []);

  const clearCart = useCallback(() => setItems([]), []);

  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const itemCount = items.reduce((s, i) => s + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        removeItem,
        updateQty,
        clearCart,
        total,
        itemCount,
        conflictItem,
        resolveConflict,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
