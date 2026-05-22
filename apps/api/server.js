import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import webpush from 'web-push';
import pg from 'pg';

const app = express();
app.use(cors());
app.use(express.json());

// Database connection
const { Client } = pg;
const dbClient = new Client({
  connectionString: 'postgresql://postgres:Akanksha0415%402025@db.qfkxilnbvipkbjuurexr.supabase.co:5432/postgres',
  ssl: { rejectUnauthorized: false }
});

await dbClient.connect();
console.log('✅ Connected to Supabase PostgreSQL');

// Razorpay config
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || 'homebite_secret_123';

// Web Push config
// Generate new keys using: npx web-push generate-vapid-keys
const publicVapidKey = 'BHKr3PqR_A0m3uU-pYQ6eN6nC7yE9c-W3i2UoY-yE4zYpZ0A_A_D-mZ_V_A_D-mZ_V_A_D-mZ_V_A_D-mZ_V_A='; 
const privateVapidKey = 'PRIVATE_KEY_PLACEHOLDER'; // We will replace these later

// Store subscriptions in memory for now (should be in DB)
const pushSubscriptions = [];

app.post('/api/webhooks/razorpay', async (req, res) => {
  const signature = req.headers['x-razorpay-signature'];
  const body = JSON.stringify(req.body);
  
  // Verify signature
  const expectedSignature = crypto
    .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
    .update(body)
    .digest('hex');

  if (signature === expectedSignature || process.env.NODE_ENV !== 'production') {
    const event = req.body.event;
    if (event === 'payment.captured') {
      const orderId = req.body.payload.payment.entity.notes.order_id;
      
      try {
        await dbClient.query('UPDATE orders SET status = $1 WHERE id = $2', ['accepted', orderId]);
        console.log(`✅ Order ${orderId} marked as accepted via Webhook`);
      } catch (err) {
        console.error('❌ Failed to update order:', err);
      }
    }
    res.json({ status: 'ok' });
  } else {
    res.status(400).send('Invalid signature');
  }
});

app.post('/api/push/subscribe', (req, res) => {
  const subscription = req.body;
  pushSubscriptions.push(subscription);
  res.status(201).json({ status: 'subscribed' });
});

app.post('/api/push/send', async (req, res) => {
  const payload = JSON.stringify({
    title: req.body.title || 'HomeBite Update',
    body: req.body.body || 'Your order status has changed.',
  });

  try {
    for (const sub of pushSubscriptions) {
      await webpush.sendNotification(sub, payload);
    }
    res.status(200).json({ status: 'sent' });
  } catch (error) {
    console.error('Error sending push:', error);
    res.status(500).json({ error: 'Failed to send' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`🚀 HomeBite API running on port ${PORT}`);
});
