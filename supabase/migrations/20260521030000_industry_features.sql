-- Migration: Missing Industry-Standard Features (Tipping, Kitchen Open/Closed, Order Status Notifications)

-- 1. Add columns
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS tip_amount NUMERIC(10,2) NOT NULL DEFAULT 0.00;
ALTER TABLE public.home_kitchens ADD COLUMN IF NOT EXISTS is_open BOOLEAN NOT NULL DEFAULT true;

-- 2. RLS policies for notifications table
DROP POLICY IF EXISTS "Users can read own notifications" ON public.notifications;
CREATE POLICY "Users can read own notifications"
ON public.notifications FOR SELECT
USING (
  user_id = (SELECT id FROM public.users WHERE auth_user_id = auth.uid())
);

DROP POLICY IF EXISTS "Users can update own notifications" ON public.notifications;
CREATE POLICY "Users can update own notifications"
ON public.notifications FOR UPDATE
USING (
  user_id = (SELECT id FROM public.users WHERE auth_user_id = auth.uid())
)
WITH CHECK (
  user_id = (SELECT id FROM public.users WHERE auth_user_id = auth.uid())
);

-- 3. Automatic Notification trigger on order status updates
CREATE OR REPLACE FUNCTION public.handle_order_status_notification()
RETURNS TRIGGER AS $$
DECLARE
  v_kitchen_name TEXT;
  v_title TEXT;
  v_body TEXT;
BEGIN
  -- Get kitchen name
  SELECT kitchen_name INTO v_kitchen_name
  FROM public.home_kitchens
  WHERE id = NEW.kitchen_id;

  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- Define notification content based on status
    CASE NEW.status
      WHEN 'accepted' THEN
        v_title := 'Order Accepted';
        v_body := v_kitchen_name || ' has accepted your order and will start cooking soon!';
      WHEN 'preparing' THEN
        v_title := 'Preparing your meal';
        v_body := v_kitchen_name || ' is now preparing your delicious meal!';
      WHEN 'ready' THEN
        v_title := 'Order Ready';
        v_body := 'Your order from ' || v_kitchen_name || ' is packed and ready for pickup!';
      WHEN 'picked_up' THEN
        v_title := 'Order Out for Delivery';
        v_body := 'A delivery partner has picked up your order and is on the way!';
      WHEN 'delivered' THEN
        v_title := 'Order Delivered';
        v_body := 'Your order has been delivered. Enjoy your meal!';
      ELSE
        RETURN NEW;
    END CASE;

    -- Insert notification for the customer
    INSERT INTO public.notifications (user_id, type, payload)
    VALUES (
      NEW.user_id,
      'order_status',
      jsonb_build_object(
        'order_id', NEW.id,
        'title', v_title,
        'body', v_body,
        'status', NEW.status,
        'kitchen_name', v_kitchen_name
      )
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_order_status_change ON public.orders;
CREATE TRIGGER on_order_status_change
  AFTER UPDATE OF status ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_order_status_notification();

-- 4. Enable Supabase Realtime on notifications table
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime' AND tablename = 'notifications'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
    END IF;
END $$;
