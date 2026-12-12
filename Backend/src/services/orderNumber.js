const Counter = require('../models/Counter');
const Order = require('../models/Order');
const { escapeRegex } = require('../utils/helpers');

// Order numbers are sequential: Boutique-0001, Boutique-0002, … (prefix from ORDER_NUMBER_PREFIX).
// The sequence lives in the counters collection and is incremented atomically, so two orders
// placed at the same moment can never get the same number. A number taken by an order that
// then fails is not reused, so gaps are possible; numbers are never duplicated.

const COUNTER_ID = 'order_number';
const PAD = 4; // Boutique-0001; grows naturally past 9999 (Boutique-10000)

const prefix = () => (process.env.ORDER_NUMBER_PREFIX || 'Boutique').trim();

const formatOrderNumber = (seq) => `${prefix()}-${String(seq).padStart(PAD, '0')}`;

const numberPattern = () => new RegExp(`^${escapeRegex(prefix())}-(\\d+)$`);

/** Highest sequence already used by an order in the current format (0 when none). */
const highestUsed = async () => {
  const rx = numberPattern();
  const numbers = await Order.find({ order_number: rx }).select('order_number').lean();
  return numbers.reduce((max, o) => Math.max(max, Number(rx.exec(o.order_number)[1])), 0);
};

/** Make sure the counter exists and is not behind existing orders (first run, restored backups). */
const ensureCounter = async () => {
  const used = await highestUsed();
  await Counter.updateOne({ _id: COUNTER_ID }, { $max: { seq: used } }, { upsert: true }).catch((err) => {
    if (err.code !== 11000) throw err; // another request created it at the same moment
  });
};

let ready;

/** Reserve the next order number. */
const nextOrderNumber = async () => {
  if (!ready) ready = ensureCounter().catch((err) => ((ready = null), Promise.reject(err)));
  await ready;
  const counter = await Counter.findOneAndUpdate(
    { _id: COUNTER_ID },
    { $inc: { seq: 1 } },
    { new: true, upsert: true }
  );
  return formatOrderNumber(counter.seq);
};

module.exports = { nextOrderNumber, formatOrderNumber, numberPattern, ensureCounter, COUNTER_ID };
