// One-time migration for orders placed before sequential order numbers:
//   - renumbers them Boutique-0001, Boutique-0002, … in the order they were placed
//     (after any order that already has a number in the new format);
//     the old number is kept in legacy_order_number and stays searchable in the admin panel
//   - stores each order line's product photo (older orders did not keep one)
//   - moves the order-number counter past the highest number in use
// Safe to run more than once. Usage: npm run migrate:orders [-- --dry-run]
require('dotenv').config();
const mongoose = require('mongoose');
const Order = require('../src/models/Order');
const Item = require('../src/models/Item');
const Counter = require('../src/models/Counter');
const { formatOrderNumber, numberPattern, COUNTER_ID } = require('../src/services/orderNumber');

const dryRun = process.argv.includes('--dry-run');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  const rx = numberPattern();

  const orders = await Order.find().sort({ createdAt: 1, _id: 1 });
  let seq = orders.reduce((max, o) => {
    const m = rx.exec(o.order_number);
    return m ? Math.max(max, Number(m[1])) : max;
  }, 0);
  const counter = await Counter.findById(COUNTER_ID);
  seq = Math.max(seq, counter?.seq ?? 0);

  const items = new Map(
    (await Item.find({ _id: { $in: orders.flatMap((o) => o.items.map((l) => l.item_id)) } }).select('variants')).map(
      (it) => [String(it._id), it]
    )
  );

  let renumbered = 0;
  let imaged = 0;
  for (const order of orders) {
    const changes = {};
    if (!rx.test(order.order_number)) {
      seq += 1;
      changes.order_number = formatOrderNumber(seq);
      changes.legacy_order_number = order.order_number;
      console.log(`${order.order_number.padEnd(20)} → ${changes.order_number}`);
      renumbered += 1;
    }

    let linesChanged = false;
    order.items.forEach((line) => {
      if (line.image) return;
      const image = items.get(String(line.item_id))?.primaryImage(line.color);
      if (image) {
        line.image = image;
        linesChanged = true;
        imaged += 1;
      }
    });

    if (!dryRun && (changes.order_number || linesChanged)) {
      // updateOne skips validation and timestamps: an old order should keep its updatedAt.
      await Order.updateOne(
        { _id: order._id },
        { $set: { ...changes, ...(linesChanged && { items: order.items.map((l) => l.toObject()) }) } },
        { timestamps: false }
      );
    }
  }

  if (!dryRun) await Counter.updateOne({ _id: COUNTER_ID }, { $max: { seq } }, { upsert: true });

  console.log(
    `\n${dryRun ? '[dry run] would renumber' : 'Renumbered'} ${renumbered} order(s), ` +
      `${dryRun ? 'would add' : 'added'} ${imaged} product photo(s). Next order: ${formatOrderNumber(seq + 1)}`
  );
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
