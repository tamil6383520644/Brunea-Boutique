// import React from 'react';
// import { useParams } from 'react-router';

// import Alert from '@mui/material/Alert';
// import Button from '@mui/material/Button';
// import CircularProgress from '@mui/material/CircularProgress';

// import { useApiQuery } from 'src/hooks/use-api-query';

// import { fDate } from 'src/utils/format-time';
// import { fCurrency } from 'src/utils/format-number';

// import { orderService } from 'src/services/order-service';

// import Logo from '../../assets/images/logo-2.png';

// const COMPANY = {
//   name: 'BRUNEA BOUTIQUE HOUSE',
//   address: '123, Main Road, Salem, Tamil Nadu - 636001',
//   phone: '+91 63800 28614',
//   email: 'support@brunea.com',
// };

// const Invoicebill = () => {
//   const { id = '' } = useParams();

//   const {
//     data: order,
//     loading,
//     error,
//   } = useApiQuery(`invoice-order:${id}`, () => orderService.get(id));

//   const handlePrint = () => window.print();

//   if (loading) {
//     return (
//       <div className="invoice-loading">
//         <CircularProgress />
//         <p>Loading invoice...</p>
//       </div>
//     );
//   }

//   if (error || !order) {
//     return (
//       <div className="invoice-error">
//         <Alert severity="error">{error || 'Order details not found.'}</Alert>
//         <Button onClick={() => window.history.back()}>Go Back</Button>
//       </div>
//     );
//   }

//   // CUSTOMER DATA FROM API
//   const customerRef =
//     typeof order.customer_id === 'object' && order.customer_id ? order.customer_id : {};

//   const shipping = order.shipping_address || {};

//   const customer = {
//     name: shipping.name || customerRef.customer_name || '—',
//     email: customerRef.customer_email || '—',
//     phone: shipping.phone || customerRef.customer_number || '—',
//     address: [shipping.line1, shipping.line2].filter(Boolean).join(', '),
//     city: shipping.city || '—',
//     state: shipping.state || '—',
//     pincode: shipping.pincode || '—',
//     country: shipping.country || 'India',
//   };

//   // PAYMENT DATA FROM API
//   const payment =
//     typeof order.payment_id === 'object' && order.payment_id ? order.payment_id : null;

//   // PRODUCT DATA FROM API
//   const products = Array.isArray(order.items) ? order.items : [];

//   const fullAddress = [
//     customer.address,
//     customer.city,
//     customer.state,
//     customer.pincode,
//     customer.country,
//   ]
//     .filter(Boolean)
//     .join(', ');

//   return (
//     <div className="invoice-page">
//       {/* TOOLBAR */}
//       <div className="invoice-toolbar container-fluid py-3">
//         <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
//           <div>
//             <h4 className="fw-bold mb-1">Order Invoice</h4>
//             <p className="text-secondary small mb-0">Courier Label & Customer Invoice</p>
//           </div>

//           <button type="button" className="btn btn-dark px-4 py-2" onClick={handlePrint}>
//             <i className="bi bi-file-earmark-pdf me-2" />
//             Download PDF
//           </button>
//         </div>
//       </div>

//       {/* A4 PAPER */}
//       <div className="invoice-paper-wrapper">
//         <div className="invoice-paper">
//           {/* COURIER SECTION */}
//           <section className="courier-section">
//             <div className="courier-address-row">
//               {/* SHIPPING TO */}
//               <div className="courier-box">
//                 <h6>SHIPPING TO:</h6>

//                 <div className="courier-details">
//                   <strong>{customer.name}</strong>

//                   <p>
//                     {customer.address || '—'},{customer.city}, {customer.state} - {customer.pincode}
//                   </p>

//                   <p>Phone: {customer.phone}</p>
//                 </div>
//               </div>

//               {/* FROM */}
//               <div className="courier-box">
//                 <h6>FROM:</h6>

//                 <div className="courier-details">
//                   <strong>{COMPANY.name}</strong>
//                   <p>{COMPANY.address}</p>
//                   <p>Phone: {COMPANY.phone}</p>
//                   <p>Email: {COMPANY.email}</p>
//                 </div>
//               </div>
//             </div>

//             {/* ORDER ID AND PRODUCTS */}
//             <div className="courier-order-box">
//               <p>
//                 <strong>ORDER ID :</strong> {order.order_number}
//               </p>

//               <p>
//                 <strong>PRODUCT :</strong> {products.map((item) => item.title_name).join(', ')}
//               </p>
//             </div>
//           </section>

//           {/* CUT LINE */}
//           <div className="invoice-cut-line">
//             <span>✂</span>
//             <div />
//             <small>CUT HERE</small>
//             <div />
//           </div>

//           {/* CUSTOMER INVOICE */}
//           <section className="customer-invoice">
//             {/* HEADER */}
//             <div className="bill-header">
//               <div className="bill-company">
//                 <img src={Logo} alt="Company Logo" className="bill-logo" />

//                 <div>
//                   <h2>{COMPANY.name}</h2>
//                   <p>Elegance in Every Thread</p>
//                 </div>
//               </div>

//               <div className="bill-title">
//                 <h1>INVOICE</h1>
//                 <span>ORIGINAL COPY</span>
//               </div>
//             </div>

//             <div className="bill-header-divider" />

//             {/* BILL INFORMATION */}
//             <div className="bill-info-grid">
//               <div className="bill-info-box">
//                 <h6>BILL TO</h6>

//                 <strong>{customer.name}</strong>

//                 <p>{customer.address || '—'}</p>

//                 <p>
//                   {customer.city}, {customer.state} - {customer.pincode}
//                 </p>

//                 <p>Phone: {customer.phone}</p>
//                 <p>Email: {customer.email}</p>
//               </div>

//               <div className="bill-info-box">
//                 <div className="bill-meta-grid">
//                   <div>
//                     <span>ORDER ID</span>
//                     <strong>{order.order_number}</strong>
//                   </div>

//                   <div>
//                     <span>INVOICE DATE</span>
//                     <strong>{fDate(order.createdAt)}</strong>
//                   </div>

//                   <div>
//                     <span>PAYMENT STATUS</span>
//                     <strong className="paid-label">{payment?.status || '—'}</strong>
//                   </div>
//                 </div>
//               </div>
//             </div>

//             {/* PRODUCT TABLE */}
//             <div className="bill-product-section">
//               <h5>PRODUCT DETAILS</h5>

//               <table className="bill-product-table">
//                 <thead>
//                   <tr>
//                     <th>S.NO</th>
//                     <th>PRODUCT</th>
//                     <th>COLOR</th>
//                     <th>SIZE</th>
//                     <th>QTY</th>
//                     <th>PRICE</th>
//                     <th className="text-end">TOTAL</th>
//                   </tr>
//                 </thead>

//                 <tbody>
//                   {products.map((item, index) => (
//                     <tr key={item._id}>
//                       <td>{String(index + 1).padStart(2, '0')}</td>

//                       <td>
//                         <strong>{item.title_name}</strong>
//                       </td>

//                       <td>{item.color || '—'}</td>

//                       <td>{item.size || '—'}</td>

//                       <td>{item.qty}</td>

//                       <td>{fCurrency(item.selling_price_at_order)}</td>

//                       <td className="text-end">
//                         <strong>{fCurrency(item.line_subtotal)}</strong>
//                       </td>
//                     </tr>
//                   ))}

//                   {!products.length && (
//                     <tr>
//                       <td colSpan="7" className="text-center">
//                         No products found
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>

//             {/* GRAND TOTAL FROM API */}
//             <div className="bill-summary">
//               <div className="bill-grand-total">
//                 <span>GRAND TOTAL</span>
//                 <strong>{fCurrency(order.grand_total)}</strong>
//               </div>
//             </div>

//             {/* TERMS */}
//             <div className="bill-footer">
//               <div className="bill-terms">
//                 <h6>TERMS & CONDITIONS</h6>
//                 <p>1. Please retain this invoice for future reference.</p>
//                 <p>2. For queries, contact our customer support.</p>
//                 <p>3. Products are subject to our return policy.</p>
//               </div>
//             </div>

//             {/* BOTTOM */}
//             <div className="bill-bottom">
//               <strong>THANK YOU FOR CHOOSING BRUNEA!</strong>
//             </div>
//           </section>
//         </div>
//       </div>

//       <style>{`
//         * {
//           box-sizing: border-box;
//         }

//         .invoice-loading,
//         .invoice-error {
//           min-height: 70vh;
//           display: flex;
//           flex-direction: column;
//           align-items: center;
//           justify-content: center;
//           gap: 16px;
//           padding: 24px;
//         }

//         .invoice-page {
//           min-height: 100vh;
//           background: #f0f1f3;
//           color: #222;
//           font-family: Arial, Helvetica, sans-serif;
//         }

//         .invoice-toolbar {
//           max-width: 1100px;
//           margin: auto;
//         }

//         .invoice-paper-wrapper {
//           width: 100%;
//           overflow-x: auto;
//           padding: 15px 15px 40px;
//         }

//         .invoice-paper {
//           width: 210mm;
//           height: 297mm;
//           margin: 0 auto;
//           padding: 8mm;
//           background: #fff;
//           box-shadow: 0 3px 20px rgba(0, 0, 0, 0.12);
//           display: flex;
//           flex-direction: column;
//           overflow: hidden;
//           color: #111;
//         }

//         /* COURIER - TOP SECTION */

//         .courier-section {
//           flex: 0 0 27%;
//           min-height: 0;
//           width: 100%;
//         }

//         .courier-address-row {
//           display: grid;
//           grid-template-columns: 1fr 1fr;
//         }

//         .courier-box {
//           height: 42mm;
//           padding: 12px 14px;
//           border: 2px solid #111;
//           overflow: hidden;
//         }

//         .courier-box + .courier-box {
//           border-left: 0;
//         }

//         .courier-box h6 {
//           font-size: 13px;
//           font-weight: 700;
//           margin: 0 0 12px;
//           color: #111;
//         }

//         .courier-details {
//           font-size: 12px;
//           line-height: 1.7;
//           color: #222;
//         }

//         .courier-details strong {
//           display: block;
//           font-size: 12px;
//           font-weight: 700;
//           margin-bottom: 5px;
//         }

//         .courier-details p {
//           margin: 0 0 4px;
//           line-height: 1.6;
//         }

//         .courier-order-box {
//           width: 100%;
//           min-height: 19mm;
//           padding: 10px 14px;
//           border: 2px solid #111;
//           border-top: 0;
//           display: flex;
//           flex-direction: column;
//           justify-content: center;
//           gap: 7px;
//         }

//         .courier-order-box p {
//           font-size: 12px;
//           font-weight: 500;
//           margin: 0;
//           line-height: 1.5;
//         }

//         /* CUT LINE */

//         .invoice-cut-line {
//           flex: 0 0 3%;
//           display: flex;
//           align-items: center;
//           gap: 9px;
//           width: 100%;
//           color: #333;
//         }

//         .invoice-cut-line div {
//           flex: 1;
//           border-top: 1.5px dashed #555;
//         }

//         .invoice-cut-line span {
//           font-size: 18px;
//         }

//         .invoice-cut-line small {
//           font-size: 10px;
//           font-weight: 700;
//           letter-spacing: 1px;
//           white-space: nowrap;
//         }

//         /* CUSTOMER INVOICE - BOTTOM SECTION */

//         .customer-invoice {
//           flex: 1 1 70%;
//           min-height: 0;
//           width: 100%;
//           border: 1.5px solid #222;
//           padding: 5mm;
//           display: flex;
//           flex-direction: column;
//           overflow: hidden;
//         }

//         .bill-header {
//           display: flex;
//           justify-content: space-between;
//           align-items: center;
//           gap: 10px;
//         }

//         .bill-company {
//           display: flex;
//           align-items: center;
//           gap: 10px;
//         }

//         .bill-logo {
//           width: 60px;
//           height: 60px;
//           object-fit: contain;
//         }

//         .bill-company h2 {
//           font-size: 19px;
//           font-weight: 800;
//           color: #164b46;
//           letter-spacing: 1px;
//           margin: 0;
//         }

//         .bill-company p {
//           font-size: 10px;
//           color: #333;
//           letter-spacing: 1px;
//           margin: 5px 0 0;
//         }

//         .bill-title {
//           text-align: right;
//         }

//         .bill-title h1 {
//           font-size: 28px;
//           font-weight: 800;
//           color: #164b46;
//           letter-spacing: 2px;
//           margin: 0;
//         }

//         .bill-title span {
//           font-size: 10px;
//           color: #333;
//           letter-spacing: 1px;
//         }

//         .bill-header-divider {
//           width: 100%;
//           height: 3px;
//           background: #164b46;
//           margin: 10px 0;
//           flex-shrink: 0;
//         }

//         .bill-info-grid {
//           display: grid;
//           grid-template-columns: 1fr 1fr;
//           gap: 10px;
//         }

//         .bill-info-box {
//           min-height: 30mm;
//           padding: 10px;
//           border: 1px solid #ccc;
//           border-left: 3px solid #164b46;
//           background: #fbfcfb;
//           border-radius: 3px;
//         }

//         .bill-info-box h6 {
//           font-size: 11px;
//           font-weight: 700;
//           color: #164b46;
//           margin-bottom: 7px;
//         }

//         .bill-info-box strong {
//           font-size: 12px;
//           color: #111;
//         }

//         .bill-info-box p {
//           font-size: 10px;
//           line-height: 1.5;
//           color: #222;
//           margin: 3px 0;
//           overflow-wrap: anywhere;
//         }

//         .bill-meta-grid {
//           display: grid;
//           grid-template-columns: 1fr;
//           gap: 8px;
//           padding: 5px;
//           background: #f3f7f6;
//           border: 1px solid #e0e7e4;
//         }

//         .bill-meta-grid > div {
//           display: flex;
//           flex-direction: column;
//           gap: 3px;
//           min-width: 0;
//         }

//         .bill-meta-grid span {
//           font-size: 9px;
//           color: #444;
//           font-weight: 700;
//         }

//         .bill-meta-grid strong {
//           font-size: 11px;
//           overflow-wrap: anywhere;
//         }

//         .paid-label {
//           color: #147343 !important;
//           text-transform: capitalize;
//         }

//         /* PRODUCT TABLE */

//         .bill-product-section {
//           margin-top: 14px;
//         }

//         .bill-product-section h5 {
//           font-size: 13px;
//           font-weight: 700;
//           color: #164b46;
//           margin-bottom: 8px;
//         }

//         .bill-product-table {
//           width: 100%;
//           border-collapse: collapse;
//           table-layout: fixed;
//         }

//         .bill-product-table th {
//           padding: 9px 5px;
//           background: #164b46;
//           color: #fff;
//           font-size: 9px;
//           text-align: left;
//           white-space: nowrap;
//         }

//         .bill-product-table td {
//           padding: 10px 5px;
//           border-bottom: 1px solid #ccc;
//           font-size: 10px;
//           color: #111;
//           overflow-wrap: anywhere;
//         }

//         .bill-product-table tbody tr:nth-child(even) {
//           background: #fafcfb;
//         }

//         .bill-summary {
//           margin-top: 15px;
//         }

//         .bill-grand-total {
//           display: flex;
//           justify-content: space-between;
//           align-items: center;
//           gap: 5px;
//           background: #164b46;
//           color: #fff;
//           padding: 12px;
//         }

//         .bill-grand-total span {
//           font-size: 12px;
//           font-weight: 700;
//         }

//         .bill-grand-total strong {
//           font-size: 16px;
//         }

//         .bill-footer {
//           margin-top: auto;
//           padding-top: 12px;
//         }

//         .bill-terms h6 {
//           font-size: 11px;
//           font-weight: 700;
//           color: #164b46;
//           margin-bottom: 7px;
//         }

//         .bill-terms p {
//           font-size: 10px;
//           color: #333;
//           margin: 4px 0;
//         }

//         .bill-bottom {
//           text-align: center;
//           border-top: 2px solid #164b46;
//           padding-top: 10px;
//           margin-top: 12px;
//         }

//         .bill-bottom strong {
//           font-size: 11px;
//           letter-spacing: 1px;
//           color: #164b46;
//         }

//         /* PRINT */

//         @page {
//           size: A4 portrait;
//           margin: 0;
//         }

//         @media print {
//           html,
//           body,
//           #root {
//             width: 210mm !important;
//             height: 297mm !important;
//             margin: 0 !important;
//             padding: 0 !important;
//             background: #fff !important;
//           }

//           body {
//             -webkit-print-color-adjust: exact !important;
//             print-color-adjust: exact !important;
//           }

//           .invoice-page {
//             width: 210mm !important;
//             height: 297mm !important;
//             min-height: 0 !important;
//             margin: 0 !important;
//             padding: 0 !important;
//             background: #fff !important;
//           }

//           .invoice-toolbar {
//             display: none !important;
//           }

//           .invoice-paper-wrapper {
//             width: 210mm !important;
//             height: 297mm !important;
//             padding: 0 !important;
//             margin: 0 !important;
//             overflow: visible !important;
//           }

//           .invoice-paper {
//             width: 210mm !important;
//             height: 297mm !important;
//             margin: 0 !important;
//             padding: 8mm !important;
//             box-shadow: none !important;
//             overflow: hidden !important;
//             page-break-after: avoid !important;
//             break-after: avoid !important;
//           }

//           .courier-section,
//           .invoice-cut-line,
//           .customer-invoice {
//             break-inside: avoid !important;
//             page-break-inside: avoid !important;
//           }

//           .invoice-paper,
//           .customer-invoice,
//           .courier-box,
//           .bill-info-box {
//             -webkit-print-color-adjust: exact !important;
//             print-color-adjust: exact !important;
//           }
//         }
//       `}</style>
//     </div>
//   );
// };

// export default Invoicebill;

import React from 'react';
import { useNavigate, useParams } from 'react-router';

import Alert from '@mui/material/Alert';
import Button from '@mui/material/Button';
import CircularProgress from '@mui/material/CircularProgress';

import { useApiQuery } from 'src/hooks/use-api-query';

import { fDate } from 'src/utils/format-time';
import { fCurrency } from 'src/utils/format-number';

import { orderService } from 'src/services/order-service';

import Logo from '../../assets/images/logo-2.png';

const COMPANY = {
  name: 'BRUNEA BOUTIQUE HOUSE',
  address: '12/147, Mariamman kovil street, S.Nattamangalam, Salem Tamilnadu - 636010',
  phone: '+91 63800 28614',
  email: 'bruneafashion@gmail.com',
};

const Invoicebill = () => {
  const { id = '' } = useParams();
  const navigate = useNavigate();

  const {
    data: order,
    loading,
    error,
  } = useApiQuery(`invoice-order:${id}`, () => orderService.get(id));

  const handlePrint = () => window.print();

  const handleBack = () => {
    navigate(`/orders/${id}`);
  };

  if (loading) {
    return (
      <div className="invoice-loading">
        <CircularProgress />
        <p>Loading invoice...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="invoice-error">
        <Alert severity="error">{error || 'Order details not found.'}</Alert>
        <Button onClick={handleBack}>Go Back</Button>
      </div>
    );
  }

  // CUSTOMER DATA FROM API
  const customerRef =
    typeof order.customer_id === 'object' && order.customer_id ? order.customer_id : {};

  const shipping = order.shipping_address || {};

  const customer = {
    name: shipping.name || customerRef.customer_name || '—',
    email: customerRef.customer_email || '—',
    phone: shipping.phone || customerRef.customer_number || '—',
    address: [shipping.line1, shipping.line2].filter(Boolean).join(', '),
    city: shipping.city || '—',
    state: shipping.state || '—',
    pincode: shipping.pincode || '—',
    country: shipping.country || 'India',
  };

  // PAYMENT DATA FROM API
  const payment =
    typeof order.payment_id === 'object' && order.payment_id ? order.payment_id : null;

  // PRODUCT DATA FROM API
  const products = Array.isArray(order.items) ? order.items : [];

  const fullAddress = [
    customer.address,
    customer.city,
    customer.state,
    customer.pincode,
    customer.country,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div className="invoice-page">
      {/* TOOLBAR */}
      <div className="invoice-toolbar">
        <div className="invoice-toolbar-content">
          <div className="invoice-toolbar-left">
            <button type="button" className="invoice-back-btn" onClick={handleBack}>
              <i className="bi bi-arrow-left" />
              <span>Back to Order</span>
            </button>

            <div className="invoice-toolbar-divider" />

            <div className="invoice-toolbar-title">
              <h4>Order Invoice</h4>
              <p>Courier Label & Customer Invoice</p>
            </div>
          </div>

          <button type="button" className="invoice-download-btn" onClick={handlePrint}>
            <i className="bi bi-file-earmark-pdf" />
            <span>Download PDF</span>
          </button>
        </div>
      </div>

      {/* A4 PAPER */}
      <div className="invoice-paper-wrapper">
        <div className="invoice-paper">
          {/* COURIER SECTION */}
          <section className="courier-section">
            <div className="courier-address-row">
              {/* SHIPPING TO */}
              <div className="courier-box">
                <h6>SHIPPING TO:</h6>

                <div className="courier-details">
                  <strong>{customer.name}</strong>

                  <p>
                    {customer.address || '—'}, {customer.city}, {customer.state} -{' '}
                    {customer.pincode}
                  </p>

                  <p>Phone: {customer.phone}</p>
                </div>
              </div>

              {/* FROM */}
              <div className="courier-box">
                <h6>FROM:</h6>

                <div className="courier-details">
                  <strong>{COMPANY.name}</strong>
                  <p>{COMPANY.address}</p>
                  <p>Phone: {COMPANY.phone}</p>
                  <p>Email: {COMPANY.email}</p>
                </div>
              </div>
            </div>

            {/* ORDER ID AND PRODUCTS */}
            <div className="courier-order-box">
              <p>
                <strong>ORDER ID :</strong> {order.order_number}
              </p>

              <p>
                <strong>PRODUCT :</strong> {products.map((item) => item.title_name).join(', ')}
              </p>
            </div>
          </section>

          {/* CUT LINE */}
          <div className="invoice-cut-line">
            <span>✂</span>
            <div />
            <small>CUT HERE</small>
            <div />
          </div>

          {/* CUSTOMER INVOICE */}
          <section className="customer-invoice">
            {/* HEADER */}
            <div className="bill-header">
              <div className="bill-company">
                <img src={Logo} alt="Company Logo" className="bill-logo" />

                <div>
                  <h2>{COMPANY.name}</h2>
                  <p>Elegance in Every Thread</p>
                </div>
              </div>

              <div className="bill-title">
                <h1>INVOICE</h1>
                <span>ORIGINAL COPY</span>
              </div>
            </div>

            <div className="bill-header-divider" />

            {/* BILL INFORMATION */}
            <div className="bill-info-grid">
              <div className="bill-info-box">
                <h6>BILL TO</h6>

                <strong>{customer.name}</strong>

                <p>{customer.address || '—'}</p>

                <p>
                  {customer.city}, {customer.state} - {customer.pincode}
                </p>

                <p>Phone: {customer.phone}</p>
                <p>Email: {customer.email}</p>
              </div>

              <div className="bill-info-box">
                <div className="bill-meta-grid">
                  <div>
                    <span>ORDER ID</span>
                    <strong>{order.order_number}</strong>
                  </div>

                  <div>
                    <span>INVOICE DATE</span>
                    <strong>{fDate(order.createdAt)}</strong>
                  </div>

                  <div>
                    <span>PAYMENT STATUS</span>
                    <strong className="paid-label">{payment?.status || '—'}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* PRODUCT TABLE */}
            <div className="bill-product-section">
              <h5>PRODUCT DETAILS</h5>

              <table className="bill-product-table">
                <thead>
                  <tr>
                    <th>S.NO</th>
                    <th>PRODUCT</th>
                    <th>COLOR</th>
                    <th>SIZE</th>
                    <th>QTY</th>
                    <th>PRICE</th>
                    <th className="text-end">TOTAL</th>
                  </tr>
                </thead>

                <tbody>
                  {products.map((item, index) => (
                    <tr key={item._id || index}>
                      <td>{String(index + 1).padStart(2, '0')}</td>

                      <td>
                        <strong>{item.title_name}</strong>
                      </td>

                      <td>{item.color || '—'}</td>

                      <td>{item.size || '—'}</td>

                      <td>{item.qty}</td>

                      <td>{fCurrency(item.selling_price_at_order)}</td>

                      <td className="text-end">
                        <strong>{fCurrency(item.line_subtotal)}</strong>
                      </td>
                    </tr>
                  ))}

                  {!products.length && (
                    <tr>
                      <td colSpan="7" className="text-center">
                        No products found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* GRAND TOTAL FROM API */}
            <div className="bill-summary">
              <div className="bill-grand-total">
                <span>GRAND TOTAL</span>
                <strong>{fCurrency(order.grand_total)}</strong>
              </div>
            </div>

            {/* TERMS */}
            <div className="bill-footer">
              <div className="bill-terms">
                <h6>TERMS & CONDITIONS</h6>
                <p>1. Please retain this invoice for future reference.</p>
                <p>2. For queries, contact our customer support.</p>
                <p>3. Products are subject to our return policy.</p>
              </div>
            </div>

            {/* BOTTOM */}
            <div className="bill-bottom">
              <strong>THANK YOU FOR CHOOSING BRUNEA!</strong>
            </div>
          </section>
        </div>
      </div>

      <style>{`
        * {
          box-sizing: border-box;
        }

        .invoice-loading,
        .invoice-error {
          min-height: 70vh;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 16px;
          padding: 24px;
        }

        .invoice-page {
          min-height: 100vh;
          background: #f0f1f3;
          color: #222;
          font-family: Arial, Helvetica, sans-serif;
        }

        /* TOOLBAR */

        .invoice-toolbar {
          max-width: 1100px;
          margin: 0 auto;
          padding: 22px 15px;
        }

        .invoice-toolbar-content {
          display: flex;
          justify-content: space-between;
          align-items: center;
          flex-wrap: wrap;
          gap: 16px;
          background: #fff;
          padding: 18px 22px;
          border: 1px solid #e2e5e8;
          border-radius: 10px;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.04);
        }

        .invoice-toolbar-left {
          display: flex;
          align-items: center;
          gap: 18px;
        }

        .invoice-back-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 10px 15px;
          background: #f1f5f4;
          color: #164b46;
          border: 1px solid #dce7e4;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .invoice-back-btn:hover {
          background: #164b46;
          color: #fff;
        }

        .invoice-back-btn i {
          font-size: 16px;
        }

        .invoice-toolbar-divider {
          width: 1px;
          height: 42px;
          background: #ddd;
        }

        .invoice-toolbar-title h4 {
          margin: 0 0 5px;
          font-size: 20px;
          font-weight: 800;
          color: #172321;
        }

        .invoice-toolbar-title p {
          margin: 0;
          font-size: 12px;
          color: #666;
        }

        .invoice-download-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 9px;
          padding: 11px 20px;
          background: #164b46;
          color: #fff;
          border: 1px solid #164b46;
          border-radius: 6px;
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .invoice-download-btn:hover {
          background: #103b37;
          border-color: #103b37;
        }

        .invoice-download-btn i {
          font-size: 16px;
        }

        /* A4 PAPER */

        .invoice-paper-wrapper {
          width: 100%;
          overflow-x: auto;
          padding: 15px 15px 40px;
        }

        .invoice-paper {
          width: 210mm;
          height: 297mm;
          margin: 0 auto;
          padding: 8mm;
          background: #fff;
          box-shadow: 0 3px 20px rgba(0, 0, 0, 0.12);
          display: flex;
          flex-direction: column;
          overflow: hidden;
          color: #111;
        }

        /* COURIER - TOP SECTION */

        .courier-section {
          flex: 0 0 27%;
          min-height: 0;
          width: 100%;
        }

        .courier-address-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
        }

        .courier-box {
          height: 42mm;
          padding: 12px 14px;
          border: 2px solid #111;
          overflow: hidden;
        }

        .courier-box + .courier-box {
          border-left: 0;
        }

        .courier-box h6 {
          font-size: 13px;
          font-weight: 700;
          margin: 0 0 12px;
          color: #111;
        }

        .courier-details {
          font-size: 12px;
          line-height: 1.7;
          color: #222;
        }

        .courier-details strong {
          display: block;
          font-size: 12px;
          font-weight: 700;
          margin-bottom: 5px;
        }

        .courier-details p {
          margin: 0 0 4px;
          line-height: 1.6;
        }

        .courier-order-box {
          width: 100%;
          min-height: 19mm;
          padding: 10px 14px;
          border: 2px solid #111;
          border-top: 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          gap: 7px;
        }

        .courier-order-box p {
          font-size: 12px;
          font-weight: 500;
          margin: 0;
          line-height: 1.5;
        }

        /* CUT LINE */

        .invoice-cut-line {
          flex: 0 0 3%;
          display: flex;
          align-items: center;
          gap: 9px;
          width: 100%;
          color: #333;
        }

        .invoice-cut-line div {
          flex: 1;
          border-top: 1.5px dashed #555;
        }

        .invoice-cut-line span {
          font-size: 18px;
        }

        .invoice-cut-line small {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1px;
          white-space: nowrap;
        }

        /* CUSTOMER INVOICE - BOTTOM SECTION */

        .customer-invoice {
          flex: 1 1 70%;
          min-height: 0;
          width: 100%;
          border: 1.5px solid #222;
          padding: 5mm;
          display: flex;
          flex-direction: column;
          overflow: hidden;
        }

        .bill-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 10px;
        }

        .bill-company {
          display: flex;
          align-items: center;
          gap: 10px;
        }

        .bill-logo {
          width: 60px;
          height: 60px;
          object-fit: contain;
        }

        .bill-company h2 {
          font-size: 19px;
          font-weight: 800;
          color: #164b46;
          letter-spacing: 1px;
          margin: 0;
        }

        .bill-company p {
          font-size: 10px;
          color: #333;
          letter-spacing: 1px;
          margin: 5px 0 0;
        }

        .bill-title {
          text-align: right;
        }

        .bill-title h1 {
          font-size: 28px;
          font-weight: 800;
          color: #164b46;
          letter-spacing: 2px;
          margin: 0;
        }

        .bill-title span {
          font-size: 10px;
          color: #333;
          letter-spacing: 1px;
        }

        .bill-header-divider {
          width: 100%;
          height: 3px;
          background: #164b46;
          margin: 10px 0;
          flex-shrink: 0;
        }

        .bill-info-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
        }

        .bill-info-box {
          min-height: 30mm;
          padding: 10px;
          border: 1px solid #ccc;
          border-left: 3px solid #164b46;
          background: #fbfcfb;
          border-radius: 3px;
        }

        .bill-info-box h6 {
          font-size: 11px;
          font-weight: 700;
          color: #164b46;
          margin-bottom: 7px;
        }

        .bill-info-box strong {
          font-size: 12px;
          color: #111;
        }

        .bill-info-box p {
          font-size: 10px;
          line-height: 1.5;
          color: #222;
          margin: 3px 0;
          overflow-wrap: anywhere;
        }

        .bill-meta-grid {
          display: grid;
          grid-template-columns: 1fr;
          gap: 8px;
          padding: 5px;
          background: #f3f7f6;
          border: 1px solid #e0e7e4;
        }

        .bill-meta-grid > div {
          display: flex;
          flex-direction: column;
          gap: 3px;
          min-width: 0;
        }

        .bill-meta-grid span {
          font-size: 9px;
          color: #444;
          font-weight: 700;
        }

        .bill-meta-grid strong {
          font-size: 11px;
          overflow-wrap: anywhere;
        }

        .paid-label {
          color: #147343 !important;
          text-transform: capitalize;
        }

        /* PRODUCT TABLE */

        .bill-product-section {
          margin-top: 14px;
        }

        .bill-product-section h5 {
          font-size: 13px;
          font-weight: 700;
          color: #164b46;
          margin-bottom: 8px;
        }

        .bill-product-table {
          width: 100%;
          border-collapse: collapse;
          table-layout: fixed;
        }

        .bill-product-table th {
          padding: 9px 5px;
          background: #164b46;
          color: #fff;
          font-size: 9px;
          text-align: left;
          white-space: nowrap;
        }

        .bill-product-table td {
          padding: 10px 5px;
          border-bottom: 1px solid #ccc;
          font-size: 10px;
          color: #111;
          overflow-wrap: anywhere;
        }

        .bill-product-table tbody tr:nth-child(even) {
          background: #fafcfb;
        }

        .bill-summary {
          margin-top: 15px;
        }

        .bill-grand-total {
          display: flex;
          justify-content: space-between;
          align-items: center;
          gap: 5px;
          background: #164b46;
          color: #fff;
          padding: 12px;
        }

        .bill-grand-total span {
          font-size: 12px;
          font-weight: 700;
        }

        .bill-grand-total strong {
          font-size: 16px;
        }

        .bill-footer {
          margin-top: auto;
          padding-top: 12px;
        }

        .bill-terms h6 {
          font-size: 11px;
          font-weight: 700;
          color: #164b46;
          margin-bottom: 7px;
        }

        .bill-terms p {
          font-size: 10px;
          color: #333;
          margin: 4px 0;
        }

        .bill-bottom {
          text-align: center;
          border-top: 2px solid #164b46;
          padding-top: 10px;
          margin-top: 12px;
        }

        .bill-bottom strong {
          font-size: 11px;
          letter-spacing: 1px;
          color: #164b46;
        }

        /* MOBILE RESPONSIVE */

        @media (max-width: 576px) {
          .invoice-toolbar-content {
            align-items: stretch;
            flex-direction: column;
          }

          .invoice-toolbar-left {
            gap: 10px;
          }

          .invoice-toolbar-divider {
            display: none;
          }

          .invoice-toolbar-title h4 {
            font-size: 17px;
          }

          .invoice-back-btn {
            padding: 9px 11px;
            font-size: 12px;
          }

          .invoice-download-btn {
            width: 100%;
          }
        }

        /* PRINT */

        @page {
          size: A4 portrait;
          margin: 0;
        }

        @media print {
          html,
          body,
          #root {
            width: 210mm !important;
            height: 297mm !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
          }

          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }

          .invoice-page {
            width: 210mm !important;
            height: 297mm !important;
            min-height: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            background: #fff !important;
          }

          .invoice-toolbar {
            display: none !important;
          }

          .invoice-paper-wrapper {
            width: 210mm !important;
            height: 297mm !important;
            padding: 0 !important;
            margin: 0 !important;
            overflow: visible !important;
          }

          .invoice-paper {
            width: 210mm !important;
            height: 297mm !important;
            margin: 0 !important;
            padding: 8mm !important;
            box-shadow: none !important;
            overflow: hidden !important;
            page-break-after: avoid !important;
            break-after: avoid !important;
          }

          .courier-section,
          .invoice-cut-line,
          .customer-invoice {
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .invoice-paper,
          .customer-invoice,
          .courier-box,
          .bill-info-box {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
        }
      `}</style>
    </div>
  );
};

export default Invoicebill;
