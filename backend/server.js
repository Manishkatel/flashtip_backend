// ============================================================
// FLASHTIP — Backend Server
// Handles creator lookup, transaction building, and tip recording
// ============================================================

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Connection, PublicKey, Transaction, SystemProgram, LAMPORTS_PER_SOL } = require('@solana/web3.js');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Solana connection (Devnet)
const connection = new Connection('https://api.devnet.solana.com', 'confirmed');

// ─── IN-MEMORY STORAGE (Replace with database in production) ───
// In production, replace this with a proper database (PostgreSQL, MongoDB, etc.)
const creators = new Map(); // channel_name -> { channel_name, wallet_address }
const tips = []; // Array of tip records

// ─── API ROUTES ────────────────────────────────────────────────

// GET /api/creator/:channelName
// Look up a creator by channel name
app.get('/api/creator/:channelName', (req, res) => {
  try {
    const channelName = decodeURIComponent(req.params.channelName);
    const creator = creators.get(channelName);
    
    if (creator) {
      res.json({ found: true, creator });
    } else {
      res.json({ found: false });
    }
  } catch (error) {
    console.error('[Backend] Creator lookup error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/build-transaction
// Build a Solana transaction for sending SOL
app.post('/api/build-transaction', async (req, res) => {
  try {
    const { fromAddress, toAddress, solAmount, memo } = req.body;

    // Validate inputs
    if (!fromAddress || !toAddress || !solAmount) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const amount = parseFloat(solAmount);
    if (isNaN(amount) || amount <= 0) {
      return res.status(400).json({ error: 'Invalid SOL amount' });
    }

    // Validate addresses
    let fromPubkey, toPubkey;
    try {
      fromPubkey = new PublicKey(fromAddress);
      toPubkey = new PublicKey(toAddress);
    } catch (e) {
      return res.status(400).json({ error: 'Invalid Solana address' });
    }

    // Create transaction
    const transaction = new Transaction();
    
    // Add transfer instruction
    const transferInstruction = SystemProgram.transfer({
      fromPubkey: fromPubkey,
      toPubkey: toPubkey,
      lamports: amount * LAMPORTS_PER_SOL,
    });
    transaction.add(transferInstruction);

    // Add memo instruction if provided
    if (memo && memo.trim()) {
      // Memo program ID
      const MEMO_PROGRAM_ID = new PublicKey('MemoSq4gqABAXKb96qnH8TysNcWxMyWCqXgDLGmfcHr');
      const memoBuffer = Buffer.from(memo.trim(), 'utf8');
      
      transaction.add({
        keys: [{ pubkey: fromPubkey, isSigner: true, isWritable: false }],
        programId: MEMO_PROGRAM_ID,
        data: memoBuffer,
      });
    }

    // Get recent blockhash
    const { blockhash } = await connection.getLatestBlockhash('confirmed');
    transaction.recentBlockhash = blockhash;
    transaction.feePayer = fromPubkey;

    // Serialize transaction to base64
    const serialized = transaction.serialize({
      requireAllSignatures: false,
      verifySignatures: false,
    });

    res.json({ transaction: serialized.toString('base64') });
  } catch (error) {
    console.error('[Backend] Build transaction error:', error);
    res.status(500).json({ error: error.message || 'Failed to build transaction' });
  }
});

// POST /api/record-tip
// Record a tip in the database
app.post('/api/record-tip', async (req, res) => {
  try {
    const {
      signature,
      solAmount,
      memo,
      tipper_address,
      creator_address,
      video_link,
      duration_spent,
      channel_name,
    } = req.body;

    // Validate required fields
    if (!signature || !solAmount || !tipper_address || !creator_address) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Create tip record
    const tipRecord = {
      signature,
      solAmount: parseFloat(solAmount),
      memo: memo || '',
      tipper_address,
      creator_address,
      video_link: video_link || '',
      duration_spent: parseInt(duration_spent) || 0,
      channel_name: channel_name || '',
      timestamp: new Date().toISOString(),
    };

    // Store tip (in production, save to database)
    tips.push(tipRecord);

    console.log('[Backend] Tip recorded:', tipRecord);

    // Return success
    res.json({ success: true, tip: tipRecord });
  } catch (error) {
    console.error('[Backend] Record tip error:', error);
    res.status(500).json({ error: 'Failed to record tip' });
  }
});

// ─── ADMIN/UTILITY ROUTES ──────────────────────────────────────

// POST /api/creator (for enrolling creators)
// In production, this should be protected with authentication
app.post('/api/creator', (req, res) => {
  try {
    const { channel_name, wallet_address } = req.body;

    if (!channel_name || !wallet_address) {
      return res.status(400).json({ error: 'Missing channel_name or wallet_address' });
    }

    // Validate wallet address
    try {
      new PublicKey(wallet_address);
    } catch (e) {
      return res.status(400).json({ error: 'Invalid Solana wallet address' });
    }

    // Store creator
    creators.set(channel_name, { channel_name, wallet_address });
    console.log('[Backend] Creator enrolled:', channel_name);

    res.json({ success: true, creator: { channel_name, wallet_address } });
  } catch (error) {
    console.error('[Backend] Enroll creator error:', error);
    res.status(500).json({ error: 'Failed to enroll creator' });
  }
});

// GET /api/health
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ─── START SERVER ─────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[Backend] Server running on http://localhost:${PORT}`);
  console.log(`[Backend] Solana connection: Devnet`);
  console.log(`[Backend] Ready to handle requests`);
});
